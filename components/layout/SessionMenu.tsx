'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { UserRound } from 'lucide-react';

type SessionSummary = { name: string; isAdmin: boolean } | null;

export function SessionMenu() {
  const [session, setSession] = useState<SessionSummary>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/session', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: SessionSummary) => {
        if (!cancelled) {
          setSession(data);
          setLoaded(true);
        }
      })
      .catch(() => setLoaded(true));
    return () => {
      cancelled = true;
    };
  }, []);

  if (!loaded) {
    return <span className="h-9 w-20 animate-pulse rounded-lg bg-surface-muted" aria-hidden />;
  }

  if (!session) {
    return (
      <Link
        href="/login"
        className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-ink-700 hover:bg-surface-muted"
      >
        <UserRound className="h-4 w-4" aria-hidden />
        دخول
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <Link
        href="/dashboard"
        className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-primary-700 hover:bg-primary-50"
      >
        <UserRound className="h-4 w-4" aria-hidden />
        حسابي
      </Link>
      {session.isAdmin ? (
        <Link href="/admin" className="rounded-lg px-2 py-1.5 text-xs font-semibold text-ink-500 hover:text-ink">
          الإدارة
        </Link>
      ) : null}
    </div>
  );
}
