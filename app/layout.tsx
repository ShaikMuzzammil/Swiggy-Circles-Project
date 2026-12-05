import type { Metadata, Viewport } from "next";
import "./globals.css";
import { CircleProvider } from "@/lib/store";
import { Shell } from "@/components/Shell";

export const metadata: Metadata = {
  title: "Swiggy Circles — one kitchen run instead of thirty rider trips",
  description:
    "A personal cart inside a time-limited campus run. One direct payment, live tracking and OTP handover. Built for Swiggy Food for Thought 2.0.",
  applicationName: "Swiggy Circles",
  openGraph: {
    title: "Swiggy Circles",
    description:
      "One kitchen run instead of thirty rider trips. A student concept for Swiggy Food for Thought 2.0.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#07070a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased selection:bg-[#ff6a00]/30">
        <CircleProvider>
          <Shell>{children}</Shell>
        </CircleProvider>
      </body>
    </html>
  );
}
