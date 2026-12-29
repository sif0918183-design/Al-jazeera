'use client';

import { useEffect, useRef } from 'react';

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

function isField(el: Element | RadioNodeList | null): el is Field {
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;
}

/**
 * React 19 resets a `<form action={fn}>` once the action settles, which wipes
 * everything the member typed whenever validation fails. Snapshot the submitted
 * values and put them back after the reset lands.
 *
 * Files are never restored: the browser cannot reassign them. Passwords are
 * skipped by default; the login form opts in so a member can add a second-factor
 * code without retyping the password.
 */
export function useFormValuePersistence<T extends HTMLFormElement = HTMLFormElement>({
  enabled = true,
  keepPassword = false,
}: { enabled?: boolean; keepPassword?: boolean } = {}) {
  const ref = useRef<T>(null);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const keepPasswordRef = useRef(keepPassword);
  keepPasswordRef.current = keepPassword;

  useEffect(() => {
    const form = ref.current;
    if (!form) return;

    let snapshot: Array<{ name: string; value: string; checked?: boolean }> = [];

    const capture = () => {
      snapshot = [];
      for (const el of Array.from(form.elements)) {
        if (!isField(el) || !el.name) continue;
        if (el instanceof HTMLInputElement && ['file', 'hidden'].includes(el.type)) continue;
        if (el instanceof HTMLInputElement && el.type === 'password' && !keepPasswordRef.current) continue;
        if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) {
          snapshot.push({ name: el.name, value: el.value, checked: el.checked });
          continue;
        }
        snapshot.push({ name: el.name, value: el.value });
      }
    };

    const restore = () => {
      for (const item of snapshot) {
        const el = form.elements.namedItem(item.name);
        if (!isField(el)) continue;
        if (item.checked !== undefined) {
          if (el instanceof HTMLInputElement) el.checked = item.checked;
        } else if (!el.value && item.value) {
          el.value = item.value;
        }
      }
    };

    const onReset = () => {
      if (!enabledRef.current) return;
      requestAnimationFrame(() => {
        restore();
        setTimeout(restore, 150);
      });
    };

    form.addEventListener('submit', capture, true);
    form.addEventListener('reset', onReset);
    return () => {
      form.removeEventListener('submit', capture, true);
      form.removeEventListener('reset', onReset);
    };
  }, []);

  return ref;
}
