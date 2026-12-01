import { ASSUMPTIONS, COUPONS, findItem } from "./data";
import type { CartLine, Circle, FulfilmentMode, Hub, Quote } from "./types";

// ─── The pricing engine ──────────────────────────────────────────────────────
// One source of truth for the fee ladder. The deck, the tracker and the app all
// read these functions, so "₹9 delivery on a group basket" can never drift from
// the number on screen. The ladder lives on the hub row in the settings store
// (Supabase `sc_settings` / demo JSON), so admins really do edit pricing in the
// database and every screen updates.

export const PLATFORM_FEE_PER_ORDER = 5;
export const GST_RATE = 0.05;

/** Current fee for a batch given how many orders are already locked in. */
export function feeForBatch(hub: Hub, batchCount: number) {
  let fee = hub.baseFee;
  let nextUnlock: { at: number; fee: number; label: string } | null = null;
  const sorted = [...hub.ladder].sort((a, b) => a.at - b.at);
  for (const rung of sorted) {
    if (batchCount >= rung.at) fee = rung.fee;
    else {
      nextUnlock = rung;
      break;
    }
  }
  return { fee, nextUnlock };
}

/** Coupon discount for a given subtotal. Validated again on the server. */
export function couponDiscount(code: string | null | undefined, itemTotal: number) {
  if (!code) return 0;
  const c = COUPONS[code.trim().toUpperCase()];
  if (!c) return 0;
  const raw = c.kind === "flat" ? c.value : itemTotal * c.value;
  const capped = c.cap ? Math.min(raw, c.cap) : raw;
  return Math.round(Math.min(capped, itemTotal * 0.5) * 100) / 100;
}

export function buildQuote(
  lines: CartLine[],
  circle: Circle,
  hub: Hub,
  mode: FulfilmentMode,
  batchCount: number,
  tipPerMember = 0,
  couponCode: string | null = null
): Quote {
  const priced = lines
    .map((l) => ({ ...l, item: findItem(l.restaurantId, l.itemId) }))
    .filter((l) => l.item);

  const itemTotal = priced.reduce((s, l) => s + l.item!.price * l.qty, 0);
  const uniqueItems = new Set(priced.map((l) => l.itemId)).size;
  const perMemberItems = new Map<string, { total: number; count: number }>();
  for (const l of priced) {
    const cur = perMemberItems.get(l.memberId) ?? { total: 0, count: 0 };
    cur.total += l.item!.price * l.qty;
    cur.count += l.qty;
    perMemberItems.set(l.memberId, cur);
  }

  const payingMembers = [...perMemberItems.keys()];
  const headcount = payingMembers.length;
  const { fee, nextUnlock } = feeForBatch(hub, batchCount);
  // Hub pickup vs doorstep tier, added on top of the shared batch fee.
  const tierFee = mode === "door" ? hub.doorstepFee : hub.hubPickupFee;
  const deliveryFee = fee + tierFee;

  const platformFee = PLATFORM_FEE_PER_ORDER * Math.max(1, headcount);
  const gst = Math.round((itemTotal + deliveryFee + platformFee) * GST_RATE * 100) / 100;
  const tip = tipPerMember * Math.max(1, headcount);
  const discount = couponDiscount(couponCode, itemTotal);
  const total = Math.round((itemTotal + deliveryFee + platformFee + gst + tip - discount) * 100) / 100;

  // What the same basket would cost as separate solo Swiggy orders today.
  const soloOrders = Math.max(1, headcount);
  const soloFees = soloOrders * (hub.soloFeeToday + PLATFORM_FEE_PER_ORDER);
  const soloGst = Math.round((itemTotal + soloFees) * GST_RATE * 100) / 100;
  const soloTotal = Math.round((itemTotal + soloFees + soloGst) * 100) / 100;

  const feeShare = headcount ? deliveryFee / headcount : 0;
  const gstShare = headcount ? gst / headcount : 0;
  const discountShare = headcount ? discount / headcount : 0;
  const perMember = circle.members
    .filter((m) => perMemberItems.has(m.id))
    .map((m) => {
      const b = perMemberItems.get(m.id)!;
      return {
        memberId: m.id,
        name: m.name,
        items: b.total,
        itemCount: b.count,
        shareFee: Math.round(feeShare * 100) / 100,
        platformFee: PLATFORM_FEE_PER_ORDER,
        tip: tipPerMember,
        total: Math.round((b.total + feeShare + PLATFORM_FEE_PER_ORDER + gstShare + tipPerMember - discountShare) * 100) / 100,
      };
    });

  return {
    itemTotal,
    deliveryFee,
    deliveryBase: hub.baseFee + tierFee,
    platformFee,
    gst,
    tip,
    discount,
    total,
    headcount,
    uniqueItems,
    batchCount,
    nextUnlock,
    soloComparison: { orders: soloOrders, fees: soloFees, total: soloTotal, saved: Math.round((soloTotal - total) * 100) / 100 },
    perMember,
    opsCost: {
      soloPerOrder: ASSUMPTIONS.soloRiderCost,
      batchPerOrder: batchCostPerOrder(),
      savedPerOrder: Math.round((ASSUMPTIONS.soloRiderCost - batchCostPerOrder()) * 10) / 10,
    },
  };
}

export function batchCostPerOrder() {
  const a = ASSUMPTIONS;
  return Math.round(((a.batchRunCost + a.batchOrdersPerRun * a.dropPointCost) / a.batchOrdersPerRun) * 10) / 10;
}

// ─── Business-impact model (admin console "Impact" tab + the deck's numbers) ──

export function modelCampus(opts: { campuses: number; mealsPerDay: number; adoption: number }) {
  const a = ASSUMPTIONS;
  const { campuses, mealsPerDay, adoption } = opts;
  const days = 365;

  const soloMeals = mealsPerDay * (1 - adoption);
  const circleMeals = mealsPerDay * adoption * a.frequencyLift;
  const groupOrders = circleMeals / a.groupSize;

  const govDay = soloMeals * a.soloAov + groupOrders * a.groupBasket;
  const govBaseline = mealsPerDay * a.soloAov;

  const costDay = soloMeals * a.soloRiderCost + groupOrders * batchCostPerOrder();
  const costBaseline = mealsPerDay * a.soloRiderCost;

  const mealsDay = soloMeals + circleMeals;
  const ordersDay = soloMeals + groupOrders;

  return {
    mealsPerDay,
    ordersPerDay: ordersDay,
    coverageUplift: mealsDay / mealsPerDay - 1,
    govPerDay: govDay,
    govPerCampusYear: Math.round(govDay * days),
    govUplift: govDay / govBaseline - 1,
    govTotalCr: Math.round((govDay * days * campuses) / 1e7 * 10) / 10,
    deliveriesSavedPerDay: Math.round(mealsPerDay - ordersDay),
    deliveryCostPerMeal: costDay / mealsDay,
    deliveryCostPerMealBaseline: costBaseline / mealsPerDay,
    savingsTotalYear: Math.round((costBaseline - costDay) * days * campuses),
    coalescing: 1 - ordersDay / mealsDay,
    adoption,
  };
}
