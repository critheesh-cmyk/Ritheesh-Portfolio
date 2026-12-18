import type { Metadata, Viewport } from "next";
import { Unbounded, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-unbounded",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ),
  title: "RITHEESH — Portfolio 2026 | Computer Science & Interactive 3D",
  description:
    "Interactive 3D scroll-driven portfolio of Ritheesh, B.E. Computer Science student at Dr. NGP Institute of Technology. Building IoT projects and web apps.",
  openGraph: {
    title: "RITHEESH — Portfolio 2026",
    description:
      "Computer Science Student. Developer. Technology Enthusiast. Exploring IoT projects and web apps.",
    type: "website",
    locale: "en_US",
    siteName: "RITHEESH Portfolio",
  },
  twitter: {
    card: "summary_large_image",
    title: "RITHEESH — Portfolio 2026",
    description:
      "B.E. Computer Science student at Dr. NGP Institute of Technology building IoT projects and web apps.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#4E5466",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${unbounded.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-fog-dark font-mono text-text-white antialiased">
        {children}
      </body>
    </html>
  );
}
