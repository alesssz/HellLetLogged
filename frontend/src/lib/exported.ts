const keyOf = (userId: string) => `hell-let-logged-exported-${userId}`

/** The last match the player's workbook has, as far as this browser knows. */
export function lastExported(userId: string): number {
  return Number(localStorage.getItem(keyOf(userId)))
}

export function markExported(userId: string, match: number): void {
  localStorage.setItem(keyOf(userId), String(Math.max(match, lastExported(userId))))
}
