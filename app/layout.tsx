import type { Metadata } from "next"; import "./globals.css";
export const metadata: Metadata = { title: "CryptoX | P2P Trading", description: "CryptoX P2P trading platform" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }