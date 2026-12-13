import "./globals.css";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://leanloop7.vercel.app"),
  title: {
    default: "LeanLoop — AI cost intelligence",
    template: "%s · LeanLoop",
  },
  description:
    "LeanLoop measures cost per successful task, catches agent loops, redundant tool calls and context bloat, and shows you exactly what to fix.",
  applicationName: "LeanLoop",
  icons: {
    icon: [
      {
        url: `data:image/svg+xml,${encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0A0A0A"/><g fill="none" stroke="#F5F5F5" stroke-width="4.2"><path d="M13.6 5 6 16l7.6 11"/><path d="M18.4 5 26 16l-7.6 11"/></g></svg>',
        )}`,
        type: "image/svg+xml",
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#0A0A0A",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased">{children}</body>
    </html>
  );
}
