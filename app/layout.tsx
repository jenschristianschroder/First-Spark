import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "First Spark · Shape one mind",
  description: "Shape your agent with property points. Observe its world, earn progress, and refine its capabilities.",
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
