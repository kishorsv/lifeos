import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "LIFEOS AI | Future Simulator",
  description: "Don't just plan your future. Simulate it. LIFEOS AI builds your personal career twin.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} min-h-screen bg-background text-foreground overflow-x-hidden`}>
        {children}
      </body>
    </html>
  );
}
