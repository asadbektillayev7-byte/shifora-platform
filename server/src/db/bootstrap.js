// Runs during the Vercel build: applies the schema, and loads the demo
// hospital only when the database is still empty. Never wipes real data.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import '../config.js';

if (!process.env.DATABASE_URL && !process.env.POSTGRES_URL) {
  console.log('Shifora: DATABASE_URL yo‘q, baza tayyorlash o‘tkazib yuborildi.');
  process.exit(0);
}

const { migrate, get, closePool } = await import('./index.js');
await migrate();
const { c } = await get('SELECT COUNT(*) AS c FROM hospitals');
await closePool();
console.log(`Shifora: schema qo‘llandi, shifoxonalar: ${c}.`);

if (Number(c) === 0) {
  const seed = fileURLToPath(new URL('./seed.js', import.meta.url));
  const result = spawnSync(process.execPath, [seed], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
