import type { Metadata } from "next";
import localFont from "next/font/local";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
});

const anakBijak = localFont({
  src: "./fonts/Anak Bijak.otf",
  variable: "--font-anak-bijak",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Fizzy Behavior",
  description: "A cutesy pop tracker for your Pop Squad 🥤",
  icons: {
    icon: "/brand/fizzybehaviorsicon.svg",
    shortcut: "/brand/fizzybehaviorsicon.svg",
    apple: "/brand/fizzybehaviorsicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${nunito.variable} ${anakBijak.variable} h-full`}>
      <body className="min-h-full antialiased">
        {children}
      </body>
    </html>
  );
}
