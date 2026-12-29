import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { verify } from '@node-rs/argon2';
import { authenticator } from 'otplib';
import { env, flags } from './env';
import { prisma } from './db';
import { loginSchema } from './validation';
import { isEmailVerifiedAccount } from '@/server/services/registration';
import { decryptString, encryptString, isEncryptedString } from './crypto';

// Allow one 30s step of clock drift on both sides when checking TOTP codes.
authenticator.options = { window: 1 };
import { rateLimit } from './rate-limit';

const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;
const authSecret = env.authSecret;

if (process.env.VERCEL_ENV === 'production' && !authSecret) {
  throw new Error('AUTH_SECRET (or NEXTAUTH_SECRET) must be configured for production deployments.');
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: authSecret || (process.env.NODE_ENV === 'production' ? undefined : 'dev-insecure-secret-change-me'),
  session: { strategy: 'jwt', maxAge: 60 * 60 * 8, updateAge: 60 * 30 },
  pages: { signIn: '/login', error: '/login' },
  providers: [
    Credentials({
      name: 'credentials',
      credentials: {
        email: { label: 'البريد الإلكتروني', type: 'email' },
        password: { label: 'كلمة المرور', type: 'password' },
        token: { label: 'رمز التحقق الثنائي', type: 'text' },
      },
      authorize: async (raw, request) => {
        if (!flags.database) return null;
        const parsed = loginSchema.safeParse({
          ...raw,
          email: typeof raw.email === 'string' ? raw.email.trim().toLowerCase() : raw.email,
        });
        if (!parsed.success) return null;
        const { email, password, token } = parsed.data;

        const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
        const limit = await rateLimit(`login:${ip}:${email}`, 10, 300);
        if (!limit.ok) return null;

        const member = await prisma.member.findUnique({ where: { email } });
        if (!member) return null;
        if (member.lockedUntil && member.lockedUntil > new Date()) return null;
        if (!isEmailVerifiedAccount(member.accountStatus, member.emailVerified)) return null;

        const recordFailedLogin = async () => {
          await prisma.$executeRaw`
            UPDATE "Member"
            SET "failedLogins" = "failedLogins" + 1,
                "lockedUntil" = CASE
                  WHEN "failedLogins" + 1 >= ${MAX_FAILED_LOGINS}
                  THEN NOW() + (${LOCK_MINUTES} * INTERVAL '1 minute')
                  ELSE "lockedUntil"
                END,
                "updatedAt" = NOW()
            WHERE id = ${member.id}
          `;
        };

        const valid = await verify(member.passwordHash, password).catch(() => false);
        if (!valid) {
          await recordFailedLogin();
          return null;
        }

        let memberUpdatedAt = member.updatedAt;
        if (member.role !== 'MEMBER' && member.twoFactorEnabled) {
          const secret = member.twoFactorSecret ? decryptString(member.twoFactorSecret) : null;
          if (!token || !secret || !authenticator.check(token, secret)) {
            await recordFailedLogin();
            return null;
          }
          if (member.twoFactorSecret && !isEncryptedString(member.twoFactorSecret)) {
            const upgraded = await prisma.member.update({
              where: { id: member.id },
              data: { twoFactorSecret: encryptString(member.twoFactorSecret) },
              select: { updatedAt: true },
            });
            memberUpdatedAt = upgraded.updatedAt;
          }
        }
        if (member.failedLogins !== 0 || member.lockedUntil) {
          const updated = await prisma.member.update({
            where: { id: member.id },
            data: { failedLogins: 0, lockedUntil: null },
            select: { updatedAt: true },
          });
          memberUpdatedAt = updated.updatedAt;
        }

        return {
          id: member.id,
          name: member.fullName,
          email: member.email,
          role: member.role,
          tier: member.tier,
          status: member.accountStatus,
          twoFactorEnabled: member.twoFactorEnabled,
          memberUpdatedAt: memberUpdatedAt.getTime(),
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role ?? 'MEMBER';
        token.tier = user.tier ?? 'SUPPORTER';
        token.status = user.status ?? 'ACTIVE';
        token.twoFactorEnabled = user.twoFactorEnabled ?? false;
        token.memberUpdatedAt = user.memberUpdatedAt ?? Date.now();
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id ?? '';
      session.user.role = token.role ?? 'MEMBER';
      session.user.tier = token.tier ?? 'SUPPORTER';
      session.user.status = token.status ?? 'ACTIVE';
      session.user.twoFactorEnabled = Boolean(token.twoFactorEnabled);
      session.user.memberUpdatedAt = token.memberUpdatedAt ?? 0;
      return session;
    },
  },
});
