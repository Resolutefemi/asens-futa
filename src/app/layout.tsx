import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { getCurrentStudent } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { MobileDock } from "@/components/mobile-dock";

const displayFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const bodyFont = Inter({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://asens-futa.vercel.app"
  ),
  title: {
    default: "ASENS FUTA · Builder of the Week",
    template: "%s · ASENS FUTA",
  },
  description:
    "The official launchpad and showcase of ASENS, FUTA Chapter. Ship your build, claim the week.",
  openGraph: {
    title: "ASENS FUTA · Builder of the Week",
    description:
      "The official launchpad and showcase of ASENS, FUTA Chapter. Ship your build, claim the week.",
    images: [
      {
        url: "/logo-512.png",
        width: 512,
        height: 512,
        alt: "ASENS FUTA logo",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "ASENS FUTA · Builder of the Week",
    description:
      "The official launchpad and showcase of ASENS, FUTA Chapter. Ship your build, claim the week.",
    images: ["/logo-512.png"],
  },
};

const themeScript = `(function(){try{var t=localStorage.getItem('asens-theme')||'dark';var d=t!=='light';document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=t;}catch(e){document.documentElement.classList.add('dark');}})();`;

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const student = await getCurrentStudent();
  const viewer = student
    ? {
        id: student.id,
        fullName: student.fullName,
        matricNumber: student.matricNumber,
        isAdmin: student.isAdmin,
        avatarMediaId: student.avatarMediaId,
      }
    : null;

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${displayFont.variable} ${bodyFont.variable} ${jetbrains.variable} font-sans min-h-screen flex flex-col`}
      >
        {/* Theme boot: runs synchronously before first paint to avoid a flash */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <SiteHeader viewer={viewer} />
        <main className="flex-1 pb-24 pt-14">{children}</main>
        <SiteFooter />
        <MobileDock viewer={viewer} />
      </body>
    </html>
  );
}
