import { Router } from 'express';
import { randomInt } from 'node:crypto';
import { get, insert, run } from '../db/index.js';
import { createSession, destroySession, hashPassword, verifyPassword } from '../lib/auth.js';
import { toLocal } from '../lib/time.js';
import { activeSmsProvider, sendSms } from '../services/sms.js';
import { ApiError, validate, wrap } from '../lib/http.js';
import { audit } from '../lib/audit.js';
import { requireAuth, HOSPITAL_ROLES } from '../middleware/auth.js';
import { patientForUser, patientsForCaregiver } from '../services/access.js';

const router = Router();

// One authentication system; the chosen entry point only narrows which roles
// may sign in there, and the role decides where the client is routed next.
const ROLE_GROUPS = {
  hospital: HOSPITAL_ROLES,
  patient: ['patient'],
  caregiver: ['caregiver'],
};

async function buildContext(user) {
  const context = { hospital: null, patient: null, patients: [] };
  if (user.hospital_id) {
    context.hospital = await get('SELECT id, name, region FROM hospitals WHERE id = ?', user.hospital_id);
  }
  if (user.role === 'patient') {
    context.patient = await patientForUser(user.id);
  }
  if (user.role === 'caregiver') {
    context.patients = (await patientsForCaregiver(user.id)).map((p) => ({
      id: p.id,
      first_name: p.first_name,
      last_name: p.last_name,
      relation: p.relation,
    }));
  }
  return context;
}

router.post(
  '/login',
  wrap(async (req, res) => {
    const { phone, password, role_group: roleGroup } = validate(req.body, {
      phone: { required: true, message: 'Telefon raqamini kiriting.' },
      password: { required: true, message: 'Parolni kiriting.' },
      role_group: { required: false },
    });

    const user = await get('SELECT * FROM users WHERE phone = ? AND is_active = 1', phone);
    if (!user || !verifyPassword(password, user.password_hash)) {
      throw new ApiError(401, "Telefon raqami yoki parol noto'g'ri.");
    }

    const allowed = ROLE_GROUPS[roleGroup];
    if (allowed && !allowed.includes(user.role)) {
      throw new ApiError(403, 'Bu hisob tanlangan bo‘lim uchun mos emas. Boshqa bo‘limni tanlang.');
    }

    const { token, expiresAt } = await createSession(user.id);
    const { password_hash: _drop, ...safeUser } = user;
    await audit({ user, ip: req.ip }, 'auth.login', 'user', user.id, { role: user.role });

    res.json({
      token,
      expires_at: expiresAt,
      user: safeUser,
      context: await buildContext(user),
    });
  }),
);

// ---------------------------------------------------------------------------
// Sign-in with a one-time SMS code (patients and caregivers). Disabled until an
// SMS provider is configured; see services/sms.js.
// ---------------------------------------------------------------------------
const CODE_TTL_MINUTES = 5;
const CODE_MAX_ATTEMPTS = 5;
const CODES_PER_WINDOW = 3;
const WINDOW_MINUTES = 15;

router.get('/otp/status', (req, res) => res.json({ enabled: Boolean(activeSmsProvider()) }));

router.post(
  '/otp/request',
  wrap(async (req, res) => {
    if (!activeSmsProvider()) throw new ApiError(503, 'SMS orqali kirish hali yoqilmagan. Parol bilan kiring.');
    const { phone, role_group: roleGroup } = validate(req.body, {
      phone: { required: true, message: 'Telefon raqamini kiriting.' },
      role_group: { required: false },
    });
    const since = toLocal(new Date(Date.now() - WINDOW_MINUTES * 60_000));
    const recent = await get('SELECT COUNT(*) AS n FROM login_codes WHERE phone = ? AND created_at >= ?', phone, since);
    if ((recent?.n ?? 0) >= CODES_PER_WINDOW) throw new ApiError(429, 'Juda ko‘p urinish. 15 daqiqadan keyin qayta urinib ko‘ring.');

    const user = await get('SELECT * FROM users WHERE phone = ? AND is_active = 1', phone);
    const allowed = ROLE_GROUPS[roleGroup] ?? ['patient', 'caregiver'];
    // The answer is the same whether or not the number belongs to an account, so the
    // endpoint cannot be used to discover who is registered.
    if (user && allowed.includes(user.role) && ['patient', 'caregiver'].includes(user.role)) {
      const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
      await insert(
        'INSERT INTO login_codes (phone, code_hash, expires_at, created_at) VALUES (?, ?, ?, ?)',
        phone,
        hashPassword(code),
        toLocal(new Date(Date.now() + CODE_TTL_MINUTES * 60_000)),
        toLocal(),
      );
      await sendSms(phone, `Shifora kirish kodi: ${code}. ${CODE_TTL_MINUTES} daqiqa amal qiladi. Kodni hech kimga bermang.`);
    }
    res.json({ sent: true, expires_in: CODE_TTL_MINUTES * 60 });
  }),
);

router.post(
  '/otp/verify',
  wrap(async (req, res) => {
    if (!activeSmsProvider()) throw new ApiError(503, 'SMS orqali kirish hali yoqilmagan. Parol bilan kiring.');
    const { phone, code, role_group: roleGroup } = validate(req.body, {
      phone: { required: true, message: 'Telefon raqamini kiriting.' },
      code: { required: true, message: 'SMS kodni kiriting.' },
      role_group: { required: false },
    });
    const row = await get(
      'SELECT * FROM login_codes WHERE phone = ? AND used_at IS NULL ORDER BY id DESC LIMIT 1',
      phone,
    );
    if (!row || row.expires_at < toLocal()) throw new ApiError(401, 'Kod eskirgan yoki noto‘g‘ri. Yangi kod so‘rang.');
    if (row.attempts >= CODE_MAX_ATTEMPTS) throw new ApiError(429, 'Urinishlar tugadi. Yangi kod so‘rang.');
    if (!verifyPassword(String(code).replace(/\D/g, ''), row.code_hash)) {
      await run('UPDATE login_codes SET attempts = attempts + 1 WHERE id = ?', row.id);
      throw new ApiError(401, 'Kod noto‘g‘ri.');
    }
    await run('UPDATE login_codes SET used_at = ? WHERE id = ?', toLocal(), row.id);

    const user = await get('SELECT * FROM users WHERE phone = ? AND is_active = 1', phone);
    const allowed = ROLE_GROUPS[roleGroup] ?? ['patient', 'caregiver'];
    if (!user || !allowed.includes(user.role) || !['patient', 'caregiver'].includes(user.role)) {
      throw new ApiError(403, 'Bu hisob uchun SMS orqali kirish mavjud emas.');
    }
    const { token, expiresAt } = await createSession(user.id);
    const { password_hash: _drop, ...safeUser } = user;
    await audit({ user, ip: req.ip }, 'auth.login', 'user', user.id, { role: user.role, method: 'sms_code' });
    res.json({ token, expires_at: expiresAt, user: safeUser, context: await buildContext(user) });
  }),
);

router.post(
  '/logout',
  requireAuth,
  wrap(async (req, res) => {
    await audit(req, 'auth.logout', 'user', req.user.id);
    await destroySession(req.token);
    res.json({ ok: true });
  }),
);

router.get(
  '/me',
  requireAuth,
  wrap(async (req, res) => {
    res.json({ user: req.user, context: await buildContext(req.user) });
  }),
);

export default router;
