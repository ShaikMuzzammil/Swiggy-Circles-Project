import { RIDERS } from "./data";
import { readDB, writeDB } from "./db";
import type { StoredOrder } from "./types";

// A few live orders from other floors, so the ops console and the public
// tracker are populated the moment a judge opens the app. Created once, then
// they age naturally through the state machine and disappear from "active".
export function ensureSeedOrders() {
  ensureHistoryOrders();
  const db = readDB();
  const seeds = db.orders.filter((o) => o.id.startsWith("CIR-SEED-"));
  if (seeds.length > 0) {
    reviveStaleSeeds();
    return;
  }
  if (db.orders.length > 0 || db.meta.createdAt === "") return;
  const now = Date.now();
  const seed: StoredOrder[] = [
    makeSeed({
      id: "CIR-SEED-BLOCKC",
      name: "Sneha P.",
      email: "sneha@campus.edu",
      drop: ["gate2", "Gate 2 — Nandhini Stores counter"],
      restaurants: ["r1"],
      lines: [
        ["r1", "Ambur Star Biryani", "r1m1", "Ambur Chicken Biryani", 289, "Sneha P.", "u_sneha", 1],
        ["r1", "Ambur Star Biryani", "r1m1", "Ambur Chicken Biryani", 289, "Vikram T.", "u_vikram", 1],
        ["r1", "Ambur Star Biryani", "r1m6", "Raita + Salan combo", 59, "Sneha P.", "u_sneha", 2],
        ["r1", "Ambur Star Biryani", "r1m4", "Chicken 65 (8 pc)", 219, "Aisha K.", "u_aisha", 1],
      ],
      heads: 3,
      ageSec: 118,
      total: 1019,
      saved: 214,
      rider: 0,
    }),
    makeSeed({
      id: "CIR-SEED-BLOCKA",
      name: "Rahul V.",
      email: "rahul@campus.edu",
      drop: ["blockC", "Block C — Warden's mess porch"],
      restaurants: ["r3", "r4"],
      lines: [
        ["r3", "Madras Fried Co.", "r3m1", "Crispy Chicken Burger", 179, "Rahul V.", "u_rahul", 2],
        ["r3", "Madras Fried Co.", "r3m2", "Peri Peri Fries (large)", 139, "Nithya S.", "u_nithya", 1],
        ["r4", "Chai & Char", "r4m1", "Masala Chai (250 ml)", 40, "Rahul V.", "u_rahul", 4],
        ["r4", "Chai & Char", "r4m3", "Maggi Masala Bowl", 80, "Nithya S.", "u_nithya", 2],
      ],
      heads: 2,
      ageSec: 46,
      total: 918,
      saved: 126,
      rider: 1,
    }),
    makeSeed({
      id: "CIR-SEED-LIB",
      name: "Meera J.",
      email: "meera@campus.edu",
      drop: ["library", "Library annexe — Chai kiosk"],
      restaurants: ["r2"],
      lines: [
        ["r2", "Karpagambal Mess", "r2m1", "Full Meals (unlimited)", 180, "Meera J.", "u_meera2", 1],
        ["r2", "Karpagambal Mess", "r2m2", "Ghee Podi Dosa", 120, "Aditya R.", "u_aditya", 2],
        ["r2", "Karpagambal Mess", "r2m3", "Filter Coffee (tumbler)", 45, "Meera J.", "u_meera2", 3],
      ],
      heads: 2,
      ageSec: 232,
      total: 645,
      saved: 88,
      rider: 2,
    }),
  ];
  writeDB((d) => {
    d.orders.push(...seed);
    d.meta.createdAt = new Date(now).toISOString();
  });
}

function makeSeed(o: {
  id: string;
  name: string;
  email: string;
  drop: [string, string];
  restaurants: string[];
  lines: [string, string, string, string, number, string, string, number][];
  heads: number;
  ageSec: number;
  total: number;
  saved: number;
  rider: number;
}): StoredOrder {
  const created = new Date(Date.now() - o.ageSec * 1000);
  const rider = RIDERS[o.rider % RIDERS.length];
  const perHead = Math.round((o.total / o.heads) * 100) / 100;
  const members = [...new Set(o.lines.map((l) => l[5]))];
  return {
    id: o.id,
    code: String(1000 + Math.floor(Math.random() * 9000)),
    userId: `u_seed_${o.name.split(" ")[0].toLowerCase()}`,
    userName: o.name,
    email: o.email,
    mode: "hub",
    dropPointId: o.drop[0],
    dropPointName: o.drop[1],
    restaurantIds: o.restaurants,
    lines: o.lines.map((l) => ({
      restaurantId: l[0],
      restaurantName: l[1],
      itemId: l[2],
      name: l[3],
      price: l[4],
      memberName: l[5],
      memberId: l[6],
      qty: l[7],
    })),
    total: o.total,
    yourShare: perHead,
    saved: o.saved,
    headcount: o.heads,
    itemCount: new Set(o.lines.map((l) => l[2])).size,
    payments: members.map((m, i) => ({
      memberId: o.lines.find((l) => l[5] === m)![6],
      name: m,
      amount: perHead,
      status: i === 0 ? "paid" : i === 1 ? "paid" : "pending",
      vpa: `${m.split(" ")[0].toLowerCase()}@upi`,
      paidAt: i < 2 ? new Date(created.getTime() + 90000).toISOString() : undefined,
    })),
    createdAt: created.toISOString(),
    etaISO: new Date(created.getTime() + 245_000).toISOString(),
    rider: { ...rider },
    emailStatus: { ok: true, simulated: true, to: o.email },
    mcp: { mode: "simulate", orderId: o.id, tools: ["get_food_cart", "search_restaurants", "place_food_order"] },
  };
}


/**
 * Signed-in demo students get a believable order history, so the account and
 * circle dashboards are useful on first load instead of showing zeroes.
 */
export function ensureHistoryOrders() {
  const db = readDB();
  if (db.orders.some((o) => o.id.startsWith("CIR-HIST-"))) return;

  const specs: {
    id: string;
    ageSec: number;
    drop: [string, string];
    restaurants: string[];
    lines: [string, string, string, string, number, string, string, number][];
    heads: number;
    total: number;
    saved: number;
    rider: number;
  }[] = [
    {
      id: "CIR-HIST-1",
      ageSec: 3 * 86400,
      drop: ["gate2", "Gate 2 — Nandhini Stores counter"],
      restaurants: ["r1"],
      lines: [
        ["r1", "Ambur Star Biryani", "r1m1", "Ambur Chicken Biryani", 289, "Arjun R.", "u_demo_arjun", 1],
        ["r1", "Ambur Star Biryani", "r1m2", "Mutton Biryani (half)", 349, "Priya", "u_priya", 1],
        ["r1", "Ambur Star Biryani", "r1m6", "Raita + Salan combo", 59, "Arjun R.", "u_demo_arjun", 2],
      ],
      heads: 3,
      total: 812,
      saved: 168,
      rider: 0,
    },
    {
      id: "CIR-HIST-2",
      ageSec: 6 * 86400,
      drop: ["blockC", "Block C — Warden's mess porch"],
      restaurants: ["r3"],
      lines: [
        ["r3", "Madras Fried Co.", "r3m1", "Crispy Chicken Burger", 179, "Arjun R.", "u_demo_arjun", 2],
        ["r3", "Madras Fried Co.", "r3m2", "Peri Peri Fries (large)", 139, "Faiz", "u_faiz", 1],
        ["r3", "Madras Fried Co.", "r3m5", "Cold Coffee Shake", 119, "Arjun R.", "u_demo_arjun", 1],
      ],
      heads: 2,
      total: 514,
      saved: 96,
      rider: 1,
    },
    {
      id: "CIR-HIST-3",
      ageSec: 11 * 86400,
      drop: ["library", "Library annexe — Chai kiosk"],
      restaurants: ["r2"],
      lines: [
        ["r2", "Karpagambal Mess", "r2m1", "Full Meals (unlimited)", 180, "Arjun R.", "u_demo_arjun", 1],
        ["r2", "Karpagambal Mess", "r2m2", "Ghee Podi Dosa", 120, "Meera", "u_meera", 2],
        ["r2", "Karpagambal Mess", "r2m3", "Filter Coffee (tumbler)", 45, "Arjun R.", "u_demo_arjun", 2],
      ],
      heads: 4,
      total: 730,
      saved: 140,
      rider: 2,
    },
  ];

  const history = specs.map((s) => {
    const o = makeSeed({ ...s, name: "Arjun R.", email: "arjun@campus.edu" });
    return { ...o, userId: "u_demo_arjun", userName: "Arjun R." };
  });

  writeDB((d) => {
    d.orders.push(...history);
  });
}

/**
 * The demo must never look dead. Campus orders run on an 8x clock, so a seeded
 * batch is "arrived" after ~4 minutes. When every seeded batch has finished,
 * roll them forward again: same students, same carts, fresh kitchen run.
 */
function reviveStaleSeeds() {
  const now = Date.now();
  const db = readDB();
  const stale = db.orders.filter(
    (o) => o.id.startsWith("CIR-SEED-") && now - Date.parse(o.createdAt) > 280_000
  );
  if (stale.length === 0) return;
  writeDB((d) => {
    d.orders.forEach((o, i) => {
      if (!o.id.startsWith("CIR-SEED-")) return;
      if (now - Date.parse(o.createdAt) <= 280_000) return;
      const created = new Date(now - (25 + i * 45) * 1000);
      o.createdAt = created.toISOString();
      o.etaISO = new Date(created.getTime() + 245_000).toISOString();
      o.payments = o.payments.map((p, idx) => ({
        ...p,
        status: idx === 0 ? "paid" : "pending",
        paidAt: idx === 0 ? created.toISOString() : undefined,
      }));
    });
  });
}
