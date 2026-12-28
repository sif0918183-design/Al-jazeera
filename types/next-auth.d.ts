import type { DefaultSession } from 'next-auth';
import type { Role } from '@prisma/client';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      role: Role;
      tier: string;
      status: string;
      twoFactorEnabled: boolean;
      memberUpdatedAt: number;
    } & DefaultSession['user'];
  }

  interface User {
    role?: Role;
    tier?: string;
    status?: string;
    twoFactorEnabled?: boolean;
    memberUpdatedAt?: number;
  }
}

declare module '@auth/core/jwt' {
  interface JWT {
    id?: string;
    role?: Role;
    tier?: string;
    status?: string;
    twoFactorEnabled?: boolean;
    memberUpdatedAt?: number;
  }
}
