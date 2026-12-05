import fs from "node:fs";
import path from "node:path";
import type { OffersCatalog, RawOfferTerms, ScanLogEntry } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const OFFERS_PATH = path.join(DATA_DIR, "offers.json");
const SCAN_LOG_PATH = path.join(DATA_DIR, "scan-log.json");
const SUBSCRIBERS_PATH = path.join(DATA_DIR, "subscribers.local.json");

export function loadOffersCatalog(): OffersCatalog {
  if (!fs.existsSync(OFFERS_PATH)) {
    return {
      generatedAt: new Date().toISOString(),
      country: "CA",
      defaultHisaRate: 0.035,
      offers: [],
    };
  }
  const raw = fs.readFileSync(OFFERS_PATH, "utf8");
  return JSON.parse(raw) as OffersCatalog;
}

export function loadOfferBySlug(slug: string): RawOfferTerms | null {
  const catalog = loadOffersCatalog();
  return catalog.offers.find((o) => o.slug === slug) ?? null;
}

export function loadScanLog(): ScanLogEntry[] {
  if (!fs.existsSync(SCAN_LOG_PATH)) return [];
  try {
    return JSON.parse(fs.readFileSync(SCAN_LOG_PATH, "utf8")) as ScanLogEntry[];
  } catch {
    return [];
  }
}

export interface AlertSubscriber {
  email: string;
  minNetBonus: number;
  lowFrictionOnly: boolean;
  createdAt: string;
}

export function saveSubscriber(sub: Omit<AlertSubscriber, "createdAt">): {
  alreadySubscribed: boolean;
  totalCount: number;
} {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  let list: AlertSubscriber[] = [];
  if (fs.existsSync(SUBSCRIBERS_PATH)) {
    try {
      list = JSON.parse(fs.readFileSync(SUBSCRIBERS_PATH, "utf8")) as AlertSubscriber[];
    } catch {
      list = [];
    }
  }
  const normalized = sub.email.trim().toLowerCase();
  const existing = list.find((item) => item.email === normalized);
  if (existing) {
    existing.minNetBonus = sub.minNetBonus;
    existing.lowFrictionOnly = sub.lowFrictionOnly;
    fs.writeFileSync(SUBSCRIBERS_PATH, JSON.stringify(list, null, 2));
    return { alreadySubscribed: true, totalCount: list.length };
  }

  list.push({
    email: normalized,
    minNetBonus: sub.minNetBonus,
    lowFrictionOnly: sub.lowFrictionOnly,
    createdAt: new Date().toISOString(),
  });
  fs.writeFileSync(SUBSCRIBERS_PATH, JSON.stringify(list, null, 2));
  return { alreadySubscribed: false, totalCount: list.length };
}
