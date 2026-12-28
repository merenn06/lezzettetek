/**
 * Ayşe Teyze'nin Pazarı satışa açık mı? Yalnızca "true" değeri açar.
 * NEXT_PUBLIC_ değişkeni derlemeye gömülür; değiştirince yeniden build gerekir.
 */
export function isManavEnabled(): boolean {
  return process.env.NEXT_PUBLIC_MANAV_ENABLED?.trim() === 'true';
}
