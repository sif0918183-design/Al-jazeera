import { describe, expect, it } from 'vitest';

type DbUrlModule = {
  buildDatabaseUrls: (input: { supabaseUrl: string; password: string; region?: string }) => {
    ref: string;
    host: string;
    databaseUrl: string;
    directUrl: string;
  };
  projectRef: (url: string) => string;
};

const mod = (await import('../scripts/db-url.mjs')) as unknown as DbUrlModule;

describe('supabase connection urls', () => {
  it('extracts the project ref from the project url', () => {
    expect(mod.projectRef('https://abcdefghijkl.supabase.co')).toBe('abcdefghijkl');
    expect(mod.projectRef('https://abcdefghijkl.supabase.in/')).toBe('abcdefghijkl');
    expect(() => mod.projectRef('https://example.com')).toThrow();
    expect(() => mod.projectRef('not a url')).toThrow();
  });

  it('percent-encodes the password so special characters survive', () => {
    const { databaseUrl } = mod.buildDatabaseUrls({
      supabaseUrl: 'https://abcdefghijkl.supabase.co',
      password: 'p@ss#1/2+3',
    });
    expect(databaseUrl).toContain('p%40ss%231%2F2%2B3@');
    expect(databaseUrl).not.toContain('p@ss#1');
  });

  it('routes the app through the pooler and migrations through the session port', () => {
    const { databaseUrl, directUrl, host } = mod.buildDatabaseUrls({
      supabaseUrl: 'https://abcdefghijkl.supabase.co',
      password: 'secret',
    });
    expect(host).toBe('aws-1-eu-west-1.pooler.supabase.com');
    expect(databaseUrl).toContain(':6543/postgres?sslmode=require&pgbouncer=true');
    expect(directUrl).toContain(':5432/postgres?sslmode=require');
    expect(directUrl).not.toContain('pgbouncer');
    expect(databaseUrl).toContain('postgres.abcdefghijkl:');
  });

  it('honours a custom pooler region and rejects a missing password', () => {
    const { host } = mod.buildDatabaseUrls({
      supabaseUrl: 'https://abcdefghijkl.supabase.co',
      password: 'secret',
      region: 'aws-0-eu-central-1',
    });
    expect(host).toBe('aws-0-eu-central-1.pooler.supabase.com');
    expect(() =>
      mod.buildDatabaseUrls({ supabaseUrl: 'https://abcdefghijkl.supabase.co', password: '' }),
    ).toThrow();
  });
});
