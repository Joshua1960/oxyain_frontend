import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "@fontsource/anton/400.css";
import "./globals.css";
import { OxyainProvider } from "@/components/providers/OxyainProvider";
import { PwaManager } from "@/components/pwa/PwaManager";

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
  applicationName: "OXYAIN",
  appleWebApp: {
    capable: true,
    title: "OXYAIN",
    statusBarStyle: "black-translucent",
  },
  formatDetection: {
    telephone: false,
    date: false,
    email: false,
    address: false,
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e8e6e1" },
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
      <body className="min-h-full flex flex-col font-sans antialiased selection:bg-[#FFA365]/30 selection:text-white">
        <OxyainProvider>
          {children}
          <PwaManager />
        </OxyainProvider>
      </body>
    </html>
  );
}
