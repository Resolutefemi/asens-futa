import React from "react";
import type { CSSProperties } from "react";
import { ImageResponse } from "next/og";
import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { db } from "@/lib/db";
import { cycleLabel } from "@/lib/cycles";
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

async function mediaDataUri(id: string | null, avatar = false): Promise<string | null> {
  if (!id) return null;
  try {
    if (id.startsWith("http://") || id.startsWith("https://")) {
      const url = mediaUrl(id, { avatar }) ?? id;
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
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const project = await db.project.findUnique({
    where: { slug },
    include: {
      builder: true,
      cycle: true,
      _count: { select: { votes: true } },
    },
  });

  if (!project || project.disqualified || !project.approved) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const [logoDataUri, avatarDataUri] = await Promise.all([
    readLogoDataUri(),
    mediaDataUri(project.builder.avatarMediaId, true),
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

      // Top bar
      h(
        "div",
        {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        },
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
          h("div", { display: "flex", alignItems: "center", gap: "12px" }, [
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
              cycleLabel(project.cycle)
            ),
            h(
              "div",
              {
                color: "#0A0A0A",
                background: "#F4F4F5",
                fontSize: "16px",
                fontWeight: 700,
                borderRadius: "999px",
                padding: "8px 18px",
              },
              `${project._count.votes} upvotes`
            ),
          ]),
        ]
      ),

      // Main project info
      h("div", { display: "flex", flexDirection: "column", gap: "16px" }, [
        h(
          "div",
          {
            color: "#FFFFFF",
            fontSize: "56px",
            fontWeight: 800,
            lineHeight: "1.08",
          },
          project.title
        ),
        h(
          "div",
          {
            color: "#D4D4D8",
            fontSize: "26px",
            lineHeight: "1.35",
          },
          project.tagline
        ),
        project.techStack.length > 0
          ? h(
              "div",
              { display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "6px" },
              project.techStack.slice(0, 6).map((t) =>
                h(
                  "div",
                  {
                    color: "#E4E4E7",
                    border: "1px solid #3F3F46",
                    borderRadius: "999px",
                    padding: "6px 16px",
                    fontSize: "16px",
                  },
                  t
                )
              )
            )
          : null,
      ]),

      // Builder footer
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
          h("div", { display: "flex", alignItems: "center", gap: "16px" }, [
            avatarDataUri
              ? h(
                  "img",
                  {
                    width: "60px",
                    height: "60px",
                    borderRadius: "30px",
                    border: "2px solid #F0D57A",
                  },
                  undefined,
                  { src: avatarDataUri }
                )
              : h(
                  "div",
                  {
                    width: "60px",
                    height: "60px",
                    borderRadius: "30px",
                    background: "#1F1F1F",
                    border: "2px solid #F0D57A",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#F0D57A",
                    fontSize: "22px",
                    fontWeight: 700,
                  },
                  initialsOf(project.builder.fullName)
                ),
            h("div", { display: "flex", flexDirection: "column", gap: "4px" }, [
              h(
                "div",
                { color: "#FFFFFF", fontSize: "22px", fontWeight: 700 },
                project.builder.fullName
              ),
              h(
                "div",
                { color: "#A1A1AA", fontSize: "16px" },
                `${project.builder.matricNumber}${
                  project.builder.level ? ` · ${levelLabel(project.builder.level)}` : ""
                }`
              ),
            ]),
          ]),
          h(
            "div",
            {
              color: "#71717A",
              fontSize: "16px",
              letterSpacing: "2px",
            },
            "Builder of the Week"
          ),
        ]
      ),
    ]
  );

  return new ImageResponse(element, { width: 1200, height: 630 });
}
