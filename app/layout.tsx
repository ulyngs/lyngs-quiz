import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

import { Libre_Baskerville } from "next/font/google";
const libreBaskerville = Libre_Baskerville({
  weight: ['400', '700'],
  variable: "--font-libre",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://oxfordy.vercel.app"),
  title: "The Oxfordy Quiz - Academic Trivia Challenge",
  description: "A distinguished quiz game inspired by classic academic challenges. Featuring text and image questions in a refined, university-style format.",
  manifest: "/manifest.json",
  keywords: ["quiz", "trivia", "academic", "university challenge", "oxford", "classroom game", "knowledge"],
  authors: [{ name: "The Oxfordy Quiz" }],
  creator: "Oxfordy",
  openGraph: {
    type: "website",
    locale: "en_US",
    title: "The Oxfordy Quiz - Academic Trivia Challenge",
    description: "A distinguished quiz game inspired by classic academic challenges.",
    siteName: "The Oxfordy Quiz",
    images: [
      {
        url: "/icon-512.png",
        width: 512,
        height: 512,
        alt: "The Oxfordy Quiz",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "The Oxfordy Quiz - Academic Trivia Challenge",
    description: "A distinguished quiz game inspired by classic academic challenges.",
    images: ["/icon-512.png"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Quiz Board",
  },
};

export const viewport: Viewport = {
  themeColor: "#1e3a5f",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${libreBaskerville.variable} antialiased`}
      >
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', () => {
                  navigator.serviceWorker.register('/sw.js')
                    .then(reg => console.log('SW registered'))
                    .catch(err => console.log('SW registration failed:', err));
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
