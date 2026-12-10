// ─── Membresías de médicos ──────────────────────────────────────────────────
// Planes: $5/mes · $30/6 meses · $55/año (promoción).
// Estados según la fecha de vencimiento (paidUntil):
//   active   → hasta paidUntil. Desde 4 días antes se habilita/recomienda renovar.
//   grace    → "En espera / Prórroga": hasta 2 días después de vencer. Sigue en el catálogo.
//   inactive → pasados los 2 días sin pago. Sale del catálogo automáticamente.

export const DAY_MS = 86400000
export const RENEW_WINDOW_DAYS = 4
export const GRACE_DAYS = 2

export const PLANS = [
  { id: 'monthly', label: 'Mensual', price: 5, months: 1, period: '$5 / mes' },
  { id: 'semester', label: 'Semestral', price: 30, months: 6, period: '$30 / 6 meses' },
  { id: 'annual', label: 'Anual', price: 55, months: 12, period: '$55 / año', promo: true },
]

export const planById = (id) => PLANS.find((p) => p.id === id)
export const planLabel = (id) => (id === 'welcome' ? 'Bienvenida' : planById(id)?.label || '—')

export function addMonths(dateMs, months) {
  const d = new Date(dateMs)
  d.setMonth(d.getMonth() + months)
  return d.getTime()
}

export function membershipStatus(doctor, now = Date.now()) {
  const paidUntil = doctor?.membership?.paidUntil
  if (!paidUntil) return { key: 'none', label: 'Sin membresía', color: 'red' }
  const end = new Date(paidUntil).getTime()
  if (now <= end) {
    const daysLeft = Math.ceil((end - now) / DAY_MS)
    return {
      key: 'active',
      label: 'Activa',
      color: 'emerald',
      daysLeft,
      renewWindow: daysLeft <= RENEW_WINDOW_DAYS,
      end,
    }
  }
  const graceEnd = end + GRACE_DAYS * DAY_MS
  if (now <= graceEnd) {
    return {
      key: 'grace',
      label: 'En espera / Prórroga',
      color: 'amber',
      graceLeft: Math.ceil((graceEnd - now) / DAY_MS),
      end,
      graceEnd,
    }
  }
  return { key: 'inactive', label: 'Inactivo', color: 'red', end, graceEnd }
}

// Aprobado por Admin + puesto Activo por el Admin + membresía vigente (activa o en prórroga)
export function inCatalog(doctor, now = Date.now()) {
  if (doctor?.role !== 'doctor' || doctor.approved !== true) return false
  if (doctor.active === false) return false
  const k = membershipStatus(doctor, now).key
  return k === 'active' || k === 'grace'
}

// Estado de pago para la auditoría del Admin
//  Pagado     → vigente y fuera de la ventana de renovación
//  Pendiente  → vigente pero en la ventana de renovación (≤ 4 días) o sin membresía aún
//  En prórroga→ venció hace menos de 2 días
//  Inactivo   → pasaron los 2 días sin pago
export function paymentStatus(doctor, now = Date.now()) {
  const ms = membershipStatus(doctor, now)
  if (ms.key === 'active') {
    return ms.renewWindow
      ? { key: 'pending', label: 'Pendiente', color: 'amber' }
      : { key: 'paid', label: 'Pagado', color: 'emerald' }
  }
  if (ms.key === 'grace') return { key: 'grace', label: 'En prórroga', color: 'amber' }
  if (ms.key === 'inactive') return { key: 'inactive', label: 'Inactivo', color: 'red' }
  return { key: 'pending', label: 'Pendiente', color: 'amber' }
}

// Estado general del médico (lista del Admin)
export function doctorState(doctor, now = Date.now()) {
  if (doctor.registrationStatus === 'pending') return { label: 'Pendiente de aprobación', color: 'amber' }
  if (doctor.approved !== true) return { label: 'Rechazado', color: 'red' }
  if (doctor.active === false) return { label: 'Inactivo (Admin)', color: 'red' }
  const k = membershipStatus(doctor, now).key
  if (k === 'active') return { label: 'Activo', color: 'emerald' }
  if (k === 'grace') return { label: 'En prórroga', color: 'amber' }
  return { label: 'Inactivo', color: 'red' }
}

// Nuevo vencimiento: si aún está vigente suma desde el vencimiento (siguiente periodo)
export function renewedUntil(doctor, planId, now = Date.now()) {
  const plan = planById(planId)
  const current = doctor?.membership?.paidUntil ? new Date(doctor.membership.paidUntil).getTime() : 0
  const base = Math.max(current, now)
  return new Date(addMonths(base, plan.months)).toISOString()
}

// ─── Frecuencia de pago al médico ───────────────────────────────────────────
export const PAYOUT_FREQS = [
  { id: 'weekly', label: 'Semanal', hint: 'Cada lunes' },
  { id: 'biweekly', label: 'Quincenal', hint: 'Días 1 y 15' },
  { id: 'monthly', label: 'Mensual', hint: 'Día 1 de cada mes' },
]

export function nextPayoutDate(freq, now = new Date()) {
  const d = new Date(now)
  d.setHours(12, 0, 0, 0)
  if (freq === 'weekly') {
    const add = ((8 - d.getDay()) % 7) || 7
    d.setDate(d.getDate() + add)
  } else if (freq === 'biweekly') {
    if (d.getDate() < 15) d.setDate(15)
    else d.setMonth(d.getMonth() + 1, 1)
  } else {
    d.setMonth(d.getMonth() + 1, 1)
  }
  return d
}
