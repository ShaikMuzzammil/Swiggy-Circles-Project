// Domain types for the Swiggy Circles prototype.
// One vocabulary shared by the storefront, the live tracker, the operations
// console and the API — so a number on screen can never drift from the number
// in the database.

// ─── Catalogue ───────────────────────────────────────────────────────────────

export type Diet = "veg" | "nonveg" | "egg";

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  mrp?: number;
  diet: Diet;
  emoji: string;
  desc: string;
  bestseller?: boolean;
  prepMins: number;
  serves: number;
  image: string;
  maxQty?: number;
  tags?: string[];
  calories?: number;
  rating?: number;
  spicy?: 0 | 1 | 2;
  soldOut?: boolean;
}

export interface Restaurant {
  id: string;
  mcpId: string;
  name: string;
  area: string;
  cuisines: string[];
  rating: number;
  ratingCount: number;
  distanceKm: number;
  etaMins: number;
  batchEtaMins: number;
  lat: number;
  lng: number;
  menu: MenuItem[];
  image: string;
  offer?: string;
  badge?: string;
  vegOnly?: boolean;
  lateNight?: boolean;
  costForTwo?: number;
  categories: string[];
}

export interface Collection {
  slug: string;
  title: string;
  subtitle: string;
  image: string;
  kind: "bestseller" | "budget" | "late" | "veg" | "share" | "new";
}

// ─── Hubs — the "college nearby centres", each with its own DB-driven pricing ─

export interface BatchWindow {
  id: string;
  label: string;
  /** "HH:MM" local, per day. */
  cutoff: string;
  dispatch: string;
  arrive: string;
}

export interface FeeRung {
  /** Batch order count at which this fee applies. */
  at: number;
  fee: number;
  label: string;
}

export interface Hub {
  id: string;
  name: string;
  campus: string;
  kind: "campus" | "remote-campus" | "village";
  distanceKm: number;
  lat: number;
  lng: number;
  routeId: string;
  dropPoints: { id: string; name: string; walkMins: number; capacity: number; host: string; lat: number; lng: number; runnerRouteId?: string }[];
  /** Solo-equivalent fee the market charges today, for comparison. */
  soloFeeToday: number;
  baseFee: number;
  ladder: FeeRung[];
  hubPickupFee: number;
  doorstepFee: number;
  windows: BatchWindow[];
  students: number;
  active: boolean;
}

// ─── Circle & cart ───────────────────────────────────────────────────────────

export interface Member {
  id: string;
  name: string;
  initials: string;
  room: string;
  tint: string;
  isYou?: boolean;
}

export interface CartLine {
  key: string;
  restaurantId: string;
  itemId: string;
  memberId: string;
  qty: number;
}

export interface Circle {
  id: string;
  name: string;
  campus: string;
  hubId: string;
  dropPointId: string;
  joinCode: string;
  streakDays: number;
  members: Member[];
}

// ─── Quote (pricing engine output) ───────────────────────────────────────────

export type FulfilmentMode = "hub" | "door";

export interface Quote {
  itemTotal: number;
  deliveryFee: number;
  deliveryBase: number;
  platformFee: number;
  gst: number;
  tip: number;
  discount: number;
  total: number;
  headcount: number;
  uniqueItems: number;
  batchCount: number;
  nextUnlock: { at: number; fee: number; label: string } | null;
  soloComparison: { orders: number; fees: number; total: number; saved: number };
  perMember: {
    memberId: string;
    name: string;
    items: number;
    itemCount: number;
    shareFee: number;
    platformFee: number;
    tip: number;
    total: number;
  }[];
  opsCost: { soloPerOrder: number; batchPerOrder: number; savedPerOrder: number };
}

// ─── Server-side domain ──────────────────────────────────────────────────────

export type OrderStage =
  | "PLACED"
  | "CONFIRMED"
  | "COOKING"
  | "DISPATCHED"
  | "AT_HUB"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED";

export const STAGE_ORDER: OrderStage[] = [
  "PLACED",
  "CONFIRMED",
  "COOKING",
  "DISPATCHED",
  "AT_HUB",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

export const STAGE_META: Record<OrderStage, { title: string; detail: string; icon: string }> = {
  PLACED: { title: "Order placed", detail: "Locked into the batch · fees frozen at the group rate", icon: "🧾" },
  CONFIRMED: { title: "Kitchen confirmed", detail: "Restaurant accepted the batch and started prep", icon: "👨‍🍳" },
  COOKING: { title: "Batch cooking", detail: "One kitchen run for the whole circle, packed hot", icon: "🔥" },
  DISPATCHED: { title: "Van dispatched", detail: "On the road to your campus hub — track it live", icon: "🚐" },
  AT_HUB: { title: "Arrived at hub", detail: "Van reached the campus hub counter", icon: "📍" },
  OUT_FOR_DELIVERY: { title: "Out for delivery", detail: "Campus runner is bringing it to your block", icon: "🛵" },
  DELIVERED: { title: "Delivered", detail: "Collected / handed over — enjoy it hot", icon: "🎉" },
};

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  room: string;
  salt: string;
  hash: string;
  createdAt: string;
  streakDays: number;
  totalSaved: number;
  ordersCount: number;
}

export interface OrderLine {
  memberId: string;
  memberName: string;
  restaurantId: string;
  restaurantName: string;
  itemId: string;
  name: string;
  qty: number;
  price: number;
}

export interface Payment {
  memberId: string;
  name: string;
  amount: number;
  status: "paid" | "pending";
  vpa: string;
  method?: "upi" | "card";
  txnId?: string;
  paidAt?: string;
}

export interface McpTrace {
  tool: string;
  at: string;
  args: Record<string, unknown>;
  result: string;
}

export interface StoredOrder {
  id: string;
  code: string;
  pickupCode: string;
  userId: string;
  userName: string;
  email: string;
  phone: string;
  hubId: string;
  hubName: string;
  mode: FulfilmentMode;
  dropPointId: string;
  dropPointName: string;
  windowId: string;
  windowLabel: string;
  cutoffISO: string;
  arriveISO: string;
  restaurantIds: string[];
  lines: OrderLine[];
  itemTotal: number;
  deliveryFee: number;
  platformFee: number;
  gst: number;
  tip: number;
  discount: number;
  total: number;
  saved: number;
  headcount: number;
  itemCount: number;
  payments: Payment[];
  createdAt: string;
  rider: { id: string; name: string; rating: number; vehicle: string; phone: string; kind: "van" | "runner" };
  runner?: { id: string; name: string; rating: number; vehicle: string; phone: string };
  route: { distanceKm: number; durationMin: number };
  stage: OrderStage;
  stageTimes: { stage: OrderStage; at: string }[];
  emailStatus: { ok: boolean; simulated: boolean; to: string; error?: string };
  mcp: { mode: "simulate" | "live"; orderId: string; tools: string[]; trace: McpTrace[] };
  note?: string;
}

export interface MailRecord {
  id: string;
  to: string;
  toName: string;
  subject: string;
  kind: string;
  html: string;
  simulated: boolean;
  ok: boolean;
  error?: string;
  providerId?: string;
  createdAt: string;
  orderId?: string;
}

export interface HubSetting extends Hub {}

export interface MenuOverride {
  itemId: string;
  price?: number;
  soldOut?: boolean;
}

export interface DBSettings {
  hubs: Hub[];
  menuOverrides: MenuOverride[];
  demo: { speed: number; seededAt: string };
}

export interface DB {
  users: StoredUser[];
  orders: StoredOrder[];
  outbox: MailRecord[];
  circles: Circle[];
  settings: DBSettings;
  meta: { createdAt: string };
}

// ─── Public (client-facing) projections ──────────────────────────────────────

export interface PublicOrder extends StoredOrder {
  stageIndex: number;
  progress: number;
  minutesLeft: number;
  van: { lat: number; lng: number; bearing: number; progress: number } | null;
  thermalC: number;
  collected: number;
  settled: number;
  events: { at: string; stage: OrderStage; title: string; detail: string; icon: string }[];
}

export interface BatchState {
  hubId: string;
  windowId: string;
  label: string;
  cutoffISO: string;
  arriveISO: string;
  dispatchISO: string;
  secondsLeft: number;
  count: number;
  currentFee: number;
  baseFee: number;
  nextUnlock: { at: number; fee: number; label: string } | null;
  ladder: FeeRung[];
  pickupFee: number;
  doorstepFee: number;
  soloFeeToday: number;
}

export interface AdminStats {
  gmv: number;
  orders: number;
  activeOrders: number;
  deliveredOrders: number;
  avgFee: number;
  avgSaved: number;
  users: number;
  outbox: { total: number; real: number; simulated: number; failed: number };
  hubLoad: { hubId: string; name: string; orders: number; delivered: number }[];
  perDay: { date: string; orders: number; gmv: number }[];
  stageFunnel: { stage: OrderStage; title: string; count: number }[];
  topKitchens: { name: string; orders: number; gmv: number }[];
  feeTiers: { label: string; count: number }[];
  ops: { soloPerOrder: number; batchPerOrder: number; deliveriesSaved: number };
}
