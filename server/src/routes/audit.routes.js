import { Router } from 'express';
import { all } from '../db/index.js';
import { wrap } from '../lib/http.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

/**
 * Read-only view of the audit trail for the clinic's own administrator and doctors.
 * Scoped to the caller's hospital; nothing here can change or delete an entry.
 */
const router = Router();

router.use(requireAuth, requireRole('hospital_admin', 'doctor'));

router.get(
  '/',
  wrap(async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 150, 1), 500);
    const rows = await all(
      `SELECT a.id, a.action, a.entity_type, a.entity_id, a.meta_json, a.created_at,
              u.full_name, u.role
         FROM audit_logs a
         LEFT JOIN users u ON u.id = a.user_id
        WHERE a.hospital_id = ?
        ORDER BY a.created_at DESC, a.id DESC
        LIMIT ?`,
      req.user.hospital_id,
      limit,
    );
    res.json({
      entries: rows.map(({ meta_json: metaJson, ...row }) => {
        let meta = null;
        try { meta = metaJson ? JSON.parse(metaJson) : null; } catch { meta = null; }
        return { ...row, meta };
      }),
    });
  }),
);

export default router;
