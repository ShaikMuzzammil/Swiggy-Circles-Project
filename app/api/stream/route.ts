import { getSessionUser } from "@/lib/auth";
import { dbReady, readDB, writeDB } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { publicOrder, opsSnapshot, sweepPayments } from "@/lib/orders";
import { ensureSeedOrders } from "@/lib/seed";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Server-Sent Events: one connection, a snapshot every second. The state
// machine lives on the server (derived from each order's dispatch time), so
// every tab — student, friend, ops console — renders the same stage at the same
// time. The stream is also where time-based side effects run: unpaid shares
// expire, and the "food is ready" email fires exactly once.
export async function GET(req: Request) {
  await dbReady();
  ensureSeedOrders();
  const url = new URL(req.url);
  const scope = url.searchParams.get("scope") ?? "all";
  const user = await getSessionUser();
  const encoder = new TextEncoder();

  let timer: ReturnType<typeof setInterval> | null = null;
  let closed = false;
  let ticking = false;

  const stream = new ReadableStream({
    start(controller) {
      const send = async () => {
        if (closed || ticking) return;
        ticking = true;
        try {
          // Time-based side effects, at most one sweep per tick.
          const snapshot = readDB();
          let expiredSomething = false;
          for (const o of snapshot.orders) expiredSomething = sweepPayments(o) || expiredSomething;
          if (expiredSomething) writeDB((d) => { for (const o of d.orders) sweepPayments(o); });

          const toMail: { id: string; email: string; code: string; dropPoint: string }[] = [];
          for (const o of snapshot.orders) {
            const elapsed = (Date.now() - new Date(o.dispatchISO || o.createdAt).getTime()) / 1000;
            if (elapsed >= 245 && !o.pickupMailSent) {
              toMail.push({ id: o.id, email: o.email, code: o.code, dropPoint: o.dropPointName });
            }
          }
          for (const m of toMail.slice(0, 3)) {
            const sent = await sendEmail("pickup", m.email, {
              code: m.code,
              dropPoint: m.dropPoint,
              temp: 66,
              walkMins: 3,
            });
            if (sent.ok || sent.simulated) {
              writeDB((d) => {
                const o = d.orders.find((x) => x.id === m.id);
                if (o) o.pickupMailSent = true;
              });
            }
          }

          const db = readDB();
          const orders = db.orders
            .slice()
            .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
            .filter((o) => (scope === "mine" && user ? o.userId === user.id : true))
            .slice(0, 40)
            .map((o) => publicOrder(o));
          const payload = {
            orders,
            ops: opsSnapshot(orders),
            user,
            expiredSomething,
            at: new Date().toISOString(),
          };
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        } catch {
          cleanup();
        } finally {
          ticking = false;
        }
      };
      const cleanup = () => {
        if (timer) clearInterval(timer);
        timer = null;
        closed = true;
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      };
      void send();
      timer = setInterval(() => void send(), 1200);
      req.signal.addEventListener("abort", cleanup);
    },
    cancel() {
      closed = true;
      if (timer) clearInterval(timer);
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
