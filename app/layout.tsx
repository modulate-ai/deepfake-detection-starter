import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const body = Inter({ variable: "--font-body-face", subsets: ["latin"], display: "swap" });

const title = "Velma Deepfake Detection Starter";
const description = "Upload or record a voice clip and see what Modulate's Velma Deepfake Detection makes of it.";
const images = [{ url: "/og.png", width: 1600, height: 640, alt: title }];

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title,
  description,
  openGraph: { title, description, type: "website", images },
  twitter: { card: "summary_large_image", title, description, images },
};

const themeScript = `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${body.variable} h-full antialiased`}>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
