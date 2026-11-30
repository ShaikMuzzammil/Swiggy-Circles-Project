import { getSessionUser } from "@/lib/auth";
import { readDB } from "@/lib/db";
import { publicOrder, opsSnapshot } from "@/lib/orders";
import { ensureSeedOrders } from "@/lib/seed";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Server-Sent Events: one connection, a snapshot every second. The state
// machine lives on the server (derived from each order's createdAt), so every
// tab — student, friend, ops console — renders the same stage at the same time.
export async function GET(req: Request) {
  ensureSeedOrders();
  const url = new URL(req.url);
  const scope = url.searchParams.get("scope") ?? "all";
  const user = await getSessionUser();
  const encoder = new TextEncoder();

  let timer: ReturnType<typeof setInterval> | null = null;
  let closed = false;

  const stream = new ReadableStream({
    start(controller) {
      const send = () => {
        if (closed) return;
        try {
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
            at: new Date().toISOString(),
          };
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        } catch {
          cleanup();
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
      send();
      timer = setInterval(send, 1200);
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
