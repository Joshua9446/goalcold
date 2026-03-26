import type { Metadata } from "next";
import { Inter, Lexend, Space_Grotesk } from "next/font/google";
import "./globals.css";

const fontHeadline = Space_Grotesk({
  variable: "--font-headline",
  subsets: ["latin"],
  display: "swap",
});

const fontBody = Inter({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

const fontLabel = Lexend({
  variable: "--font-label",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "GoalCold",
  description: "Where can I go play football right now?",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${fontHeadline.variable} ${fontBody.variable} ${fontLabel.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col selection:bg-primary selection:text-on-primary-container">
        {children}
      </body>
    </html>
  );
}
