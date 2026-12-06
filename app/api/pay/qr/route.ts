import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { dbReady, readDB } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * The universal campus QR. Every checkout scans the same operator account
 * (settings.upiId); the amount and the order note ride in the payload, so any
 * UPI app — GPay, PhonePe, Paytm, a bank app — can pay it. Money never moves
 * between students, and no card details touch this app.
 */
export async function GET(req: Request) {
  await dbReady();
  const url = new URL(req.url);
  const raw = Number(url.searchParams.get("amount") ?? 0);
  const amount = Math.max(1, Math.round(Number.isFinite(raw) ? raw : 0));
  const note = (url.searchParams.get("note") ?? "Campus run").replace(/[^\w \-.#]/g, "").slice(0, 40);

  const settings = readDB().settings;
  const upiId = (settings.upiId || "campuscircle@upi").trim();
  const name = (settings.upiName || "Swiggy CampusCircle").trim();

  // Standard NPCI deep link. Works in every UPI app and in a QR scanner.
  const link = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(name)}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`;

  try {
    const dataUrl = await QRCode.toDataURL(link, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: 440,
      color: { dark: "#0b0c11ff", light: "#ffffffff" },
    });
    return NextResponse.json({ ok: true, upiId, name, amount, link, dataUrl });
  } catch {
    return NextResponse.json({ ok: false, upiId, name, amount, link, dataUrl: null, error: "Could not render the QR." }, { status: 500 });
  }
}
