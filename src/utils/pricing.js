// ─── Financial rules engine ─────────────────────────────────────────────────
//
// 1. IVA configurable (default 15%) — applied over (base + surcharges).
// 2. App fee: 7% of base B. Doctor receives 93% of base B.
// 3. Night surcharge +$5.00: only if doctor is 24/7 AND modality "A domicilio"
//    AND hour within [22:00, 06:00). Added to subtotal, 100% to doctor.
//    The 7% app fee stays fixed on the base.
// 4. All patient payments enter the company wallet.

export function isNightHour(hour, config) {
  const s = config.nightStart
  const e = config.nightEnd
  // Window crossing midnight: [22, 6) → hour >= 22 || hour < 6
  if (s > e) return hour >= s || hour < e
  // Same-day window
  return hour >= s && hour < e
}

/**
 * Compute all money figures for a booking.
 * @param {Object} p
 * @param {number} p.basePrice  - doctor's base tariff B (USD)
 * @param {string} p.modality    - 'En consulta' | 'A domicilio' | 'Videoconsulta'
 * @param {string} p.time       - 'HH:MM' appointment time
 * @param {boolean} p.doctor24_7 - doctor's 24/7 flag
 * @param {Object} p.config      - app config (ivaPct, appFeePct, nightSurcharge...)
 */
export function computeBookingMoney({ basePrice, modality, time, doctor24_7, config }) {
  const hour = parseInt(time.split(':')[0], 10)
  const eligible =
    doctor24_7 === true &&
    modality === 'A domicilio' &&
    isNightHour(hour, config)

  const nightSurcharge = eligible ? config.nightSurcharge : 0

  // App fee is ALWAYS 7% of the base B, fixed.
  const appFee = +(basePrice * (config.appFeePct / 100)).toFixed(2)
  // Doctor: 93% of base + 100% of night surcharge
  const doctorEarning = +(basePrice * (1 - config.appFeePct / 100) + nightSurcharge).toFixed(2)

  const subtotal = +(basePrice + nightSurcharge).toFixed(2)
  const ivaAmount = +(subtotal * (config.ivaPct / 100)).toFixed(2)
  const total = +(subtotal + ivaAmount).toFixed(2)

  return {
    basePrice: +basePrice.toFixed(2),
    nightSurcharge: +nightSurcharge.toFixed(2),
    subtotal,
    ivaPct: config.ivaPct,
    ivaAmount,
    total,
    appFee,
    doctorEarning,
    companyGross: total, // everything the patient pays enters the company
    nightEligible: eligible,
  }
}

export const usd = (n) =>
  new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(n || 0)

export const fmtDate = (iso) =>
  new Date(iso + (iso.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
