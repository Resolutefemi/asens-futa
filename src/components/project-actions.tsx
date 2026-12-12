"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, PencilSimple, ShareNetwork, Trash } from "@phosphor-icons/react/ssr";

export function ShareProjectButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // User cancelled or share failed; fall back to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <button
      type="button"
      onClick={handleShare}
      className="glass-btn inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium"
    >
      {copied ? (
        <>
          <Check className="h-4 w-4 text-emerald-500" /> Link copied
        </>
      ) : (
        <>
          <ShareNetwork className="h-4 w-4" /> Share launch
        </>
      )}
    </button>
  );
}

export function BuilderProjectControls({
  projectId,
  projectSlug,
  projectTitle,
}: {
  projectId: string;
  projectSlug: string;
  projectTitle: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function withdraw() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/projects/${projectId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not withdraw launch.");
        return;
      }
      router.push("/launchpad");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="glass rounded-3xl p-5">
      <h2 className="font-display text-sm font-medium uppercase tracking-[0.14em] text-muted-foreground">
        Manage your launch
      </h2>
      <div className="mt-3 flex flex-col gap-2.5">
        <Link
          href={`/submit?edit=${encodeURIComponent(projectSlug)}`}
          className="glass-btn inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium"
        >
          <PencilSimple className="h-4 w-4" /> Edit launch
        </Link>

        {!confirming ? (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-red-500/30 px-4 py-2 text-sm font-medium text-red-500 transition-colors hover:bg-red-500/10"
          >
            <Trash className="h-4 w-4" /> Withdraw launch
          </button>
        ) : (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-3 text-center">
            <p className="text-xs text-muted-foreground">
              Remove <span className="font-medium text-foreground">{projectTitle}</span> from this week?
            </p>
            <div className="mt-2.5 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={withdraw}
                className="rounded-full bg-red-500 px-3.5 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {busy ? "Withdrawing..." : "Confirm"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirming(false)}
                className="glass-btn rounded-full px-3.5 py-1.5 text-xs font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
      {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
    </div>
  );
}
