import { ATTRIBUTION_WINDOW_MS } from "./constants";
import { CLASSIFICATION_VERSION } from "./channels";
import type { MarketingAttributionClientBundle } from "./touch-types";

export const MARKETING_ATTRIBUTION_STORAGE_KEY = "tek-lezzet-marketing-attribution-v1";

export type StoredMarketingAttributionState = MarketingAttributionClientBundle & {
  updated_at: string;
};

export function clearMarketingAttributionStorage(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(MARKETING_ATTRIBUTION_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function readMarketingAttributionState(): StoredMarketingAttributionState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(MARKETING_ATTRIBUTION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredMarketingAttributionState;
    if (parsed.version !== CLASSIFICATION_VERSION) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeMarketingAttributionState(state: StoredMarketingAttributionState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(MARKETING_ATTRIBUTION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function isMarketingAttributionStoreExpired(state: StoredMarketingAttributionState): boolean {
  const t = Date.parse(state.updated_at);
  if (Number.isNaN(t)) return true;
  return Date.now() - t > ATTRIBUTION_WINDOW_MS;
}