import React, { useMemo, useState } from 'react'
import { Search, TrendingUp, CreditCard, Banknote, ShieldCheck, History, Receipt, Percent, Wallet as WalletIcon } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { usd, fmtDate } from '../utils/pricing'
import { membershipStatus, planLabel, PAYOUT_FREQS } from '../utils/membership'
import { pendingPayout } from '../utils/payouts'
import InvoiceButtons from '../components/InvoiceButtons'
import { Card, Badge, StatusBadge, Input, EmptyState, DoctorAvatar } from '../components/ui'

const r2 = (n) => +n.toFixed(2)
const doctorsOf = (state) => Object.values(state.users).filter((u) => u.role === 'doctor')
const tsOf = (b) => new Date(b.completedAt || b.date + 'T12:00:00').getTime()
const monthKey = (iso) => String(iso).slice(0, 7)
const monthLabel = (key) => {
  const [y, m] = key.split('-').map(Number)
  const s = new Date(y, m - 1, 1).toLocaleDateString('es-EC', { month: 'long', year: 'numeric' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function Mini({ label, v, tone = '' }) {
  return (
    <div className="bg-slate-50 rounded-xl py-1.5 px-2 min-w-0 text-center">
      <p className="text-[10px] text-slate-400 font-bold uppercase leading-tight">{label}</p>
      <p className={`text-xs font-bold break-words ${tone || 'text-slate-700'}`}>{v}</p>
    </div>
  )
}

function Stat({ icon: Icon, label, value, sub, tone = 'bg-primary', testId }) {
  return (
    <Card className="p-3.5 sm:p-4 flex items-center gap-3">
      <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center shrink-0 text-white ${tone}`}><Icon size={20} /></div>
      <div className="min-w-0">
        <p className="text-[10px] sm:text-[11px] text-slate-400 font-semibold uppercase leading-tight">{label}</p>
        <p data-testid={testId} className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">{value}</p>
        {sub && <p className="text-[11px] text-slate-400 leading-tight">{sub}</p>}
      </div>
    </Card>
  )
}

const SECTIONS = [
  ['income', 'Ingresos'],
  ['tx', 'Transacciones'],
  ['memb', 'Membresías'],
  ['verif', 'Verificaciones y cambios'],
  ['pay', 'Liquidaciones'],
]

export default function AdminReports() {
  const [sec, setSec] = useState('income')
  return (
    <div className="space-y-4">
      <Card className="p-4">
        <h2 className="font-bold text-sm text-slate-800">Auditoría y reportes</h2>
        <p className="text-xs text-slate-500 mt-1">Detalle de transacciones, ingresos, membresías, historial de verificaciones y liquidaciones a médicos.</p>
        <div className="flex flex-wrap gap-2 mt-3">
          {SECTIONS.map(([k, l]) => (
            <button
              key={k}
              data-sec={k}
              onClick={() => setSec(k)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border-2 transition ${sec === k ? 'border-primary bg-primary-light text-primary' : 'border-slate-200 text-slate-500'}`}
            >
              {l}
            </button>
          ))}
        </div>
      </Card>
      {sec === 'income' && <Income />}
      {sec === 'tx' && <Transactions />}
      {sec === 'memb' && <MembershipStatusReport />}
      {sec === 'verif' && <VerificationsReport />}
      {sec === 'pay' && <PayoutsReport />}
    </div>
  )
}

/* ─────────────────────────── Ingresos ─────────────────────────── */
function Income() {
  const { state } = useApp()
  const completed = state.bookings.filter((b) => b.status === 'completed')
  const payments = state.membershipPayments || []
  const app = r2(completed.reduce((s, b) => s + b.appFee, 0))
  const memb = r2(payments.reduce((s, p) => s + p.amount, 0))
  const iva = r2(completed.reduce((s, b) => s + b.ivaAmount, 0))
  const gross = r2(completed.reduce((s, b) => s + b.total, 0))
  const night = r2(completed.reduce((s, b) => s + (b.nightSurcharge || 0), 0))
  const paidOut = r2((state.payouts || []).reduce((s, p) => s + p.amount, 0))
  const owed = r2(doctorsOf(state).reduce((s, d) => s + pendingPayout(state.bookings, d.id).amount, 0))

  // IVA por tarifa aplicada
  const byRate = {}
  completed.forEach((b) => {
    byRate[b.ivaPct] = byRate[b.ivaPct] || { n: 0, iva: 0, base: 0 }
    byRate[b.ivaPct].n += 1
    byRate[b.ivaPct].iva += b.ivaAmount
    byRate[b.ivaPct].base += b.subtotal
  })

  // Desglose mensual
  const months = {}
  const m = (k) => (months[k] = months[k] || { n: 0, app: 0, memb: 0, iva: 0 })
  completed.forEach((b) => { const x = m(monthKey(new Date(tsOf(b)).toISOString())); x.n += 1; x.app += b.appFee; x.iva += b.ivaAmount })
  payments.forEach((p) => { m(monthKey(p.date)).memb += p.amount })
  const rows = Object.entries(months).sort((a, b) => b[0].localeCompare(a[0]))

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <Stat icon={TrendingUp} tone="bg-primary" testId="rep-app" label="7% por uso de la app" value={usd(app)} sub={`${completed.length} citas completadas`} />
        <Stat icon={CreditCard} tone="bg-amber2" testId="rep-memb" label="Membresías de médicos" value={usd(memb)} sub={`${payments.length} pagos`} />
        <Card className="p-3.5 sm:p-4 flex items-center gap-3 bg-gradient-to-br from-emerald2 to-emerald-600 text-white border-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-white/20 flex items-center justify-center shrink-0"><WalletIcon size={20} /></div>
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] text-white/80 font-semibold uppercase leading-tight">Total ingresos de la empresa</p>
            <p data-testid="rep-total" className="text-lg sm:text-2xl font-bold leading-snug">{usd(r2(app + memb))}</p>
            <p className="text-[11px] text-white/80">7% app + membresías</p>
          </div>
        </Card>
        <Stat icon={Percent} tone="bg-slate-700" testId="rep-iva" label="IVA aplicado (por declarar)" value={usd(iva)} sub="No es ganancia de la empresa" />
        <Stat icon={Receipt} tone="bg-slate-800" label="Cobrado a pacientes" value={usd(gross)} sub={`Incluye ${usd(night)} de recargos nocturnos`} />
        <Stat icon={Banknote} tone="bg-emerald2" label="Médicos: pagado / por pagar" value={`${usd(paidOut)} / ${usd(owed)}`} sub="Liquidaciones realizadas / pendientes" />
      </div>

      <Card className="p-4">
        <h3 className="font-bold text-sm text-slate-800 mb-3">IVA aplicado por tarifa</h3>
        {Object.keys(byRate).length === 0 && <p className="text-xs text-slate-400">Sin citas completadas.</p>}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {Object.entries(byRate).map(([rate, x]) => (
            <div key={rate} className="bg-slate-50 rounded-xl px-3 py-2.5 flex items-center justify-between gap-3 text-xs">
              <span className="font-bold text-slate-700">IVA {rate}% · {x.n} cita(s)</span>
              <span className="font-bold text-primary">{usd(r2(x.iva))}</span>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-400 mt-2">Cada factura conserva el IVA vigente al momento de su emisión; cambiar el IVA no altera facturas ya emitidas.</p>
      </Card>

      <Card className="p-4">
        <h3 className="font-bold text-sm text-slate-800 mb-3">Desglose mensual de ingresos</h3>
        <div className="md:hidden grid grid-cols-1 sm:grid-cols-2 gap-2">
          {rows.map(([k, x]) => (
            <div key={k} className="border border-slate-200 rounded-2xl p-3 space-y-2">
              <p className="text-sm font-bold text-slate-800">{monthLabel(k)}</p>
              <div className="grid grid-cols-2 gap-1.5">
                <Mini label="Citas" v={x.n} />
                <Mini label="7% app" v={usd(r2(x.app))} />
                <Mini label="Membresías" v={usd(r2(x.memb))} />
                <Mini label="IVA" v={usd(r2(x.iva))} />
              </div>
              <p className="text-xs text-slate-500">Ingreso empresa: <b className="text-emerald-600">{usd(r2(x.app + x.memb))}</b></p>
            </div>
          ))}
        </div>
        <div className="hidden md:block">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-slate-400 uppercase text-[10px] border-b">
                <th className="text-left py-2 px-2">Mes</th>
                <th className="text-right py-2 px-2">Citas</th>
                <th className="text-right py-2 px-2">7% app</th>
                <th className="text-right py-2 px-2">Membresías</th>
                <th className="text-right py-2 px-2">Ingreso empresa</th>
                <th className="text-right py-2 px-2">IVA aplicado</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([k, x]) => (
                <tr key={k} className="border-b border-slate-100 text-slate-600">
                  <td className="py-2 px-2 font-semibold">{monthLabel(k)}</td>
                  <td className="py-2 px-2 text-right">{x.n}</td>
                  <td className="py-2 px-2 text-right">{usd(r2(x.app))}</td>
                  <td className="py-2 px-2 text-right">{usd(r2(x.memb))}</td>
                  <td className="py-2 px-2 text-right font-bold text-emerald-600">{usd(r2(x.app + x.memb))}</td>
                  <td className="py-2 px-2 text-right text-slate-500">{usd(r2(x.iva))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

/* ─────────────────────────── Transacciones ─────────────────────────── */
const TX_FILTERS = [
  ['all', 'Todas'],
  ['completed', 'Completadas'],
  ['active', 'En curso'],
  ['pending', 'Pendientes'],
  ['cancelled', 'Canceladas'],
]

function Transactions() {
  const { state } = useApp()
  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')

  const rows = useMemo(
    () =>
      state.bookings
        .filter((b) => {
          if (filter === 'completed') return b.status === 'completed'
          if (filter === 'active') return ['confirmed', 'in_progress'].includes(b.status)
          if (filter === 'pending') return b.status === 'pending'
          if (filter === 'cancelled') return b.status === 'cancelled'
          return true
        })
        .filter((b) => {
          const t = q.trim().toLowerCase()
          if (!t) return true
          const hay = [b.invoiceNo, b.patientName, state.users[b.patientId]?.name, state.users[b.doctorId]?.name].join(' ').toLowerCase()
          return hay.includes(t)
        })
        .sort((a, b) => tsOf(b) - tsOf(a)),
    [state.bookings, state.users, filter, q]
  )
  const live = rows.filter((b) => b.status !== 'cancelled')
  const sum = (fn) => r2(live.reduce((s, b) => s + fn(b), 0))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {TX_FILTERS.map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border-2 transition ${filter === k ? 'border-primary bg-primary-light text-primary' : 'border-slate-200 text-slate-500'}`}>
            {l}
          </button>
        ))}
        <div className="ml-auto w-full sm:w-64"><Input icon={Search} placeholder="Factura, paciente o médico…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <Mini label="Transacciones" v={rows.length} />
        <Mini label="Cobrado total" v={usd(sum((b) => b.total))} tone="text-primary" />
        <Mini label="IVA aplicado" v={usd(sum((b) => b.ivaAmount))} />
        <Mini label="7% app" v={usd(sum((b) => b.appFee))} tone="text-emerald-600" />
      </div>

      {rows.length === 0 && <EmptyState icon={Receipt} title="Sin transacciones" subtitle="Cambia el filtro o la búsqueda." />}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 items-start">
        {rows.map((b) => {
          const titular = state.users[b.patientId]
          const doc = state.users[b.doctorId]
          const pay = b.paymentMethod === 'transfer' ? `Transferencia${b.voucherRef ? ` · ${b.voucherRef}` : ''}` : b.paymentMethod === 'wallet' ? 'Monedero' : 'Tarjeta'
          return (
            <Card key={b.id} data-testid="tx-card" className="p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-800">{b.invoiceNo}</p>
                  <p className="text-[11px] text-slate-400">{fmtDate(b.completedAt || b.date)} · {b.time}</p>
                </div>
                <StatusBadge status={b.status} />
              </div>
              <div className="text-xs text-slate-600 space-y-0.5">
                <p><b>Titular:</b> {titular?.name}</p>
                <p><b>Paciente:</b> {String(b.patientName || '').replace(/\s*\([^)]*\)\s*/g, '')}{b.relation ? ` (${b.relation})` : ''}</p>
                <p><b>Médico:</b> {doc?.name} · {doc?.specialty}</p>
                <p className="text-slate-500">{b.modality} · {pay}</p>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <Mini label="Base" v={usd(b.basePrice)} />
                <Mini label="Noct." v={b.nightSurcharge > 0 ? `+${usd(b.nightSurcharge)}` : '—'} tone={b.nightSurcharge > 0 ? 'text-amber-600' : ''} />
                <Mini label={`IVA ${b.ivaPct}%`} v={usd(b.ivaAmount)} />
                <Mini label="7% app" v={usd(b.appFee)} tone="text-emerald-600" />
                <Mini label="93% médico" v={usd(b.doctorEarning - (b.nightSurcharge || 0))} />
                <Mini label="Total" v={usd(b.total)} tone="text-primary" />
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {b.status === 'completed' ? (
                  b.settled ? <Badge color="emerald">Liquidada al médico · {fmtDate(b.settledAt)}</Badge> : <Badge color="amber">Por liquidar al médico</Badge>
                ) : (
                  <Badge color="slate">Sin liquidar (cita no completada)</Badge>
                )}
              </div>
              {b.status !== 'cancelled' && <InvoiceButtons booking={b} compact />}
            </Card>
          )
        })}
      </div>
    </div>
  )
}

/* ─────────────────────────── Estado de membresías ─────────────────────────── */
const MS_FILTERS = [
  ['all', 'Todos'],
  ['active', 'Vigente'],
  ['grace', 'En prórroga'],
  ['inactive', 'Inactivo'],
]

function MembershipStatusReport() {
  const { state } = useApp()
  const [filter, setFilter] = useState('all')
  const docs = doctorsOf(state).filter((d) => d.approved === true)
  const key = (d) => { const k = membershipStatus(d).key; return k === 'none' ? 'inactive' : k }
  const list = docs.filter((d) => filter === 'all' || key(d) === filter)
  const count = (k) => docs.filter((d) => k === 'all' || key(d) === k).length
  const payments = state.membershipPayments || []

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {MS_FILTERS.map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border-2 transition ${filter === k ? 'border-primary bg-primary-light text-primary' : 'border-slate-200 text-slate-500'}`}>
            {l} · {count(k)}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-start">
        {list.map((d) => {
          const ms = membershipStatus(d)
          const mine = payments.filter((p) => p.doctorId === d.id).sort((a, b) => b.date.localeCompare(a.date))
          const label = ms.key === 'active' ? 'Vigente' : ms.key === 'grace' ? 'En prórroga' : 'Inactivo'
          const color = ms.key === 'active' ? 'emerald' : ms.key === 'grace' ? 'amber' : 'red'
          return (
            <Card key={d.id} data-testid="memb-card" className="p-3.5 space-y-2.5">
              <div className="flex items-center gap-3">
                <DoctorAvatar src={d.avatar} size={40} online={d.active !== false} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sm text-slate-800 leading-snug break-words">{d.name}</p>
                  <p className="text-xs text-slate-500">{d.specialty}</p>
                </div>
                <Badge color={color}>{label}</Badge>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <Mini label="Plan" v={planLabel(d.membership?.plan)} />
                <Mini label="Vence" v={d.membership?.paidUntil ? fmtDate(d.membership.paidUntil) : '—'} />
                <Mini label={ms.key === 'grace' ? 'Prórroga' : 'Días'} v={ms.key === 'active' ? `${ms.daysLeft} d` : ms.key === 'grace' ? `${ms.graceLeft} d` : '—'} />
              </div>
              <p className="text-[11px] text-slate-500">
                {mine.length} pago(s) · total {usd(r2(mine.reduce((s, p) => s + p.amount, 0)))}
                {mine[0] ? ` · último ${fmtDate(mine[0].date)} (${mine[0].method === 'card' ? 'tarjeta' : 'transferencia'})` : ''}
              </p>
              <p className="text-[11px] font-semibold">
                Cuenta: <span className={d.active === false ? 'text-red-500' : 'text-emerald-600'}>{d.active === false ? 'Inactiva (Admin)' : 'Activa'}</span>
              </p>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

/* ─────────────────────────── Verificaciones y cambios ─────────────────────────── */
function VerificationsReport() {
  const { state } = useApp()
  const reviews = [...(state.reviewLog || [])].sort((a, b) => b.date.localeCompare(a.date))
  const changes = [...(state.activityLog || [])].sort((a, b) => b.date.localeCompare(a.date))
  const approved = reviews.filter((r) => r.decision === 'approved').length
  const rejected = reviews.length - approved
  const pending = doctorsOf(state).filter((d) => d.registrationStatus === 'pending').length

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        <Mini label="Aprobados" v={approved} tone="text-emerald-600" />
        <Mini label="Rechazados" v={rejected} tone="text-red-500" />
        <Mini label="Pendientes" v={pending} tone="text-amber-600" />
      </div>
      <Card className="p-4">
        <h3 className="font-bold text-sm text-slate-800 mb-3 flex items-center gap-2"><ShieldCheck size={15} className="text-primary" /> Historial de verificación de médicos</h3>
        <p className="text-[11px] text-slate-400 mb-3">Decisiones tomadas por el Verificador Médico (solo lectura).</p>
        {reviews.length === 0 && <p className="text-xs text-slate-400">Sin revisiones registradas.</p>}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
          {reviews.map((r) => {
            const d = state.users[r.doctorId]
            return (
              <div key={r.id} data-testid="review-entry" className="bg-slate-50 rounded-xl px-3 py-2.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-700 break-words min-w-0">{d?.name}</p>
                  <Badge color={r.decision === 'approved' ? 'emerald' : 'red'}>{r.decision === 'approved' ? 'Aprobado' : 'Rechazado'}</Badge>
                </div>
                <p className="text-[11px] text-slate-400">{fmtDate(r.date)} · por {r.by}</p>
                {r.note && <p className="text-xs text-slate-600"><b>Observación:</b> {r.note}</p>}
              </div>
            )
          })}
        </div>
      </Card>
      <Card className="p-4">
        <h3 className="font-bold text-sm text-slate-800 mb-3 flex items-center gap-2"><History size={15} className="text-primary" /> Cambios de estado Activo / Inactivo</h3>
        {changes.length === 0 && <p className="text-xs text-slate-400">Aún no se han cambiado estados de médicos.</p>}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
          {changes.map((c) => (
            <div key={c.id} data-testid="change-entry" className="bg-slate-50 rounded-xl px-3 py-2.5 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="font-bold text-slate-700 break-words">{state.users[c.doctorId]?.name}</p>
                <p className="text-[11px] text-slate-400">{fmtDate(c.date)} · por {c.by}</p>
              </div>
              <Badge color={c.to ? 'emerald' : 'red'}>{c.to ? 'Puesto Activo' : 'Puesto Inactivo'}</Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

/* ─────────────────────────── Liquidaciones realizadas ─────────────────────────── */
function PayoutsReport() {
  const { state } = useApp()
  const [q, setQ] = useState('')
  const payouts = [...(state.payouts || [])]
    .filter((p) => (state.users[p.doctorId]?.name || '').toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date))
  const perDoctor = doctorsOf(state)
    .filter((d) => d.approved === true)
    .map((d) => {
      const mine = (state.payouts || []).filter((p) => p.doctorId === d.id)
      return { d, n: mine.length, paid: r2(mine.reduce((s, p) => s + p.amount, 0)), owed: pendingPayout(state.bookings, d.id).amount, last: mine.sort((a, b) => b.date.localeCompare(a.date))[0] }
    })
    .filter((x) => x.n > 0 || x.owed > 0)
    .filter((x) => x.d.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.paid + b.owed - (a.paid + a.owed))
  const freq = (id) => PAYOUT_FREQS.find((f) => f.id === id)?.label || '—'

  return (
    <div className="space-y-4">
      <div className="w-full sm:w-72"><Input icon={Search} placeholder="Buscar médico…" value={q} onChange={(e) => setQ(e.target.value)} /></div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-start">
        {perDoctor.map(({ d, n, paid, owed, last }) => (
          <Card key={d.id} data-testid="payout-summary" className="p-3.5 space-y-2.5">
            <div className="flex items-center gap-3">
              <DoctorAvatar src={d.avatar} size={40} />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sm text-slate-800 leading-snug break-words">{d.name}</p>
                <p className="text-xs text-slate-500">{d.specialty}</p>
              </div>
              <Badge color="primary">{freq(d.payoutFrequency || 'monthly')}</Badge>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <Mini label="Liquidado" v={usd(paid)} tone="text-emerald-600" />
              <Mini label="Por pagar" v={usd(owed)} tone={owed > 0 ? 'text-amber-600' : ''} />
              <Mini label="Pagos" v={n} />
            </div>
            <p className="text-[11px] text-slate-400">{last ? `Última liquidación: ${fmtDate(last.date)} · ${usd(last.amount)}` : 'Sin liquidaciones realizadas'}</p>
          </Card>
        ))}
      </div>

      <Card className="p-4">
        <h3 className="font-bold text-sm text-slate-800 mb-3">Registro de liquidaciones realizadas</h3>
        {payouts.length === 0 && <p className="text-xs text-slate-400">Aún no se han marcado liquidaciones. Hazlo desde "Pagos a médicos".</p>}
        <div className="md:hidden grid grid-cols-1 sm:grid-cols-2 gap-2">
          {payouts.map((p) => (
            <div key={p.id} className="border border-slate-200 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-800 break-words min-w-0">{state.users[p.doctorId]?.name}</p>
                <span className="text-xs text-slate-400 shrink-0">{fmtDate(p.date)}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <Mini label="93% base" v={usd(p.base)} />
                <Mini label="+$5 noct." v={p.night > 0 ? `+${usd(p.night)}` : '—'} />
                <Mini label="Total" v={usd(p.amount)} tone="text-emerald-600" />
              </div>
              <p className="text-[11px] text-slate-400">{freq(p.frequency)} · {p.count} atención(es)</p>
            </div>
          ))}
        </div>
        {payouts.length > 0 && (
          <div className="hidden md:block">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-slate-400 uppercase text-[10px] border-b">
                  <th className="text-left py-2 px-2">Fecha</th>
                  <th className="text-left py-2 px-2">Médico</th>
                  <th className="text-left py-2 px-2">Frecuencia</th>
                  <th className="text-right py-2 px-2">Atenc.</th>
                  <th className="text-right py-2 px-2">93% base</th>
                  <th className="text-right py-2 px-2">+$5 nocturno</th>
                  <th className="text-right py-2 px-2">Total pagado</th>
                </tr>
              </thead>
              <tbody>
                {payouts.map((p) => (
                  <tr key={p.id} data-testid="payout-log-row" className="border-b border-slate-100 text-slate-600">
                    <td className="py-2 px-2 whitespace-nowrap">{fmtDate(p.date)}</td>
                    <td className="py-2 px-2 font-semibold">{state.users[p.doctorId]?.name}</td>
                    <td className="py-2 px-2">{freq(p.frequency)}</td>
                    <td className="py-2 px-2 text-right">{p.count}</td>
                    <td className="py-2 px-2 text-right">{usd(p.base)}</td>
                    <td className="py-2 px-2 text-right text-amber-600">{p.night > 0 ? `+${usd(p.night)}` : '—'}</td>
                    <td className="py-2 px-2 text-right font-bold text-emerald-600">{usd(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
