import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "./db";

export const SESSION_COOKIE = "asens_session";
const SESSION_DAYS = 90;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derived = scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return timingSafeEqual(keyBuf, derived);
}

function secretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ||
    "dev-only-insecure-secret-change-me-in-production";
  return new TextEncoder().encode(secret);
}

export type SessionPayload = {
  sub: string;
  matric: string;
  admin: boolean;
};

export async function signSession(payload: SessionPayload): Promise<string> {
  return await new SignJWT({ matric: payload.matric, admin: payload.admin })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secretKey());
}

/**
 * Short-lived signed grant produced right after successful ID-card
 * verification. Carries the extracted identity fields to /api/auth/complete
 * so a student cannot self-assert them without passing the verification gate.
 */
export type VerifyGrant = {
  fullName: string;
  matricNumber: string;
  department?: string;
  confidence: number;
  provider: string;
  cardHash: string;
};

export async function signVerifyGrant(grant: VerifyGrant): Promise<string> {
  return await new SignJWT({ grant })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(secretKey());
}

export async function readVerifyGrant(token: string): Promise<VerifyGrant | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (!payload.grant || typeof payload.grant !== "object") return null;
    return payload.grant as VerifyGrant;
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
    path: "/",
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

async function _getSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (!payload.sub) return null;
    return {
      sub: payload.sub,
      matric: (payload.matric as string) ?? "",
      admin: Boolean(payload.admin),
    };
  } catch {
    return null;
  }
}

export const getSession = cache(_getSession);

export async function getCurrentStudent() {
  const session = await getSession();
  if (!session) return null;
  return await db.student.findUnique({
    where: { id: session.sub },
  });
}
