import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GitHub User Search",
  description: "Search for GitHub users by name",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
