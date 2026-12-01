import { describe, expect, it } from 'vitest';
import { describeDbFailure, isDbFailure } from '@/lib/db-errors';

describe('describeDbFailure', () => {
  it('treats a missing table as a pending migration', () => {
    const failure = describeDbFailure(
      Object.assign(new Error('The table `public.Job` does not exist in the current database.'), { code: 'P2021' }),
    );
    expect(failure.kind).toBe('schema');
    expect(failure.code).toBe('P2021');
    expect(failure.hint).toBe('npx prisma migrate deploy');
    expect(failure.message).toContain('الترحيلات');
  });

  it('treats a missing column as a pending migration', () => {
    const failure = describeDbFailure(
      Object.assign(new Error('The column `Statement.coverImage` does not exist in the current database.'), { code: 'P2022' }),
    );
    expect(failure.kind).toBe('schema');
  });

  it('reports an unreachable database', () => {
    const failure = describeDbFailure(
      Object.assign(new Error("Can't reach database server at `db.example.com:5432`"), { code: 'P1001' }),
    );
    expect(failure.kind).toBe('connection');
    expect(failure.hint).toContain('DATABASE_URL');
  });

  it('reports a stale Prisma client', () => {
    const failure = describeDbFailure(new TypeError("Cannot read properties of undefined (reading 'findMany')"));
    expect(failure.kind).toBe('client');
    expect(failure.hint).toBe('npm run build');
  });

  it('keeps unexpected errors generic and free of internal text', () => {
    const failure = describeDbFailure(new Error('socket hang up'));
    expect(failure.kind).toBe('unknown');
    expect(failure.hint).toBeNull();
    expect(failure.message).not.toContain('socket hang up');
  });

  it('handles non-error values', () => {
    expect(describeDbFailure('boom').kind).toBe('unknown');
    expect(describeDbFailure(null).kind).toBe('unknown');
  });
});

describe('isDbFailure', () => {
  it('separates known database failures from everything else', () => {
    expect(isDbFailure(Object.assign(new Error('x'), { code: 'P2021' }))).toBe(true);
    expect(isDbFailure(new Error('something else'))).toBe(false);
  });
});
