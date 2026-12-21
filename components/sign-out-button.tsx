"use client";

import { LogOut } from "lucide-react";
import { signOutAction } from "@/lib/auth-actions";

export function SignOutButton({ className = "btn btn-outline btn-sm", onDone }: { className?: string; onDone?: () => void }) {
  return (
    <form action={signOutAction} onSubmit={onDone}>
      <button type="submit" className={className}>
        <LogOut className="size-4" aria-hidden="true" />
        Log out
      </button>
    </form>
  );
}
