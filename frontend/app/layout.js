import { Inter } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";
import Header from "@/components/Header";
import MobileNav from "@/components/MobileNav";
import ClickSoundProvider from "@/components/ClickSoundProvider";
import { neobrutalism } from "@clerk/themes";
import Image from "next/image";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata = {
  title: "DISH-SERVD - AI Recipes Platform",
  description: "AI-powered recipe platform to discover, save and cook amazing dishes.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Servd",
  },
};

export const viewport = {
  themeColor: "#047857",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <ClerkProvider
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      appearance={{
        baseTheme: neobrutalism,
      }}
    >
      <html lang="en" suppressHydrationWarning>
        <head>
          <link rel="icon" href="/favicon.png?v=2" sizes="any" />
          <link rel="apple-touch-icon" href="/favicon.png?v=2" />
        </head>
        <body className={`${inter.className} bg-[#F3F7F4] text-[#0B1915] pb-20 md:pb-0`}>
          <ClickSoundProvider />
          <Header />
          <main className="min-h-screen">{children}</main>
          <MobileNav />
          <Toaster richColors position="top-center" />

          {/* Footer */}
          <footer className="py-10 px-4 border-t border-emerald-950/10 bg-white/60">
            <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="flex items-center gap-3">
                <Image
                  src="/orange-logo.png"
                  alt="Servd Logo"
                  width={48}
                  height={48}
                  className="w-12"
                />
                <span className="text-sm font-semibold tracking-tight text-emerald-950">
                  Servd Kitchen
                </span>
              </div>
              <p className="text-stone-500 text-sm">
                Made with by @vishal 😁
              </p>
            </div>
          </footer>
        </body>
      </html>
    </ClerkProvider>
  );
}
