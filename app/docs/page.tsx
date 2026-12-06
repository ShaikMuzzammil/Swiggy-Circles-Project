import Link from "next/link";
import { LIMITS } from "@/lib/limits";
import { CUTOFF_GAP_MIN, DEFAULT_LATE_FEE } from "@/lib/slots";

export const metadata = { title: "How Swiggy CampusCircle works" };

const FLOW = [
  {
    t: "1 · Pick a campus run",
    d: "A run is a time window: the kitchen seals it at the cut-off, the rider leaves at dispatch and the batch reaches the counter at arrival. The fastest run joins the batch already forming.",
  },
  {
    t: "2 · Fill your own cart",
    d: `Caps are per order: ${LIMITS.linesPerOrder} dishes, ${LIMITS.perItemQty} units of one dish. There is no member list and no shared bill — the cart belongs to your account.`,
  },
  {
    t: "3 · Pay once",
    d: "One UPI or card authorisation at checkout. The batch discount is already in the total; nothing is owed to another student afterwards.",
  },
  {
    t: "4 · Track and hand over",
    d: "Your tracker shows the claimed rider moving on the map, a chat thread and a 4-digit OTP. The rider types that OTP at the drop point; only then is the order marked delivered.",
  },
];

const APPS = [
  {
    t: "Customer app",
    href: "/store",
    d: "Menu, timed runs, checkout, receipts, live tracking, OTP and order history.",
    who: "students",
  },
  {
    t: "Partner app",
    href: "/delivery",
    d: "Partners sign in separately, claim a whole run (it disappears for everyone else), share GPS, update stages, chat and verify OTPs.",
    who: "riders",
  },
  {
    t: "God-mode admin",
    href: "/admin",
    d: "Password-gated control room: every order, partner, message, receipt, pricing rule, pause switch and CSV export.",
    who: "ops",
  },
];

export default function DocsPage() {
  return (
    <div className="mx-auto w-full max-w-[1000px] px-4 pb-24 pt-8 sm:px-6">
      <p className="eyebrow">Help & product guide</p>
      <h1 className="mt-2 text-[34px] font-bold tracking-[-0.045em]">A personal order inside a shared run.</h1>
      <p className="mt-3 max-w-2xl text-[13.5px] leading-relaxed text-[var(--color-soft)]">
        Swiggy CampusCircle groups campus orders into time-limited kitchen runs so one rider carries the whole batch. You pay
        for your own food once; the batch only lowers the delivery fee.
      </p>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {FLOW.map((s) => (
          <div key={s.t} className="panel p-4">
            <p className="text-[12.5px] font-semibold">{s.t}</p>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--color-soft)]">{s.d}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-10 text-[22px] font-bold tracking-[-0.03em]">Time limits and late fees</h2>
      <div className="panel mt-3 p-5 text-[12px] leading-relaxed text-[var(--color-soft)]">
        <p>
          Every scheduled run closes its cart <b className="text-white">{CUTOFF_GAP_MIN} minutes before dispatch</b>. Between the
          cut-off and dispatch the kitchen is already sealed, so joining then carries a{" "}
          <b className="text-[var(--color-brand2)]">₹{DEFAULT_LATE_FEE} late-window fee</b> (configurable in the admin console).
          Once the rider leaves, the run is closed and checkout asks you to pick the next one.
        </p>
        <p className="mt-2">
          The fee is shown before payment, recomputed on the server when the order is created, and printed on the receipt.
          There is no hidden charge and no re-pricing after you pay.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {[
            { k: "Cut-off", v: "Cart locks, late fee starts" },
            { k: "Dispatch", v: "Rider leaves, run closes" },
            { k: "Arrival", v: "Bags reach the counter" },
          ].map((x) => (
            <div key={x.k} className="rounded-xl border border-white/8 bg-white/3 p-3">
              <p className="text-[9.5px] uppercase tracking-[0.12em] text-[var(--color-faint)]">{x.k}</p>
              <p className="mt-1 text-[11px] text-white">{x.v}</p>
            </div>
          ))}
        </div>
      </div>

      <h2 className="mt-10 text-[22px] font-bold tracking-[-0.03em]">Three apps, one platform</h2>
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        {APPS.map((a) => (
          <Link key={a.t} href={a.href} className="panel group p-4 transition hover:border-white/25">
            <div className="flex items-center justify-between">
              <p className="text-[12.5px] font-semibold">{a.t}</p>
              <span className="pill !py-0.5 !text-[9px]">{a.who}</span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--color-soft)]">{a.d}</p>
            <span className="mt-3 inline-block text-[11px] text-[var(--color-brand2)]">Open →</span>
          </Link>
        ))}
      </div>

      <h2 className="mt-10 text-[22px] font-bold tracking-[-0.03em]">Demo accounts</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="panel p-4">
          <p className="text-[12px] font-semibold">Student</p>
          <p className="mono mt-1 text-[11px] text-[var(--color-soft)]">arjun@campus.edu / circles123</p>
          <p className="mt-1 text-[10.5px] text-[var(--color-faint)]">Or use the demo button on the sign-in page.</p>
        </div>
        <div className="panel p-4">
          <p className="text-[12px] font-semibold">Delivery partner</p>
          <p className="mono mt-1 text-[11px] text-[var(--color-soft)]">9000041122 / your DELIVERY_PIN</p>
          <p className="mt-1 text-[10.5px] text-[var(--color-faint)]">
            Divya: 9000041123 · Suresh: 9000041124. The PIN is the <span className="mono">DELIVERY_PIN</span> you set.
          </p>
        </div>
        <div className="panel p-4">
          <p className="text-[12px] font-semibold">Admin console</p>
          <p className="mono mt-1 text-[11px] text-[var(--color-soft)]">/admin · ADMIN_PASSWORD</p>
          <p className="mt-1 text-[10.5px] text-[var(--color-faint)]">
            There is no default password in the source. Unset means the console stays locked.
          </p>
        </div>
        <div className="panel p-4">
          <p className="text-[12px] font-semibold">Limits</p>
          <ul className="mt-1 space-y-1 text-[10.5px] text-[var(--color-soft)]">
            <li>• {LIMITS.linesPerOrder} dishes per order · {LIMITS.batchDishes} per batch</li>
            <li>• {LIMITS.perItemQty} units of one dish · {LIMITS.inFlightOrders} open runs per account</li>
            <li>• {LIMITS.orderCooldownSec}s between orders · {LIMITS.authAttempts} sign-in attempts / 5 min</li>
          </ul>
        </div>
      </div>

      <h2 className="mt-10 text-[22px] font-bold tracking-[-0.03em]">The live stack</h2>
      <div className="panel mt-3 p-5 text-[12px] leading-relaxed text-[var(--color-soft)]">
        <ul className="space-y-2">
          <li>• Orders, users, sessions, messages, reset tokens and audit events live in <b className="text-white">Neon Postgres tables</b>, committed before every response — so an account made on your phone signs in on your laptop.</li>
          <li>• Receipts, OTPs and rider updates are real <b className="text-white">Gmail SMTP</b> sends, with a copy to the operator inbox.</li>
          <li>• The copilot, rider assistant and admin analyst run on <b className="text-white">Google Gemini</b> with verified numbers only.</li>
          <li>• Everything is live: the OTP a rider types appears in the customer tracker within a second.</li>
        </ul>
        <Link href="/setup" className="mt-3 inline-flex text-[11px] font-semibold text-[var(--color-brand2)]">
          Check the required keys on /setup →
        </Link>
      </div>

      <h2 className="mt-10 text-[22px] font-bold tracking-[-0.03em]">Privacy</h2>
      <div className="panel mt-3 p-5 text-[12px] leading-relaxed text-[var(--color-soft)]">
        <ul className="space-y-2">
          <li>• The campus feed is aggregate only: run counts, servings, partners on a run. No names, ids, emails or money.</li>
          <li>• A tracker opens only for the account that placed the order, its private bearer token, its claimed rider, or an admin session.</li>
          <li>• A partner sees only orders on the run they claimed — never the open pool after they take it, and never another partner&apos;s run.</li>
          <li>• Emails, payment references and access tokens are never sent to another student or to a rider.</li>
          <li>• There is no shared bill, no member directory and no floor list anywhere in the product.</li>
        </ul>
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        <Link href="/store" className="btn btn-primary">Order food</Link>
        <Link href="/track" className="btn btn-ghost">Track an order</Link>
        <Link href="/delivery" className="btn btn-ghost">Partner app</Link>
        <Link href="/admin" className="btn btn-quiet">Admin console</Link>
      </div>
    </div>
  );
}
