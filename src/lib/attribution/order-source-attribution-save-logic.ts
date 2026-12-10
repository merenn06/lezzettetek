export type OrderSourceInsertOutcome = {
  ok: boolean;
  skipped?: boolean;
  timedOut?: boolean;
};

export function outcomeFromInsertError(
  error: { code?: string } | null
): OrderSourceInsertOutcome {
  if (!error) {
    return { ok: true };
  }
  if (error.code === "23505") {
    return { ok: true, skipped: true };
  }
  return { ok: false };
}

/** Mevcut satır varsa persist_failed yazma (gecikmiş başarılı insert dahil). */
export function shouldSkipPersistFailedWhenRowExists(
  existing: { record_status: string } | null
): boolean {
  return existing != null;
}

export function isAbortError(error: unknown, aborted: boolean): boolean {
  if (aborted) return true;
  if (!error || typeof error !== "object") return false;
  const name = "name" in error ? String(error.name) : "";
  if (name === "AbortError") return true;
  const message = "message" in error ? String(error.message) : "";
  return message.toLowerCase().includes("abort");
}