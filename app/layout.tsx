import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { OxyainProvider } from "@/components/providers/OxyainProvider";
import { SpotlightSheet } from "@/components/navigation/SpotlightSheet";
import { OxyainSplashLoader } from "@/components/brand/OxyainSplashLoader";

const plusJakartaSans = localFont({
  src: [
    {
      path: "./fonts/plus-jakarta-sans-latin.woff2",
      weight: "200 800",
      style: "normal",
    },
    {
      path: "./fonts/plus-jakarta-sans-latin-italic.woff2",
      weight: "200 800",
      style: "italic",
    },
  ],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "OXYAIN — Educational Gaming Platform",
    template: "%s | OXYAIN",
  },
  description:
    "Oxyain combines education and gaming into an engaging, competitive brain-training experience across core subjects.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${plusJakartaSans.variable} h-full`}
    >
      <body className="min-h-full flex flex-col font-sans antialiased selection:bg-[#0A84FF]/30 selection:text-white">
        <OxyainProvider>
          <OxyainSplashLoader />
          {children}
          <SpotlightSheet />
        </OxyainProvider>
      </body>
    </html>
  );
}
