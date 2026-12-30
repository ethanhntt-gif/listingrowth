import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Listingrowth — Get discovered everywhere",
  description:
    "Get your SaaS, AI or startup product listed across the directories your next customers already trust.",
  openGraph: {
    title: "Listingrowth — Get discovered everywhere",
    description: "One clear process for getting your product listed and discovered.",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
