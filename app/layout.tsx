import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShuleKit Kenya | CBC Learning Resources",
  description: "Discover practical CBC teaching and learning resources for Kenya.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
