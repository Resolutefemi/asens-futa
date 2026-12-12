"use client";

import { useState } from "react";
import { CheckCircle, CircleNotch, Lock } from "@phosphor-icons/react/ssr";

export function ChangePasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaved(false);

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not update password.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSaved(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="glass mt-8 rounded-3xl p-6">
      <div className="flex items-center gap-2.5">
        <Lock className="h-4 w-4 text-muted-foreground" />
        <h2 className="font-display text-lg font-bold tracking-tight">
          {hasPassword ? "Change password" : "Set a password"}
        </h2>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Use your matric number and password to sign in on any device or browser.
      </p>

      <div className="mt-5 space-y-4">
        {hasPassword && (
          <label className="block">
            <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
              Current password
            </span>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="frost-pill"
              autoComplete="current-password"
              required
            />
          </label>
        )}
        <label className="block">
          <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
            New password (min 6 characters)
          </span>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="frost-pill"
            autoComplete="new-password"
            minLength={6}
            required
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
            Confirm new password
          </span>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="frost-pill"
            autoComplete="new-password"
            minLength={6}
            required
          />
        </label>
      </div>

      {error && <p className="mt-3 text-xs font-medium text-red-500">{error}</p>}
      {saved && (
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-500">
          <CheckCircle className="h-4 w-4" /> Password updated.
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="liquid-btn mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
      >
        {busy ? (
          <>
            <CircleNotch className="h-4 w-4 animate-spin" /> Saving...
          </>
        ) : hasPassword ? (
          "Update password"
        ) : (
          "Save password"
        )}
      </button>
    </form>
  );
}
