"use client";

import { useRef } from "react";
import { logout } from "@/actions/auth";
import { forgetPages } from "@/lib/page-cache";

/**
 * Logout that first removes the pages kept for offline use, so the next person on a
 * shared phone never sees this school's students, balances or exam dates.
 */
export function LogoutForm({ children }: { children: React.ReactNode }) {
  const cleared = useRef(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    // Second pass, after the pages are gone: let the logout action run.
    if (cleared.current) return;
    const form = event.currentTarget;
    event.preventDefault();
    try {
      await forgetPages();
    } catch {
      // No Cache Storage on this browser: no pages were kept.
    }
    cleared.current = true;
    form.requestSubmit();
  }

  return (
    <form action={logout} onSubmit={(e) => void onSubmit(e)}>
      {children}
    </form>
  );
}
