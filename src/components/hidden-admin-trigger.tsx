"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { CircleNotch, Lock, X } from "@phosphor-icons/react/ssr";

export function HiddenAdminTrigger({
  label,
  isAdmin,
}: {
  label: string;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const tapsRef = useRef<{ count: number; last: number }>({ count: 0, last: 0 });
  const [open, setOpen] = useState(false);
  const [matricNumber, setMatricNumber] = useState("SEN/25/7497");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function onTap() {
    if (isAdmin) return;
    const now = Date.now();
    if (now - tapsRef.current.last > 1200) {
      tapsRef.current = { count: 1, last: now };
    } else {
      tapsRef.current = { count: tapsRef.current.count + 1, last: now };
    }
    if (tapsRef.current.count >= 3) {
      tapsRef.current = { count: 0, last: 0 };
      setOpen(true);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matricNumber, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not sign in.");
        return;
      }
      setOpen(false);
      setPassword("");
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <span onClick={onTap} className="select-none">
        {label}
      </span>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Chapter sign in"
          >
            <button
              type="button"
              aria-label="Close"
              className="absolute inset-0 bg-black/60"
              onClick={() => setOpen(false)}
            />
            <form
              onSubmit={onSubmit}
              className="glass-strong relative z-10 w-full max-w-sm rounded-3xl p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <p className="font-display text-base font-bold">Chapter Access</p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  className="rounded-full p-1 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 space-y-3">
                <input
                  type="text"
                  value={matricNumber}
                  onChange={(e) => setMatricNumber(e.target.value.toUpperCase())}
                  placeholder="Matric Number"
                  className="frost-pill font-mono"
                  required
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="frost-pill"
                  autoFocus
                  required
                />
              </div>
              {error && <p className="mt-2.5 text-xs text-red-400">{error}</p>}
              <button
                type="submit"
                disabled={busy}
                className="liquid-btn mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
              >
                {busy ? (
                  <CircleNotch className="h-4 w-4 animate-spin" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                Continue
              </button>
            </form>
          </div>,
          document.body
        )}
    </>
  );
}
