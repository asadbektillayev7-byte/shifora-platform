/**
 * SMS delivery for one-time sign-in codes.
 *
 * No real provider ships with Shifora yet. Register one (Eskiz, Playmobile, ...) with
 * registerSmsProvider(name, send) and set SMS_PROVIDER=<name>. Outside production the
 * 'console' provider prints codes to the server log so the flow can be tested locally.
 * In production with no provider configured, SMS sign-in reports itself as disabled.
 */
const providers = new Map();

export function registerSmsProvider(name, send) {
  providers.set(name, send);
}

registerSmsProvider('console', async (phone, text) => {
  console.log(`[sms:console] ${phone}: ${text}`);
});

export function activeSmsProvider() {
  const name = process.env.SMS_PROVIDER || (process.env.NODE_ENV === 'production' ? '' : 'console');
  return providers.get(name) ?? null;
}

export async function sendSms(phone, text) {
  const send = activeSmsProvider();
  if (!send) throw new Error('SMS provider is not configured');
  await send(phone, text);
}
