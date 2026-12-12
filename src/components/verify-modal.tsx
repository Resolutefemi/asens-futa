"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Camera, IdentificationCard as IdentificationCard, UploadSimple as UploadSimple, X, ShieldCheck } from "@phosphor-icons/react/ssr";
import { LogoMark } from "./logo";

export function VerifyModalTrigger({
  label = "Verify Student ID",
  shortLabel,
  className,
}: {
  label?: string;
  shortLabel?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={className}
      >
        {shortLabel ? (
          <>
            <span className="hidden sm:inline">{label}</span>
            <span className="sm:hidden">{shortLabel}</span>
          </>
        ) : (
          label
        )}
      </button>
      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Verify student ID"
          >
          <button
            type="button"
            aria-label="Close"
            className="absolute inset-0 bg-black/60"
            onClick={() => setOpen(false)}
          />
          <div className="glass-strong rise relative z-10 my-auto w-full max-w-md rounded-3xl p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <LogoMark size={44} />
                <div className="leading-tight">
                  <p className="text-sm font-medium">Student ID verification</p>
                  <p className="mt-0.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    ASENS FUTA members only
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close dialog"
                className="glass-btn rounded-full border border-border p-1.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              This launchpad is exclusive to the Department of Software
              Engineering, FUTA. Snap or upload your student ID card to verify
              your identity and create a password for your account.
            </p>
            <div className="glass mt-3 flex items-start gap-2 rounded-2xl p-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <p className="text-xs leading-relaxed text-muted-foreground">
                Your card photo is processed and immediately discarded. Only
                your verified name, matric number, and password hash are kept.
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <Link
                href="/verify?mode=camera"
                onClick={() => setOpen(false)}
                className="glass glass-btn flex flex-col items-center gap-2 rounded-2xl p-4 text-center"
              >
                <Camera className="h-5 w-5" />
                <span className="text-sm font-medium">Snap with camera</span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                  use device camera
                </span>
              </Link>
              <Link
                href="/verify?mode=upload"
                onClick={() => setOpen(false)}
                className="glass glass-btn flex flex-col items-center gap-2 rounded-2xl p-4 text-center"
              >
                <UploadSimple className="h-5 w-5" />
                <span className="text-sm font-medium">Upload a photo</span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-subtle">
                  png or jpg
                </span>
              </Link>
            </div>

            <Link
              href="/verify?mode=login"
              onClick={() => setOpen(false)}
              className="liquid-btn mt-4 flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium"
            >
              Already verified? Log in with password
            </Link>

            <p className="mt-3 text-center font-mono text-[11px] text-subtle">
              <IdentificationCard className="mr-1 inline h-3.5 w-3.5" />
              Matric must match SEN/XX/XXXX
            </p>
          </div>
        </div>,
          document.body
      )}
    </>
  );
}
