// ─── Liquidaciones a médicos ────────────────────────────────────────────────
// Lo que la empresa debe a un médico = suma de su ganancia (93% de la base,
// más el recargo nocturno de +$5 cuando aplicó) en citas completadas aún no liquidadas.

const r2 = (n) => +n.toFixed(2)

export function pendingPayout(bookings, doctorId) {
  const list = bookings.filter((b) => b.doctorId === doctorId && b.status === 'completed' && !b.settled)
  const amount = r2(list.reduce((s, b) => s + b.doctorEarning, 0))
  const night = r2(list.reduce((s, b) => s + (b.nightSurcharge || 0), 0))
  return { list, count: list.length, amount, night, base: r2(amount - night) }
}
