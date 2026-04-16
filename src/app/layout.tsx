import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Task Desk",
  description: "A Next.js and MongoDB task dashboard with authentication.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
