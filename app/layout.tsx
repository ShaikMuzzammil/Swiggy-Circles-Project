import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ToastProvider } from "@/lib/client";

export const metadata: Metadata = {
  title: {
    default: "Swiggy Circles — order together, pay less, stay hot",
    template: "%s · Swiggy Circles",
  },
  description:
    "Campus group ordering with batched Transit-Hub delivery: one shared cart, a fee that falls as the circle grows, live van tracking on a real map, OTP hub pickup, real email updates and a full operations console.",
  applicationName: "Swiggy Circles",
};

export const viewport: Viewport = {
  themeColor: "#0c0c0e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
