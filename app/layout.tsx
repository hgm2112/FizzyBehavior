import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Nunito } from "next/font/google";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/sw-register";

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
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Fizzy Behavior",
  },
  icons: {
    icon: "/brand/fizzybehaviorsicon.svg",
    shortcut: "/brand/fizzybehaviorsicon.svg",
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#f4a7c1",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${nunito.variable} ${anakBijak.variable} h-full`}>
      <body className="min-h-full antialiased">
        <ServiceWorkerRegister />
        {children}
      </body>
    </html>
  );
}
