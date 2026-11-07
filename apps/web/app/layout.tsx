import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "LeanLoop",
  description: "Find and fix waste in AI agents",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
