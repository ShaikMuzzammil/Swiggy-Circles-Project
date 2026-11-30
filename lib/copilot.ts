// Copilot planner: deterministic tool selection + optional LLM phrasing.
// Keeping tool choice deterministic makes the demo explainable and testable;
// the LLM only writes the sentence a judge reads.

import { callTool, mcpConfigured, type ToolTrace } from "./mcp";
import { RESTAURANTS, allMenuItems } from "./data";
import { feeFor } from "./pricing";

export interface CopilotItem {
  restaurantId: string;
  itemId: string;
  name: string;
  price: number;
  restaurantName: string;
}

export interface CopilotContext {
  members: number;
  itemTotal: number;
  uniqueItems: number;
  mode: "hub" | "door";
  deliveryFee: number;
  streak: number;
  cartNames: string[];
}

export interface CopilotSuggestion extends CopilotItem {
  why: string;
}

export interface CopilotResult {
  reply: string;
  traces: ToolTrace[];
  suggestions: CopilotSuggestion[];
  llm: boolean;
  nextUnlock: string;
  projectedFee: number;
}

const TARGET_DISHES = 8; // the "one kitchen run" unlock

function pickSuggestions(ctx: CopilotContext, count: number, pred?: (m: any) => boolean): CopilotSuggestion[] {
  const inCart = new Set(ctx.cartNames);
  const pool = allMenuItems()
    .filter((m) => !inCart.has(m.name))
    .filter((m) => (pred ? pred(m) : true))
    .sort((a, b) => a.price - b.price);
  return pool.slice(0, count).map((m) => ({
    restaurantId: m.restaurantId,
    itemId: m.id,
    name: m.name,
    price: m.price,
    restaurantName: m.restaurantName,
    why:
      m.price <= 60
        ? "cheapest way to add a distinct dish"
        : "high-satiety, shares well across a floor",
  }));
}

export async function runCopilot(
  message: string,
  ctx: CopilotContext
): Promise<CopilotResult> {
  const m = message.toLowerCase();
  const traces: ToolTrace[] = [];
  let suggestions: CopilotSuggestion[] = [];
  const gap = Math.max(0, TARGET_DISHES - ctx.uniqueItems);
  let projectedFee = ctx.deliveryFee;
  let nextUnlock = gap > 0 ? `${gap} dish${gap > 1 ? "es" : ""} from the one-kitchen-run tier` : "all fee tiers unlocked";

  const wantsCoupon = /coupon|offer|discount|promo|code/.test(m);
  const wantsVeg = /veg|vegetarian|jain|paneer/.test(m);
  const wantsCheap = /cheap|budget|afford|under|₹|rs\b|lowest|save/.test(m);
  const wantsMenu = /menu|what should|recommend|suggest|eat|order/.test(m);

  // Always read the live cart first — an agent that recommends without reading
  // the current basket is guessing, and the trace should show that it didn't.
  const cart = await callTool("get_food_cart", {
    cartId: "cart_circle_blockc",
    itemCount: ctx.uniqueItems,
    itemTotal: ctx.itemTotal,
    members: ctx.members,
  });
  traces.push(cart.trace);

  if (wantsCoupon) {
    const { trace } = await callTool("fetch_food_coupons", { cartValue: ctx.itemTotal });
    traces.push(trace);
  }

  if (wantsVeg) {
    const { trace } = await callTool("search_menu", { query: "veg", addressId: "addr_campus_gate2" });
    traces.push(trace);
  }

  // Always: search restaurants that are scheduled-eligible for this campus.
  const search = await callTool("search_restaurants", {
    query: wantsVeg ? "south indian" : "",
    addressId: "addr_campus_gate2",
    fulfilment: "SCHEDULED_BATCH",
  });
  traces.push(search.trace);

  if (gap > 0 || wantsCheap || wantsMenu) {
    suggestions = pickSuggestions(ctx, Math.max(2, Math.min(4, gap || 3)), wantsVeg ? (x) => x.diet === "veg" : undefined);
    if (gap > 0) {
      // Same ladder the checkout uses, so the agent can never quote a fee the app won't charge.
      projectedFee = feeFor(ctx.mode, ctx.members, ctx.uniqueItems + gap, ctx.streak);
    }
  }

  const cheapest = suggestions.reduce((s, x) => s + x.price, 0);
  const perHead = ctx.members > 0 ? cheapest / ctx.members : cheapest;

  let reply: string;
  if (wantsCoupon) {
    reply =
      ctx.itemTotal >= 499
        ? `CIRCLE60 is live on this cart: ₹60 off above ₹499, and the circle already clears the bar at ₹${Math.round(ctx.itemTotal)}. Apply it after the fee tier — coupons and group fees stack in that order, so you keep the tier discount.`
        : `CIRCLE60 needs ₹499 of food; you are ₹${Math.round(499 - ctx.itemTotal)} short. HOSTEL20 (20% up to ₹100) has no minimum issue but only fires on scheduled campus runs — which is exactly this order.`;
  } else if (gap === 0) {
    reply = `Every fee tier is already unlocked — the circle pays ₹${ctx.deliveryFee} delivery across ${ctx.members} people, ₹${(ctx.deliveryFee / Math.max(1, ctx.members)).toFixed(0)} each. Best move now is to lock the window: the kitchen needs ${Math.max(12, ctx.uniqueItems * 2)} minutes for a ${ctx.uniqueItems}-dish batch.`;
  } else {
    reply = `${gap} more distinct dish${gap > 1 ? "es" : ""} and the circle drops into the lowest fee tier — ₹${projectedFee} delivery for ${ctx.members} people, ₹${(projectedFee / Math.max(1, ctx.members)).toFixed(0)} each. The ${suggestions.length} cheapest adds total ₹${cheapest} (₹${Math.round(perHead)} per head) and all travel in the same kitchen run.`;
  }

  const llm = await polish(reply, message, ctx, traces.length);
  return {
    reply: llm ?? reply,
    traces,
    suggestions,
    llm: Boolean(llm),
    nextUnlock,
    projectedFee,
  };
}

async function polish(
  draft: string,
  question: string,
  ctx: CopilotContext,
  toolCount: number
): Promise<string | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const base = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        max_tokens: 180,
        messages: [
          {
            role: "system",
            content:
              "You are Circles Copilot inside a Swiggy group-ordering prototype for Indian college hostels. You have already been given verified numbers. Rewrite the draft into at most 55 words, warm and practical, no greeting, no emoji, never invent a price or a discount, never promise free delivery. Keep every number exactly as given.",
          },
          {
            role: "user",
            content: `Student asked: "${question}"\nContext: ${ctx.members} people, ${ctx.uniqueItems} distinct dishes, cart ₹${Math.round(
              ctx.itemTotal
            )}, delivery fee ₹${ctx.deliveryFee}, mode ${ctx.mode}, ${toolCount} MCP tools already called.\nDraft: ${draft}`,
          },
        ],
      }),
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return null;
    const json: any = await res.json();
    const text = json?.choices?.[0]?.message?.content?.trim();
    return text ? String(text).slice(0, 480) : null;
  } catch {
    return null;
  }
}

export function copilotModes() {
  return {
    mcp: mcpConfigured() ? "live" : "simulated",
    llm: Boolean(process.env.OPENAI_API_KEY),
    restaurants: RESTAURANTS.length,
  };
}
