import type { Metadata } from "next";
import "./globals.css";
import "./cryptox-reference.css";

export const metadata: Metadata = {
  title: "CryptoX | P2P Trading Preview",
  description: "CryptoX P2P trading platform preview",
  icons: { icon: "/icon.svg", shortcut: "/icon.svg", apple: "/icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
