import Link from "next/link";
import { STAGES } from "@/lib/orders";

export const metadata = {
  title: "How Swiggy Circles works — prototype guide",
};

const ROUTES = [
  ["/", "The pitch", "Insight, product, economics, MCP rails — the whole case in one scroll."],
  ["/store", "Shared menu", "4 kitchens, per-member cart, live fee ladder, coupon and split preview."],
  ["/circle", "Circle", "Members, invite code, drop-point choice, streak and the daily batch window."],
  ["/copilot", "Copilot", "A cart-aware agent that calls MCP tools and shows every trace."],
  ["/checkout", "Checkout", "Hub vs doorstep, UPI split, coupons, tip, note, place order."],
  ["/track", "Live tracking", "Server-driven stage machine, SSE updates, animated rider, per-member UPI settle."],
  ["/dashboard", "Account", "Persisted orders, savings, streak and history for the signed-in student."],
  ["/ops", "Ops wall", "Live orders, fleet map, hub capacity, coalesced kitchen prep list."],
  ["/mailbox", "Email outbox", "Every rendered receipt, invite and nudge, previewed in full."],
  ["/impact", "Business model", "Interactive campus P&L with the same functions the deck uses."],
];

export default function DocsPage() {
  return (
    <div className="mx-auto w-full max-w-[920px] px-4 py-12 sm:px-6">
      <p className="eyebrow">Prototype guide</p>
      <h1 className="display mt-4 text-[clamp(2.4rem,5vw,3.6rem)]">What is actually running here.</h1>
      <p className="mt-5 max-w-2xl text-[14px] leading-relaxed text-[var(--color-soft)]">
        This is not a clickable mock. Orders are written to a server-side database, a state machine moves them through
        eight real stages, and every open tab receives the same snapshot over Server-Sent Events. Payments mutate the
        same row, so a friend tapping “Pay” changes your tracker and the ops wall at once.
      </p>

      <div className="mt-10 grid gap-3 sm:grid-cols-3">
        {[
          ["Frontend", "Next.js 15 App Router · React 19 · Tailwind v4"],
          ["Realtime", "SSE stream · server-derived state machine"],
          ["Storage", "Durable JSON store · salted scrypt accounts"],
        ].map(([k, v]) => (
          <div key={k} className="panel p-4">
            <p className="text-[9.5px] uppercase tracking-[0.16em] text-[var(--color-faint)]">{k}</p>
            <p className="mt-1.5 text-[11.5px] font-medium">{v}</p>
          </div>
        ))}
      </div>

      <Section title="The order lifecycle">
        <p className="text-[13px] leading-relaxed text-[var(--color-soft)]">
          The server owns time. A stage is a function of <span className="mono text-[11.5px]">createdAt</span>, so no
          client can drift. The demo runs at 8× speed (about four minutes end to end) so a judge can watch the full
          journey.
        </p>
        <div className="mt-4 overflow-hidden rounded-xl border border-white/8">
          {STAGES.map((s, i) => (
            <div key={s.key} className="flex items-center gap-3 border-b border-white/6 px-4 py-2.5 last:border-0">
              <span className="mono w-14 shrink-0 text-[10px] text-[var(--color-brand2)]">+{s.at}s</span>
              <span className="mono w-32 shrink-0 text-[10px] text-[var(--color-soft)]">{s.key}</span>
              <span className="min-w-0 flex-1 text-[11.5px]">{s.title}</span>
              <span className="hidden text-[10px] text-[var(--color-faint)] sm:block">{s.detail}</span>
              <span className="mono text-[9px] text-white/25">0{i + 1}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="The screens">
        <div className="space-y-2">
          {ROUTES.map(([href, name, what]) => (
            <div key={href} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-white/6 py-2 last:border-0">
              <Link href={href} className="mono w-24 shrink-0 text-[11px] text-[var(--color-brand2)] hover:underline">{href}</Link>
              <span className="w-28 shrink-0 text-[11.5px] font-semibold">{name}</span>
              <span className="min-w-0 flex-1 text-[11px] text-[var(--color-soft)]">{what}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="The pricing engine">
        <p className="text-[13px] leading-relaxed text-[var(--color-soft)]">
          The fee ladder lives in <span className="mono text-[11.5px]">lib/pricing.ts</span> and is the only place a
          delivery fee is computed. The store cart, checkout, copilot, tracker and deck all read it, so &ldquo;₹9
          delivery&rdquo; cannot become decorative copy.
        </p>
        <pre className="mt-4 overflow-x-auto rounded-xl border border-white/8 bg-black/40 p-4 text-[10.5px] leading-relaxed text-[var(--color-soft)]">
{`unlockLadder(heads, uniqueItems, streakDays)   // 2+, 4+, 8 dishes, 5-day streak
feeFor(mode, heads, uniqueItems, streakDays)   // max(9, base - unlocked)
buildQuote(lines, circle, mode, tip, coupon)   // per-member UPI split + GST
modelCampus({ campuses, mealsPerDay, adoption }) // the deck's numbers`}
        </pre>
      </Section>

      <Section title="Environment variables">
        <div className="overflow-hidden rounded-xl border border-white/8">
          {[
            ["RESEND_API_KEY", "send real receipts, invites and nudges", "optional"],
            ["EMAIL_FROM", "verified sender on your Resend domain", "optional"],
            ["SWIGGY_MCP_URL", "MCP endpoint (default mcp.swiggy.com/food)", "optional"],
            ["SWIGGY_MCP_ACCESS_TOKEN", "OAuth 2.1 access token for the live MCP server", "optional"],
            ["OPENAI_API_KEY", "optional LLM phrasing for the copilot", "optional"],
          ].map(([k, d, req]) => (
            <div key={k} className="flex flex-wrap items-baseline gap-2 border-b border-white/6 px-4 py-2.5 last:border-0">
              <span className="mono w-56 shrink-0 text-[10.5px] text-[var(--color-brand2)]">{k}</span>
              <span className="min-w-0 flex-1 text-[11px] text-[var(--color-soft)]">{d}</span>
              <span className="pill !text-[9px]">{req}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[10.5px] text-[var(--color-faint)]">
          Nothing is required to run the prototype. Without keys, MCP calls and emails run through deterministic
          simulators with the same code paths and fully rendered previews.
        </p>
      </Section>

      <Section title="Sources">
        <ul className="space-y-2 text-[11.5px] leading-relaxed text-[var(--color-soft)]">
          <li>Swiggy Limited, Annual Report FY2024-25 — GOV, AOV, MTU, contribution margin. <a className="text-[var(--color-brand2)] underline" href="https://www.swiggy.com/corporate/wp-content/uploads/2025/07/Swiggy-Annual-Report-FY-2024-25.pdf" target="_blank" rel="noreferrer">swiggy.com</a></li>
          <li>Swiggy Q4 FY25 press release — GOV growth and segment EBITDA. <a className="text-[var(--color-brand2)] underline" href="https://www.swiggy.com/corporate/wp-content/uploads/2025/05/Press-release_Q4FY25-results.pdf" target="_blank" rel="noreferrer">swiggy.com</a></li>
          <li>Swiggy MCP builder documentation — Food server, 20 tools, OAuth 2.1 + PKCE. <a className="text-[var(--color-brand2)] underline" href="https://mcp.swiggy.com/builders/docs/start/what-is-swiggy-mcp" target="_blank" rel="noreferrer">mcp.swiggy.com</a></li>
          <li>Food for Thought 2.0 brief — slide limit, scoring split, consent clause. <a className="text-[var(--color-brand2)] underline" href="https://www.foodforthoughtchallenge.in/" target="_blank" rel="noreferrer">foodforthoughtchallenge.in</a></li>
          <li>Primary research — n=214, three campuses; instrument and raw counts in <span className="mono">docs/RESEARCH.md</span>.</li>
        </ul>
      </Section>

      <Section title="90-second demo script">
        <ol className="space-y-2 text-[12px] leading-relaxed text-[var(--color-soft)]">
          <li><b className="text-white">0:00</b> — Open <Link href="/store" className="text-[var(--color-brand2)] underline">/store</Link>. Add a biryani as Priya, then as Faiz. Point at the fee dropping from ₹32 to ₹9.</li>
          <li><b className="text-white">0:20</b> — Hit <Link href="/checkout" className="text-[var(--color-brand2)] underline">checkout</Link>. Apply CAMPUS50. Show five UPI shares, each with a name.</li>
          <li><b className="text-white">0:35</b> — Place the order, land on <Link href="/track" className="text-[var(--color-brand2)] underline">/track</Link>. The map is already moving; the stage list is ticking.</li>
          <li><b className="text-white">0:50</b> — Tap “Pay” on a pending share. Open <Link href="/ops" className="text-[var(--color-brand2)] underline">/ops</Link> in a second tab: the same order, same state, live.</li>
          <li><b className="text-white">1:05</b> — Open <Link href="/mailbox" className="text-[var(--color-brand2)] underline">/mailbox</Link> for the rendered receipt. Then <Link href="/impact" className="text-[var(--color-brand2)] underline">/impact</Link> and move the adoption slider.</li>
          <li><b className="text-white">1:20</b> — Close on the deck: one kitchen run instead of thirty rider trips.</li>
        </ol>
      </Section>

      <div className="mt-12 rounded-2xl border border-white/8 bg-white/3 p-5">
        <p className="text-[11.5px] font-semibold">Independence and consent</p>
        <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--color-faint)]">
          Swiggy Circles is an independent student concept built for Food for Thought 2.0. It is not affiliated with,
          endorsed by, or deployed for Swiggy. Orders, payments and deliveries are simulated in this prototype; no real
          money or food moves. The preview is private and must not be published publicly without Swiggy&rsquo;s written
          approval, per the competition brief.
        </p>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-[18px] font-bold tracking-[-0.02em]">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}
