import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "First Spark · Teach one mind",
  description: "An untrained mind. A world of possibility. Teach your agent and observe what it learns.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "First Spark", statusBarStyle: "default" },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
