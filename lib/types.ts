// Domain types for the Swiggy Circles prototype.

export type Diet = "veg" | "nonveg" | "egg";

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  /** Compare-at price for the strike-through (optional). */
  mrp?: number;
  diet: Diet;
  emoji: string;
  desc: string;
  bestseller?: boolean;
  prepMins: number;
  serves: number;
  image: string;
  /** Per-person cap, enforced in the UI and on the server. */
  maxQty?: number;
  tags?: string[];
  calories?: number;
  rating?: number;
  spicy?: 0 | 1 | 2;
  /** Sold-out items stay visible but cannot be added. */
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

export type FulfilmentMode = "hub" | "door";

export interface Circle {
  id: string;
  name: string;
  campus: string;
  dropPoint: string;
  joinCode: string;
  streakDays: number;
  members: Member[];
  window: { cutoffISO: string; dispatchISO: string; arriveISO: string };
}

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
  unlocks: { label: string; off: number; done: boolean }[];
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

// ─── Server-side domain ─────────────────────────────────────────────────────

export type OrderStage =
  | "PLACED"
  | "BATCHING"
  | "COOKING"
  | "RIDER_ASSIGNED"
  | "PICKED_UP"
  | "EN_ROUTE"
  | "AT_HUB"
  | "READY";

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
  status: "paid" | "pending" | "expired";
  vpa: string;
  paidAt?: string;
  expiredAt?: string;
}

export interface StoredOrder {
  id: string;
  code: string;
  userId: string;
  userName: string;
  email: string;
  mode: FulfilmentMode;
  dropPointId: string;
  dropPointName: string;
  restaurantIds: string[];
  lines: OrderLine[];
  total: number;
  yourShare: number;
  saved: number;
  headcount: number;
  itemCount: number;
  payments: Payment[];
  createdAt: string;
  etaISO: string;
  rider: { id: string; name: string; rating: number; vehicle: string; phone: string };
  emailStatus: { ok: boolean; simulated: boolean; to: string; error?: string };
  mcp: { mode: string; orderId: string; tools: string[] };
  note?: string;
  /** Delivery window picked at checkout. */
  slotId?: string;
  slotLabel?: string;
  slotWindow?: string;
  /** Scheduled dispatch time; the state machine starts here, not at checkout. */
  dispatchISO?: string;
  /** UPI shares must settle by this instant or they expire. */
  payByISO?: string;
  paymentMailSent?: boolean;
  pickupMailSent?: boolean;
  stageMailChecked?: boolean;
  cancelledAt?: string;
  /** Ops can push an order forward from the admin console. */
  manualStage?: OrderStage;
}

export interface MailRecord {
  id: string;
  to: string;
  subject: string;
  kind: string;
  html: string;
  simulated: boolean;
  ok: boolean;
  error?: string;
  createdAt: string;
  orderId?: string;
}

export interface PublicOrder extends StoredOrder {
  stage: OrderStage;
  stageIndex: number;
  progress: number;
  stageProgress: number;
  minutesLeft: number;
  riderLat: number;
  riderLng: number;
  collected: number;
  settled: number;
  /** Seconds left for members to settle their shares (0 once expired/locked). */
  paySecondsLeft: number;
  pendingAmount: number;
  expiredAmount: number;
  events: { at: string; stage: OrderStage; title: string; detail: string }[];
}
