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

import { Oswald } from "next/font/google";
const oswald = Oswald({
  variable: "--font-oswald",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Quiz Board - Jeopardy-Style Trivia Game",
  description: "Create and play interactive jeopardy-style quiz games with text and image questions. Perfect for game nights, classrooms, and team events. Features customizable categories, scoring, and Final Jeopardy rounds.",
  manifest: "/manifest.json",
  keywords: ["quiz", "trivia", "game", "jeopardy-style", "quiz board", "team game", "classroom game", "party game", "image questions"],
  authors: [{ name: "Quiz Board" }],
  creator: "Quiz Board",
  openGraph: {
    type: "website",
    locale: "en_US",
    title: "Quiz Board - Jeopardy-Style Trivia Game",
    description: "Create and play interactive jeopardy-style quiz games with text and image questions. Perfect for game nights, classrooms, and team events.",
    siteName: "Quiz Board",
    images: [
      {
        url: "/icon-512.png",
        width: 512,
        height: 512,
        alt: "Quiz Board - Jeopardy-Style Trivia Game",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "Quiz Board - Jeopardy-Style Trivia Game",
    description: "Create and play interactive jeopardy-style quiz games with text and image questions. Perfect for game nights and team events.",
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
        className={`${geistSans.variable} ${geistMono.variable} ${oswald.variable} antialiased`}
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
