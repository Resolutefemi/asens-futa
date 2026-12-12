import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hashPassword, readVerifyGrant, setSessionCookie, signSession } from "@/lib/auth";
import { isAdminMatric } from "@/lib/admin";
import { JAMB_REGEX } from "@/lib/verification";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { grant?: string; password?: string };
    if (!body.grant) {
      return NextResponse.json({ error: "Missing verification grant." }, { status: 400 });
    }
    const grant = await readVerifyGrant(body.grant);
    if (!grant) {
      return NextResponse.json(
        { error: "Verification grant expired. Please verify your ID card again." },
        { status: 401 }
      );
    }

    const rawPassword = typeof body.password === "string" ? body.password : "";
    const existing = await db.student.findUnique({
      where: { matricNumber: grant.matricNumber },
      select: { passwordHash: true },
    });

    if (rawPassword && rawPassword.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    if (!rawPassword && !existing?.passwordHash) {
      return NextResponse.json(
        { error: "Please create a password (at least 6 characters)." },
        { status: 400 }
      );
    }

    const passwordHash = rawPassword ? hashPassword(rawPassword) : undefined;
    const admin = isAdminMatric(grant.matricNumber);
    const is100LevelCustom = JAMB_REGEX.test(grant.matricNumber);

    const student = await db.student.upsert({
      where: { matricNumber: grant.matricNumber },
      update: {
        idCardHash: grant.cardHash,
        isAdmin: admin,
        ...(passwordHash ? { passwordHash } : {}),
      },
      create: {
        matricNumber: grant.matricNumber,
        fullName: grant.fullName,
        level: is100LevelCustom ? "100" : undefined,
        isAdmin: admin,
        idCardHash: grant.cardHash,
        passwordHash,
      },
    });

    const session = await signSession({
      sub: student.id,
      matric: student.matricNumber,
      admin: student.isAdmin,
    });
    await setSessionCookie(session);

    return NextResponse.json({
      ok: true,
      student: {
        id: student.id,
        fullName: student.fullName,
        matricNumber: student.matricNumber,
        level: student.level,
        isAdmin: student.isAdmin,
      },
    });
  } catch (error) {
    console.error("[api/auth/complete]", error);
    return NextResponse.json({ error: "Could not complete sign-in." }, { status: 500 });
  }
}
