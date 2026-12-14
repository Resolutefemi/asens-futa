import React from "react";
import type { CSSProperties } from "react";
import { ImageResponse } from "next/og";
import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { db } from "@/lib/db";
import { getMediaBytes, mediaUrl } from "@/lib/media";
import { initialsOf, levelLabel } from "@/lib/utils";

export const runtime = "nodejs";

const h = (
  type: keyof React.JSX.IntrinsicElements,
  style: CSSProperties,
  children?: React.ReactNode,
  props: Record<string, unknown> = {}
) => React.createElement(type, { style, ...props }, children);

async function readLogoDataUri(): Promise<string | null> {
  for (const file of [
    path.join(process.cwd(), "public", "logo.png"),
    path.join(process.cwd(), "logo.png"),
  ]) {
    try {
      const buf = await readFile(file);
      return `data:image/png;base64,${buf.toString("base64")}`;
    } catch {
      continue;
    }
  }
  return null;
}

async function mediaDataUri(id: string | null): Promise<string | null> {
  if (!id) return null;
  try {
    if (id.startsWith("http://") || id.startsWith("https://")) {
      const url = mediaUrl(id, { avatar: true }) ?? id;
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) return null;
      const mime = res.headers.get("content-type") || "image/jpeg";
      const buf = Buffer.from(await res.arrayBuffer());
      return `data:${mime};base64,${buf.toString("base64")}`;
    }
    const media = await getMediaBytes(id);
    if (!media) return null;
    return `data:${media.mime};base64,${Buffer.from(media.bytes).toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ matric: string }> }
) {
  const { matric } = await params;
  const normalized = matric.replace(/-/g, "/");

  const student = await db.student.findUnique({
    where: { matricNumber: normalized },
    include: {
      projects: {
        where: { approved: true, disqualified: false },
        select: { _count: { select: { votes: true } } },
      },
      _count: { select: { wins: true } },
    },
  });

  if (!student) {
    return NextResponse.json({ error: "Builder not found." }, { status: 404 });
  }

  const totalVotes = student.projects.reduce((sum, p) => sum + p._count.votes, 0);
  const [logoDataUri, avatarDataUri] = await Promise.all([
    readLogoDataUri(),
    mediaDataUri(student.avatarMediaId),
  ]);

  const element = h(
    "div",
    {
      width: "1200px",
      height: "630px",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      background: "linear-gradient(135deg, #050505 0%, #0F0F11 60%, #17140B 100%)",
      padding: "48px 56px",
      fontFamily: "sans-serif",
      position: "relative",
    },
    [
      h("div", {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: "5px",
        background: "linear-gradient(90deg, #B08D2E 0%, #F0D57A 50%, #B08D2E 100%)",
      }),

      // Header
      h(
        "div",
        { display: "flex", alignItems: "center", justifyContent: "space-between" },
        [
          h("div", { display: "flex", alignItems: "center", gap: "14px" }, [
            logoDataUri
              ? h("img", { width: "48px", height: "48px", borderRadius: "24px" }, undefined, {
                  src: logoDataUri,
                })
              : h("div", {
                  width: "48px",
                  height: "48px",
                  borderRadius: "24px",
                  background: "#262626",
                }),
            h(
              "div",
              {
                color: "#FFFFFF",
                fontSize: "18px",
                fontWeight: 700,
                letterSpacing: "3px",
                textTransform: "uppercase",
              },
              "ASENS FUTA"
            ),
          ]),
          h(
            "div",
            {
              color: "#F0D57A",
              fontSize: "15px",
              fontWeight: 600,
              letterSpacing: "2px",
              textTransform: "uppercase",
              border: "1px solid rgba(240,213,122,0.4)",
              borderRadius: "999px",
              padding: "8px 18px",
            },
            "Verified Builder"
          ),
        ]
      ),

      // Builder Profile
      h("div", { display: "flex", alignItems: "center", gap: "36px" }, [
        avatarDataUri
          ? h(
              "img",
              {
                width: "160px",
                height: "160px",
                borderRadius: "80px",
                border: "3px solid #F0D57A",
              },
              undefined,
              { src: avatarDataUri }
            )
          : h(
              "div",
              {
                width: "160px",
                height: "160px",
                borderRadius: "80px",
                background: "#1F1F1F",
                border: "3px solid #F0D57A",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#F0D57A",
                fontSize: "52px",
                fontWeight: 700,
              },
              initialsOf(student.fullName)
            ),
        h("div", { display: "flex", flexDirection: "column", gap: "10px", flex: "1" }, [
          h(
            "div",
            { color: "#FFFFFF", fontSize: "50px", fontWeight: 800, lineHeight: "1.08" },
            student.fullName
          ),
          h(
            "div",
            { color: "#A1A1AA", fontSize: "20px", letterSpacing: "1px" },
            `${student.matricNumber}${
              student.level ? ` · ${levelLabel(student.level)}` : ""
            } · Software Engineering`
          ),
          student.bio
            ? h(
                "div",
                { color: "#D4D4D8", fontSize: "20px", lineHeight: "1.4", marginTop: "4px" },
                student.bio.slice(0, 140)
              )
            : null,
          student.techStack.length > 0
            ? h(
                "div",
                { display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "8px" },
                student.techStack.slice(0, 6).map((t) =>
                  h(
                    "div",
                    {
                      color: "#E4E4E7",
                      border: "1px solid #3F3F46",
                      borderRadius: "999px",
                      padding: "5px 14px",
                      fontSize: "15px",
                    },
                    t
                  )
                )
              )
            : null,
        ]),
      ]),

      // Stats Footer
      h(
        "div",
        {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "1px solid #27272A",
          paddingTop: "24px",
        },
        [
          h("div", { display: "flex", gap: "48px" }, [
            h("div", { display: "flex", alignItems: "baseline", gap: "10px" }, [
              h("div", { color: "#FFFFFF", fontSize: "32px", fontWeight: 800 }, `${student.projects.length}`),
              h("div", { color: "#A1A1AA", fontSize: "16px", textTransform: "uppercase" }, "Launches"),
            ]),
            h("div", { display: "flex", alignItems: "baseline", gap: "10px" }, [
              h("div", { color: "#FFFFFF", fontSize: "32px", fontWeight: 800 }, `${totalVotes}`),
              h("div", { color: "#A1A1AA", fontSize: "16px", textTransform: "uppercase" }, "Upvotes"),
            ]),
            h("div", { display: "flex", alignItems: "baseline", gap: "10px" }, [
              h("div", { color: "#F0D57A", fontSize: "32px", fontWeight: 800 }, `${student._count.wins}`),
              h("div", { color: "#A1A1AA", fontSize: "16px", textTransform: "uppercase" }, "Wins"),
            ]),
          ]),
          h(
            "div",
            { color: "#71717A", fontSize: "16px", letterSpacing: "2px" },
            "Builder of the Week"
          ),
        ]
      ),
    ]
  );

  return new ImageResponse(element, { width: 1200, height: 630 });
}
