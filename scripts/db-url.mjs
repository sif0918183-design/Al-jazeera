#!/usr/bin/env node
/**
 * Builds the two PostgreSQL URLs Prisma needs from a Supabase project URL and
 * the database password, so nobody has to percent-encode a password by hand.
 * Writes them to .env.local (never printed) and prints a masked summary.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_REGION = 'aws-1-eu-west-1';

export function projectRef(supabaseUrl) {
  let host;
  try {
    host = new URL(supabaseUrl).hostname;
  } catch {
    throw new Error('SUPABASE_URL غير صالح: يجب أن يكون بالشكل https://<ref>.supabase.co');
  }
  const match = /^([a-z0-9]+)\.supabase\.(co|in)$/.exec(host);
  if (!match) throw new Error(`تعذّر استخراج project ref من المضيف ${host}`);
  return match[1];
}

export function buildDatabaseUrls({ supabaseUrl, password, region = DEFAULT_REGION }) {
  if (!password) throw new Error('كلمة مرور قاعدة البيانات مطلوبة');
  const ref = projectRef(supabaseUrl);
  const host = `${region}.pooler.supabase.com`;
  const user = `postgres.${ref}`;
  const encoded = encodeURIComponent(password);
  return {
    ref,
    host,
    databaseUrl: `postgresql://${user}:${encoded}@${host}:6543/postgres?sslmode=require&pgbouncer=true`,
    directUrl: `postgresql://${user}:${encoded}@${host}:5432/postgres?sslmode=require`,
  };
}

function upsertEnv(content, key, value) {
  const line = `${key}=${value}`;
  const pattern = new RegExp(`^${key}=.*$`, 'm');
  if (pattern.test(content)) return content.replace(pattern, line);
  const prefix = content.length && !content.endsWith('\n') ? `${content}\n` : content;
  return `${prefix}${line}\n`;
}

function main() {
  const supabaseUrl = process.env.SUPABASE_URL ?? '';
  const password = process.env.SUPABASE_DB_PASSWORD ?? '';
  const region = process.env.SUPABASE_DB_REGION ?? DEFAULT_REGION;

  const missing = [
    ['SUPABASE_URL', supabaseUrl],
    ['SUPABASE_DB_PASSWORD', password],
  ]
    .filter(([, value]) => !value)
    .map(([name]) => name);

  if (missing.length) {
    console.error(`المتغيرات التالية مطلوبة: ${missing.join(', ')}`);
    console.error('مثال: SUPABASE_URL=https://<ref>.supabase.co SUPABASE_DB_PASSWORD=… npm run db:url');
    process.exit(1);
  }

  const { ref, host, databaseUrl, directUrl } = buildDatabaseUrls({ supabaseUrl, password, region });
  const target = path.join(process.cwd(), '.env.local');
  const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  const updated = upsertEnv(upsertEnv(current, 'DATABASE_URL', databaseUrl), 'DIRECT_URL', directUrl);
  fs.writeFileSync(target, updated, { mode: 0o600 });

  console.log(`تمت كتابة DATABASE_URL و DIRECT_URL في .env.local (الصلاحية 600).`);
  console.log(`  project ref : ${ref.slice(0, 4)}…${ref.slice(-4)}`);
  console.log(`  host        : ${host}`);
  console.log(`  app port    : 6543 (transaction pooler, pgbouncer=true)`);
  console.log(`  migrate port: 5432 (session pooler)`);
  console.log('انسخ السطرين إلى Vercel يدوياً؛ لا تُلصقهما في أي محادثة ولا تدفعهما إلى Git.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
