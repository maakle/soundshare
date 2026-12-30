import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { InlineScript } from "@/components/inline-script";
import { PlayerProvider } from "@/components/player/player-provider";
import "./globals.css";

const schibsted = Schibsted_Grotesk({
  variable: "--font-schibsted",
  subsets: ["latin", "latin-ext"],
});

const RESTORE_SIDEBAR = `try{if(localStorage.getItem("sidebar")==="collapsed")document.documentElement.setAttribute("data-sidebar-collapsed","")}catch{}`;

export const metadata: Metadata = {
  title: { default: "Soundshare", template: "%s · Soundshare" },
  description:
    "Upload a track, share one link, and get comments pinned to the exact second.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`dark ${schibsted.variable}`}
      suppressHydrationWarning
    >
      <body className="flex min-h-dvh flex-col">
        <InlineScript html={RESTORE_SIDEBAR} />
        <PlayerProvider>{children}</PlayerProvider>
      </body>
    </html>
  );
}
