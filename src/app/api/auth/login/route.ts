import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { setSessionCookie, signSession, verifyPassword } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      matricNumber?: string;
      password?: string;
    };

    const matricNumber = body.matricNumber?.trim().toUpperCase() ?? "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!matricNumber || !password) {
      return NextResponse.json(
        { error: "Enter your matriculation number and password." },
        { status: 400 }
      );
    }

    const student = await db.student.findUnique({
      where: { matricNumber },
    });

    if (!student) {
      return NextResponse.json(
        { error: "No verified account found for that matric number. Verify your ID card first." },
        { status: 401 }
      );
    }

    if (!student.passwordHash) {
      return NextResponse.json(
        { error: "No password set yet. Verify your ID card once to create a password." },
        { status: 401 }
      );
    }

    if (!verifyPassword(password, student.passwordHash)) {
      return NextResponse.json(
        { error: "Incorrect password." },
        { status: 401 }
      );
    }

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
    console.error("[api/auth/login]", error);
    return NextResponse.json(
      { error: "Could not sign in. Please try again." },
      { status: 500 }
    );
  }
}
