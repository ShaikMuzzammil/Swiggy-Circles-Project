import type { Circle, Restaurant } from "./types";

// ─── The demo campus ─────────────────────────────────────────────────────────
// Set in India's campus reality: a hostel-heavy campus 9 km outside the city
// core. Long rider trips, cold food, and a ₹54 delivery fee are exactly why
// students stop ordering after 8 pm.

export const CAMPUS = {
  name: "A.V.V. Chennai",
  block: "Hostel Block C",
  distanceFromCity: 9.2,
  students: 4800,
  hostelStudents: 2100,
};

export const DROP_POINTS = [
  { id: "gate2", name: "Gate 2 — Nandhini Stores counter", walkMins: 3, capacity: 48, host: "Partner counter (revenue share)", lat: 12.9165, lng: 80.127 },
  { id: "blockC", name: "Block C — Warden's mess porch", walkMins: 1, capacity: 24, host: "Campus mess (₹6/order)", lat: 12.9192, lng: 80.1231 },
  { id: "library", name: "Library annexe — Chai kiosk", walkMins: 5, capacity: 30, host: "Chai kiosk (₹8/order)", lat: 12.9134, lng: 80.1305 },
];

export const RIDERS = [
  { id: "rd_karthik", name: "Karthik S.", rating: 4.9, vehicle: "EV scooter · TN 09 EK 4412", phone: "+91 90000 41122" },
  { id: "rd_divya", name: "Divya M.", rating: 4.8, vehicle: "EV scooter · TN 09 EQ 8891", phone: "+91 90000 41123" },
  { id: "rd_suresh", name: "Suresh K.", rating: 4.7, vehicle: "Cargo bike · TN 09 CB 2201", phone: "+91 90000 41124" },
];

export const COUPONS: Record<string, { label: string; kind: "flat" | "pct"; value: number; cap?: number }> = {
  CAMPUS50: { label: "₹50 off your first campus batch", kind: "flat", value: 50 },
  FIRSTCIRCLE: { label: "20% off, up to ₹80", kind: "pct", value: 0.2, cap: 80 },
  HOSTEL10: { label: "₹10 hostel night credit", kind: "flat", value: 10 },
};

export const CIRCLES_SEED = [
  { id: "c1", name: "Block C · 3rd Floor", members: 11, streak: 6 },
  { id: "c2", name: "CSE Final Year", members: 7, streak: 2 },
  { id: "c3", name: "Hostel Mess Escapees", members: 5, streak: 9 },
];

const mk = (
  id: string,
  name: string,
  price: number,
  diet: "veg" | "nonveg" | "egg",
  emoji: string,
  desc: string,
  prepMins: number,
  bestseller?: boolean
) => ({ id, name, price, diet, emoji, desc, prepMins, bestseller, serves: 1 });

export const RESTAURANTS: Restaurant[] = [
  {
    id: "r1",
    mcpId: "swg_r_ambur_star",
    name: "Ambur Star Biryani",
    area: "Chromepet",
    cuisines: ["Biryani", "Mughlai"],
    rating: 4.4,
    ratingCount: 18400,
    distanceKm: 8.6,
    etaMins: 52,
    batchEtaMins: 34,
    lat: 12.9516,
    lng: 80.1462,
    menu: [
      mk("r1m1", "Ambur Chicken Biryani", 289, "nonveg", "🍗", "Seeraga samba rice, slow-cooked in an ambur mutton pot", 18, true),
      mk("r1m2", "Mutton Biryani (half)", 349, "nonveg", "🍖", "Half portion, extra brinjal pachadi", 22, true),
      mk("r1m3", "Veg Dum Biryani", 199, "veg", "🍚", "Basmati, fried onion, 12 spices", 14),
      mk("r1m4", "Chicken 65 (8 pc)", 219, "nonveg", "🔥", "Curry-leaf fried, yogurt marinade", 12, true),
      mk("r1m5", "Double ka Meetha", 99, "veg", "🍮", "Bread pudding, ghee, saffron", 6),
      mk("r1m6", "Raita + Salan combo", 59, "veg", "🥣", "The biryani saver", 3),
    ],
  },
  {
    id: "r2",
    mcpId: "swg_r_karpagambal",
    name: "Karpagambal Mess",
    area: "Mylapore",
    cuisines: ["South Indian", "Meals"],
    rating: 4.6,
    ratingCount: 9600,
    distanceKm: 11.4,
    etaMins: 61,
    batchEtaMins: 38,
    lat: 13.0339,
    lng: 80.2699,
    menu: [
      mk("r2m1", "Full Meals (unlimited)", 180, "veg", "🍛", "Sambar, rasam, 3 poriyal, appalam, curd", 10, true),
      mk("r2m2", "Ghee Podi Dosa", 120, "veg", "🥞", "Molagapodi, nallennai ghee", 8, true),
      mk("r2m3", "Filter Coffee (tumbler)", 45, "veg", "☕", "Degree coffee, served hot", 3),
      mk("r2m4", "Mini Tiffin", 150, "veg", "🍽️", "Idli, vada, pongal, chutney", 9),
      mk("r2m5", "Curd Rice + Pickle", 90, "veg", "🍚", "The 11 pm comfort order", 4),
    ],
  },
  {
    id: "r3",
    mcpId: "swg_r_madras_fried",
    name: "Madras Fried Co.",
    area: "Velachery",
    cuisines: ["Burgers", "Fried Chicken", "Late night"],
    rating: 4.2,
    ratingCount: 12100,
    distanceKm: 7.1,
    etaMins: 46,
    batchEtaMins: 30,
    lat: 12.9791,
    lng: 80.221,
    menu: [
      mk("r3m1", "Crispy Chicken Burger", 179, "nonveg", "🍔", "Buttermilk-brined thigh, curry mayo", 9, true),
      mk("r3m2", "Peri Peri Fries (large)", 139, "veg", "🍟", "Shareable, stays crisp 20 mins", 6, true),
      mk("r3m3", "5 pc Fried Chicken", 249, "nonveg", "🍗", "Broasted, 11-spice dust", 14),
      mk("r3m4", "Paneer Zinger", 169, "veg", "🥪", "Crumb-fried paneer, mint slaw", 9),
      mk("r3m5", "Cold Coffee Shake", 119, "veg", "🥤", "Thick, 400 ml", 4),
    ],
  },
  {
    id: "r4",
    mcpId: "swg_r_chai_char",
    name: "Chai & Char",
    area: "Pallavaram",
    cuisines: ["Beverages", "Snacks"],
    rating: 4.3,
    ratingCount: 6200,
    distanceKm: 6.4,
    etaMins: 38,
    batchEtaMins: 26,
    lat: 12.9675,
    lng: 80.149,
    menu: [
      mk("r4m1", "Masala Chai (250 ml)", 40, "veg", "🫖", "Ginger-heavy, flask-packed", 3, true),
      mk("r4m2", "Veg Puff (2 pc)", 60, "veg", "🥐", "Flaky, potato-peas", 4),
      mk("r4m3", "Maggi Masala Bowl", 80, "veg", "🍜", "Extra masala, cheese optional", 7, true),
      mk("r4m4", "Egg Puff", 45, "egg", "🥟", "Boiled egg, pepper", 4),
    ],
  },
];

export function allMenuItems() {
  return RESTAURANTS.flatMap((r) =>
    r.menu.map((m) => ({ ...m, restaurantId: r.id, restaurantName: r.name }))
  );
}

export function findItem(restaurantId: string, itemId: string) {
  const r = RESTAURANTS.find((x) => x.id === restaurantId);
  return r?.menu.find((m) => m.id === itemId);
}

// Demo identity: "you" plus a few floor-mates who already joined the cart.
export const YOU = { id: "u_you", name: "You (Arjun)", initials: "AR", room: "C-312", tint: "#FC8019", isYou: true };

export function freshCircle(): Circle {
  const now = new Date();
  const arrive = new Date(now);
  arrive.setHours(13, 0, 0, 0);
  // Always hand the demo a window that is still open: roll forward until the
  // kitchen cut-off is comfortably in the future, never a dead 00:00:00 clock.
  while (arrive.getTime() - 78 * 60_000 < now.getTime() + 5 * 60_000) {
    arrive.setDate(arrive.getDate() + 1);
  }
  const dispatch = new Date(arrive.getTime() - 34 * 60_000);
  const cutoff = new Date(arrive.getTime() - 78 * 60_000);

  return {
    id: "circle_blockc",
    name: "Block C · 3rd Floor",
    campus: `${CAMPUS.name} — ${CAMPUS.block}`,
    dropPoint: DROP_POINTS[0].name,
    joinCode: "BLCK-C3",
    streakDays: 6,
    members: [
      YOU,
      { id: "u_priya", name: "Priya", initials: "PR", room: "C-308", tint: "#7C5CFF" },
      { id: "u_faiz", name: "Faiz", initials: "FZ", room: "C-315", tint: "#0E7C5A" },
      { id: "u_meera", name: "Meera", initials: "ME", room: "C-301", tint: "#E0526B" },
      { id: "u_rohit", name: "Rohit", initials: "RO", room: "C-318", tint: "#2C7BE5" },
      { id: "u_sana", name: "Sana", initials: "SA", room: "C-306", tint: "#B4770B" },
    ],
    window: {
      cutoffISO: cutoff.toISOString(),
      dispatchISO: dispatch.toISOString(),
      arriveISO: arrive.toISOString(),
    },
  };
}

// Survey: n = 214 students, 3 campuses, Feb–Mar (see docs/RESEARCH.md for the
// instrument). Numbers are the ones used on the slide and in the app.
export const SURVEY = {
  n: 214,
  campuses: 3,
  findings: [
    { stat: 71, label: "have abandoned an order at the delivery-fee screen", note: "₹40–70 fee on a ₹170 meal" },
    { stat: 64, label: "say food arrives lukewarm at least half the time", note: "9–14 km rider trips" },
    { stat: 58, label: "have ordered 'together' via a WhatsApp group in the last month", note: "manual, lossy coordination" },
    { stat: 47, label: "have chased someone for a split bill in the last month", note: "the social tax" },
  ],
  quotes: [
    { text: "Four of us want biryani. One person orders, then three of us forget to pay him. Every single week.", who: "3rd-year, Block C" },
    { text: "By the time it reaches the gate, the fries are sad and the bill is ₹70 more than the food.", who: "2nd-year, Block A" },
    { text: "We order at 9:40 because after 10 the app says 'no partners nearby'.", who: "Hostel warden, Block C" },
  ],
};

export const ASSUMPTIONS = {
  // per student, per month
  soloAov: 178,
  soloMealsPerMonth: 8,
  soloFee: 59, // ₹54 delivery + ₹5 platform
  soloRiderCost: 55,
  groupSize: 3.4,
  groupBasket: 486,
  spendPerMealInCircle: 143, // 486 / 3.4
  frequencyLift: 1.38, // meals 8 → 11/month; the fee-elasticity assumption the pilot tests
  circleOrdersPerMonth: 3.2, // 11 meals / 3.4 heads
  circleFee: 9, // hub pickup, all tiers unlocked
  // batch economics
  batchRunCost: 65,
  batchOrdersPerRun: 8,
  dropPointCost: 7,
  batchSuccessRate: 0.7,
  // pilot
  activeOrderingStudentsPerCampus: 1700,
  mealsPerDayPerCampus: 620,
};
