import { NextResponse, type NextRequest } from "next/server";
import QRCode from "qrcode";

/** QR PNG for circle invites (and demo UPI QRs in checkout). */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const png = await QRCode.toBuffer(`https://swiggy.com/circles/join/${encodeURIComponent(code)}`, {
    width: 320,
    margin: 1,
    color: { dark: "#1c1c1c", light: "#ffffff" },
  });
  return new NextResponse(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
