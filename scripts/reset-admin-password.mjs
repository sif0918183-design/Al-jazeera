#!/usr/bin/env node
/**
 * Recovery path for a locked-out administrator: sets a new password on an
 * existing account and clears any lockout, without touching other data.
 *
 *   ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD='...' npm run db:reset-admin
 *
 * Reads DATABASE_URL (or DIRECT_URL) from the environment or .env.local.
 */
import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { hash } from '@node-rs/argon2';

function loadEnvLocal() {
  const file = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, '');
    }
  }
}

loadEnvLocal();

const email = process.env.ADMIN_EMAIL?.trim();
const password = process.env.ADMIN_PASSWORD;
const url = process.env.DIRECT_URL || process.env.DATABASE_URL;

if (!url) {
  console.error('Set DATABASE_URL or DIRECT_URL first.');
  process.exit(1);
}
if (!email || !password) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD.');
  process.exit(1);
}
if (password.length < 10) {
  console.error('Use a password of at least 10 characters.');
  process.exit(1);
}

const db = new PrismaClient({ datasources: { db: { url } } });

try {
  await run();
} catch (error) {
  console.error(`Failed: ${error instanceof Error ? error.message.split('\n').filter(Boolean).pop() : error}`);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}

async function run() {
  const member = await db.member.findUnique({ where: { email }, select: { id: true, role: true } });
  if (!member) {
    console.error(`No account with the email ${email}.`);
    process.exit(1);
  }

  await db.member.update({
    where: { id: member.id },
    data: {
      passwordHash: await hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 }),
      accountStatus: 'ACTIVE',
      emailVerified: new Date(),
      failedLogins: 0,
      lockedUntil: null,
    },
  });

  console.log(`Password updated for ${email} (${member.role}). Sign in at /login and change it from the security page.`);
}
