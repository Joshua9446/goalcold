import type { Metadata } from "next";
import { ToastProvider } from "@/contexts/ToastContext";
import { ToastContainer } from "@/components/shell/ToastContainer";
import "./globals.css";

export const metadata: Metadata = {
  title: "GoalCall",
  description: "Where can I go play football right now?",
  icons: {
    icon: [
      { url: "/Logo.svg", sizes: "32x32", type: "image/svg+xml" },
      { url: "/Logo.svg", sizes: "64x64", type: "image/svg+xml" },
      { url: "/Logo.svg", sizes: "180x180", type: "image/svg+xml" },
    ],
    apple: "/Logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="dark h-full antialiased">
      <head>
        {/* Warm up the CartoDB CDN connections before the map mounts.
            Saves ~100-300ms on the first tile request of every subdomain
            (DNS + TLS handshake done in parallel with React hydration). */}
        <link rel="preconnect" href="https://a.basemaps.cartocdn.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://b.basemaps.cartocdn.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://c.basemaps.cartocdn.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://d.basemaps.cartocdn.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://basemaps.cartocdn.com" />
      </head>
      <body className="min-h-full flex flex-col selection:bg-primary selection:text-on-primary-container">
        <ToastProvider>
          {children}
          <ToastContainer />
        </ToastProvider>
      </body>
    </html>
  );
}
