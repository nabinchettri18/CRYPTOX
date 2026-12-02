import type { Metadata } from "next";
import "./globals.css";
import "./cryptox-reference.css";

export const metadata: Metadata = {
  title: "CryptoX | P2P Trading",
  description: "Explore the CryptoX P2P trading interface and account tools.",
  icons: { icon: "/icon.svg", shortcut: "/icon.svg", apple: "/icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
