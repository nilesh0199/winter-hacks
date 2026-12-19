import type { Metadata } from "next";
import Script from "next/script";
import { DM_Sans, JetBrains_Mono, Newsreader } from "next/font/google";
import { PeekingHolidayVisitor } from "@/components/ui/HolidayDecorations";
import { WinterSnowfall } from "@/components/ui/WinterSnowfall";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Secret Santa, Sorted",
  description:
    "Run remote-first Secret Santa exchanges with pre-draw constraint checks, organizer-blind draws, and minimal-change dropout repair.",
  openGraph: {
    images: ["/logo.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${dmSans.variable} ${newsreader.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-surface font-sans text-ink antialiased selection:bg-accent/15 selection:text-accent">
        <Script id="sss-theme-init" strategy="beforeInteractive">
          {`(function(){try{var t=localStorage.getItem('sss-theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();`}
        </Script>
        <WinterSnowfall enabled />
        <div className="relative z-20">{children}</div>
        <PeekingHolidayVisitor />
      </body>
    </html>
  );
}
