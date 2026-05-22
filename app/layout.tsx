import type { Metadata } from "next";
import { Geist } from 'next/font/google'
import "./globals.css";

export const metadata: Metadata = {
  title: "Studio Brain Base",
  description: "Object-Based Personal Knowledge Architecture",
};


const geist = Geist({
  subsets: ['latin'],
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={geist.className}>
      <body className="antialiased min-h-screen h-screen bg-neutral-950 text-neutral-100 flex overflow-hidden">
        {children}
      </body>
    </html>
  );
}