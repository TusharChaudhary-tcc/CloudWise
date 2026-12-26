import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import AppHeader, { AppHeaderFallback } from "@/components/AppHeader";
import ClientStartup from "@/components/ClientStartup";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CloudWise | Cloud Intelligence",
  description: "Understand cloud models, compare workload costs, and learn cloud computing with CloudWise.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <Script id="cloudwise-theme-init" strategy="beforeInteractive">
          {`try{var t=localStorage.getItem("cloudwise-theme");document.documentElement.dataset.theme=t==="light"||t==="dark"?t:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")}catch(e){document.documentElement.dataset.theme=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}try{if(sessionStorage.getItem("cloudwise-intro-seen")==="seen")document.documentElement.dataset.introSeen="true"}catch(e){}`}
        </Script>
      </head>
      <body>
        <ClientStartup>
          <Suspense fallback={<AppHeaderFallback />}>
            <AppHeader />
          </Suspense>
          {children}
        </ClientStartup>
      </body>
    </html>
  );
}
