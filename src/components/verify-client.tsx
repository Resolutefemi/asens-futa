"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { SealCheck as SealCheck, Camera, CheckCircle as CheckCircle, IdentificationCard as IdentificationCard, CircleNotch as CircleNotch, Lock, ArrowsClockwise as ArrowsClockwise, Scan, ShieldCheck, UploadSimple as UploadSimple, XCircle } from "@phosphor-icons/react/ssr";
import { LogoMark } from "./logo";
import { cn } from "@/lib/utils";
import { compressImage } from "@/lib/client-image";

type Extracted = {
  fullName: string;
  matricNumber: string;
  department?: string;
  confidence: number;
};

type VerifyResponse = {
  status: "ok" | "rejected";
  reason?: string;
  provider?: string;
  grant?: string;
  fields?: Extracted;
  returningStudent?: boolean;
};

const MATRIC_RE = /^SEN\/\d{2}\/\d{4}$/;
const JAMB_RE = /^\d{12}[A-Z]{2}$/;

export function VerifyClient({
  signedIn,
  viewerName,
  viewerMatric,
}: {
  signedIn: boolean;
  viewerName: string | null;
  viewerMatric: string | null;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const initialParam = params.get("mode");
  const initialMode = initialParam === "upload" ? "upload" : "camera";

  const cameraRef = useRef<HTMLInputElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const [authTab, setAuthTab] = useState<"verify" | "login">(
    initialParam === "login" ? "login" : "verify"
  );
  const [mode, setMode] = useState<"camera" | "upload">(initialMode);
  const [verifyType, setVerifyType] = useState<"standard" | "custom">("standard");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<VerifyResponse | null>(null);
  const [edited, setEdited] = useState<Extracted | null>(null);
  const [matricError, setMatricError] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState("");

  // Password login state
  const [loginMatric, setLoginMatric] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState("");

  useEffect(() => {
    const m = params.get("mode");
    if (m === "login") {
      setAuthTab("login");
    } else if (m === "upload") {
      setAuthTab("verify");
      setMode("upload");
      setTimeout(() => uploadRef.current?.click(), 300);
    }
  }, [params]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const compressed = await compressImage(f, 1600, 0.9);
    setFile(compressed);
    setResult(null);
    setEdited(null);
    setPreview(URL.createObjectURL(compressed));
    e.target.value = "";
  }

  async function verify() {
    if (!file) return;
    setVerifying(true);
    setResult(null);
    setEdited(null);
    setCompleteError("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("mode", verifyType);
      const res = await fetch("/api/verify-id", { method: "POST", body: form });
      const data: VerifyResponse = await res.json();
      setResult(data);
      if (data.status === "ok" && data.fields) setEdited({ ...data.fields });
    } catch {
      setResult({ status: "rejected", reason: "Network error. Please try again." });
    } finally {
      setVerifying(false);
    }
  }

  async function complete() {
    if (!result?.grant || !edited) return;
    const val = edited.matricNumber.trim().toUpperCase();
    if (verifyType === "custom" ? !JAMB_RE.test(val) : !MATRIC_RE.test(val)) {
      setMatricError(
        verifyType === "custom"
          ? "JAMB registration number must be 14 characters (e.g. 202610012345AB)."
          : "Matric must match SEN/XX/XXXX exactly."
      );
      return;
    }
    if (password.length < 6) {
      setCompleteError("Create a password of at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setCompleteError("Passwords do not match.");
      return;
    }
    setCompleting(true);
    setCompleteError("");
    try {
      const res = await fetch("/api/auth/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grant: result.grant, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCompleteError(data.error ?? "Could not complete sign-in.");
        return;
      }
      router.push("/launchpad");
      router.refresh();
    } catch {
      setCompleteError("Network error. Please try again.");
    } finally {
      setCompleting(false);
    }
  }

  async function loginWithPassword(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    if (!loginMatric.trim() || !loginPassword) {
      setLoginError("Enter your matric number and password.");
      return;
    }
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          matricNumber: loginMatric.trim().toUpperCase(),
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error ?? "Could not sign in.");
        return;
      }
      router.push("/launchpad");
      router.refresh();
    } catch {
      setLoginError("Network error. Please try again.");
    } finally {
      setLoggingIn(false);
    }
  }

  function onMatricChange(v: string) {
    const up = v.toUpperCase();
    setEdited((e) => (e ? { ...e, matricNumber: up } : e));
    if (up && (verifyType === "custom" ? !JAMB_RE.test(up) : !MATRIC_RE.test(up))) {
      setMatricError(
        verifyType === "custom"
          ? "JAMB Reg No. must be 12 digits + 2 letters (e.g. 202610012345AB)"
          : "Matric must match SEN/XX/XXXX (e.g. SEN/25/7497)"
      );
    } else {
      setMatricError("");
    }
  }

  // ── Already verified state ──────────────────────────────
  if (signedIn) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 sm:py-24">
        <div className="glass rounded-3xl p-8 text-center">
          <CheckCircle className="mx-auto h-10 w-10" />
          <h1 className="font-display mt-4 text-xl font-medium tracking-tight">You&apos;re verified</h1>
          <p className="mt-2 font-mono text-sm text-muted-foreground">
            {viewerName} · {viewerMatric}
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            Your student ID has been validated against the department register
            format. You can upvote, submit builds and comment.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href="/submit"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-85"
            >
              Submit a build
            </Link>
            <Link
              href="/settings"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-medium transition-colors hover:border-border-strong"
            >
              Profile settings
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const accepted = result?.status === "ok";

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:py-16">
      <div className="text-center">
        <LogoMark size={56} className="mx-auto" />
        <h1 className="font-display mt-4 text-2xl font-medium tracking-tight sm:text-3xl">
          {authTab === "login" ? "Sign in to ASENS" : "Verify your student ID"}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          {authTab === "login"
            ? "Already verified your ID card? Sign in with your matriculation number and password."
            : "Snap or upload your FUTA student ID card to verify your identity and set a password."}
        </p>
      </div>

      {/* Auth mode switch: Verify ID vs Password Login */}
      <div className="mt-6 grid grid-cols-2 gap-1.5 rounded-full border border-border p-1">
        <button
          type="button"
          onClick={() => setAuthTab("verify")}
          className={cn(
            "rounded-full px-3 py-2 text-xs font-medium transition-colors",
            authTab === "verify"
              ? "bg-foreground text-background"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Verify ID Card
        </button>
        <button
          type="button"
          onClick={() => setAuthTab("login")}
          className={cn(
            "rounded-full px-3 py-2 text-xs font-medium transition-colors",
            authTab === "login"
              ? "bg-foreground text-background"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Log in with Password
        </button>
      </div>

      {authTab === "login" ? (
        <form onSubmit={loginWithPassword} className="glass mt-6 rounded-3xl p-6 rise">
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
                Matriculation or JAMB Reg No.
              </span>
              <input
                type="text"
                value={loginMatric}
                onChange={(e) => setLoginMatric(e.target.value.toUpperCase())}
                placeholder="SEN/25/7497"
                className="frost-pill font-mono"
                autoComplete="username"
                required
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
                Password
              </span>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter your password"
                className="frost-pill"
                autoComplete="current-password"
                required
              />
            </label>
          </div>

          {loginError && (
            <p className="mt-3 text-xs font-medium text-red-500">{loginError}</p>
          )}

          <button
            type="submit"
            disabled={loggingIn}
            className="liquid-btn mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold disabled:opacity-60"
          >
            {loggingIn ? (
              <>
                <CircleNotch className="h-4 w-4 animate-spin" /> Signing in...
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" /> Sign in
              </>
            )}
          </button>

          <p className="mt-4 text-center text-xs text-muted-foreground">
            First time here or forgot your password?{" "}
            <button
              type="button"
              onClick={() => setAuthTab("verify")}
              className="font-medium text-foreground underline underline-offset-4"
            >
              Verify your student ID to set or reset it
            </button>
          </p>
        </form>
      ) : (
        <>

      {/* Verification type toggle */}
      <div className="mt-6 grid grid-cols-2 gap-1.5 rounded-full border border-border p-1">
        <button
          type="button"
          onClick={() => {
            setVerifyType("standard");
            setResult(null);
            setEdited(null);
            setMatricError("");
          }}
          className={cn(
            "rounded-full px-3 py-2 text-xs font-medium transition-colors",
            verifyType === "standard"
              ? "bg-foreground text-background"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Student ID (SEN/XX/XXXX)
        </button>
        <button
          type="button"
          onClick={() => {
            setVerifyType("custom");
            setResult(null);
            setEdited(null);
            setMatricError("");
          }}
          className={cn(
            "rounded-full px-3 py-2 text-xs font-medium transition-colors",
            verifyType === "custom"
              ? "bg-foreground text-background"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          100L Custom (JAMB Reg No.)
        </button>
      </div>

      {verifyType === "custom" && (
        <p className="mt-3 text-center text-xs leading-relaxed text-muted-foreground">
          New 100-level without a matric number or ID card yet? Upload your JAMB
          slip, admission letter, or custom 100L ID. The AI checks your 14-character
          JAMB registration number (e.g. <span className="font-mono">202610012345AB</span>).
        </p>
      )}

      {/* Privacy note */}
      <div className="glass mt-6 flex items-start gap-2.5 rounded-2xl p-4">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          Your card photo is processed and immediately discarded. Only your
          verified name and matric number are stored, with a one-way hash of
          the card image for re-verification.
        </p>
      </div>

      {/* Mode picker */}
      {!preview && (
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              setMode("camera");
              cameraRef.current?.click();
            }}
            className={cn(
              "flex flex-col items-center gap-2 rounded-2xl border p-5 transition-colors",
              mode === "camera"
                ? "border-foreground/50 bg-card"
                : "border-border bg-card hover:border-border-strong"
            )}
          >
            <Camera className="h-5 w-5" />
            <span className="text-sm font-medium">Snap with camera</span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-subtle">
              rear camera preferred
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("upload");
              uploadRef.current?.click();
            }}
            className={cn(
              "flex flex-col items-center gap-2 rounded-2xl border p-5 transition-colors",
              mode === "upload"
                ? "border-foreground/50 bg-card"
                : "border-border bg-card hover:border-border-strong"
            )}
          >
            <UploadSimple className="h-5 w-5" />
            <span className="text-sm font-medium">Upload a photo</span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-subtle">
              png or jpg
            </span>
          </button>
        </div>
      )}

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={onFile}
        className="hidden"
        aria-label="Take a photo of your student ID card"
      />
      <input
        ref={uploadRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={onFile}
        className="hidden"
        aria-label="Upload a photo of your student ID card"
      />

      {/* Preview + verify */}
      {preview && (
        <div className="glass mt-6 rounded-3xl p-4 rise">
          <div className="relative overflow-hidden rounded-2xl border border-border bg-muted">
            <img src={preview} alt="Student ID card preview" className="max-h-72 w-full object-contain" />
            <Scan className="pointer-events-none absolute inset-0 m-auto h-10 w-10 text-foreground/30" />
          </div>
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={verify}
              disabled={verifying}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-foreground px-5 py-3 text-sm font-medium text-background transition-all hover:opacity-85 active:scale-[0.99] disabled:opacity-70"
            >
              {verifying ? (
                <>
                  <CircleNotch className="h-4 w-4 animate-spin" /> Reading the card...
                </>
              ) : (
                <>
                  <IdentificationCard className="h-4 w-4" /> Verify this card
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setPreview(null);
                setResult(null);
                setEdited(null);
              }}
              aria-label="Choose a different photo"
              className="rounded-full border border-border p-3 text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowsClockwise className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Rejected */}
      {result?.status === "rejected" && (
        <div className="glass mt-5 rounded-2xl p-4 rise">
          <div className="flex items-start gap-2.5">
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
            <div>
              <p className="text-sm font-medium">Verification failed</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {result.reason}
              </p>
              <p className="mt-2 font-mono text-[11px] text-subtle">
                {verifyType === "custom"
                  ? "Accepted format: 14-character JAMB Reg No. (e.g. 202610012345AB)"
                  : "Accepted format: SEN/XX/XXXX (e.g. SEN/25/7497)"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Accepted: confirm extracted fields */}
      {accepted && edited && (
        <div className="glass mt-5 rounded-3xl p-5 rise">
          <div className="flex items-center gap-2.5">
            <SealCheck className="h-5 w-5" />
            <div>
              <p className="text-sm font-medium">Card verified</p>
              <p className="font-mono text-[11px] text-subtle">
                Confirm your details below
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-4">
            <label className="block">
              <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
                Full name
              </span>
              <input
                type="text"
                value={edited.fullName}
                onChange={(e) =>
                  setEdited({ ...edited, fullName: e.target.value })
                }
                className="frost-pill"
                maxLength={80}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
                {verifyType === "custom" ? "JAMB registration number" : "Matriculation number"}
              </span>
              <input
                type="text"
                value={edited.matricNumber}
                onChange={(e) => onMatricChange(e.target.value)}
                placeholder={verifyType === "custom" ? "202610012345AB" : "SEN/25/7497"}
                className={cn("frost-pill font-mono", matricError && "border-red-500")}
                maxLength={verifyType === "custom" ? 14 : 16}
              />
              {matricError && (
                <span className="mt-1.5 block text-xs font-medium text-red-500">
                  {matricError}
                </span>
              )}
            </label>
            {edited.department && (
              <p className="font-mono text-[11px] text-subtle">
                Department: {edited.department}
              </p>
            )}

            <label className="block">
              <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
                Create a password (min 6 characters)
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Choose a password for future sign ins"
                className="frost-pill"
                autoComplete="new-password"
                minLength={6}
                required
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-subtle">
                Confirm password
              </span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re enter your password"
                className="frost-pill"
                autoComplete="new-password"
                minLength={6}
                required
              />
            </label>
          </div>

          <button
            type="button"
            onClick={complete}
            disabled={
              completing ||
              Boolean(matricError) ||
              edited.fullName.trim().length < 3 ||
              password.length < 6 ||
              password !== confirmPassword
            }
            className="liquid-btn mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold disabled:opacity-60"
          >
            {completing ? (
              <>
                <CircleNotch className="h-4 w-4 animate-spin" /> Opening the launchpad...
              </>
            ) : result.returningStudent ? (
              <>
                <Lock className="h-4 w-4" /> Save password &amp; sign in
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4" /> Create password &amp; enter
              </>
            )}
          </button>
          {completeError && (
            <p className="mt-2.5 text-xs font-medium text-red-500">{completeError}</p>
          )}
        </div>
      )}
        </>
      )}
    </div>
  );
}
