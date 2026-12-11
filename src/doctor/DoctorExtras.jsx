import React, { useMemo, useState } from 'react'
import { ClipboardList, Stethoscope, Lock, FileText, ArrowDownUp, Moon, Receipt, AlertCircle } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { usd, fmtDate } from '../utils/pricing'
import { PAYOUT_FREQS, nextPayoutDate } from '../utils/membership'
import { Card, Badge, Modal } from '../components/ui'

/* ─── Helpers compartidos ─── */
export const cleanName = (n = '') => n.replace(/\s*\([^)]*\)\s*/g, '').trim()
export const relationOf = (b, titularName) =>
  b.relation ||
  b.patientName?.match(/\(([^)]+)\)/)?.[1] ||
  (cleanName(b.patientName) === titularName ? 'Yo mismo' : '—')

const ts = (b) => new Date(b.completedAt || b.date + 'T12:00:00').getTime()
const monthLabel = (t) => {
  const s = new Date(t).toLocaleDateString('es-EC', { month: 'long', year: 'numeric' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}
const r2 = (n) => +n.toFixed(2)

/* ═══════════════════════════════════════════════════════════════════════════
 * Historia clínica completa del paciente (todas las atenciones de la plataforma,
 * incluidas las de otros médicos), en línea de tiempo cronológica.
 * ═══════════════════════════════════════════════════════════════════════════ */
export function ClinicalHistoryModal({ patientId, focusName, currentBooking, onClose }) {
  const { state, currentUser } = useApp()
  const titular = state.users[patientId]
  const all = useMemo(
    () => state.bookings.filter((b) => b.patientId === patientId && b.status === 'completed'),
    [state.bookings, patientId]
  )
  const people = useMemo(() => {
    const m = new Map()
    all.forEach((b) => {
      const n = cleanName(b.patientName)
      if (!m.has(n)) m.set(n, relationOf(b, titular?.name))
    })
    return [...m.entries()]
  }, [all, titular])

  const [who, setWho] = useState(focusName && people.some(([n]) => n === focusName) ? focusName : 'all')
  const [order, setOrder] = useState('desc')

  const entries = all
    .filter((b) => who === 'all' || cleanName(b.patientName) === who)
    .sort((a, b) => (order === 'desc' ? ts(b) - ts(a) : ts(a) - ts(b)))

  const groups = []
  entries.forEach((b) => {
    const label = monthLabel(ts(b))
    const last = groups[groups.length - 1]
    if (last && last.label === label) last.items.push(b)
    else groups.push({ label, items: [b] })
  })

  // Alergias / datos base (titular y familiares conocidos)
  const known = (name) => {
    if (cleanName(titular?.name) === name) return { blood: titular?.bloodType, allergies: titular?.allergies }
    const f = (titular?.family || []).find((x) => cleanName(x.name) === name)
    return f ? { blood: f.bloodType, allergies: f.allergies } : null
  }
  const otherDoctors = new Set(all.filter((b) => b.doctorId !== currentUser.id).map((b) => b.doctorId)).size

  return (
    <Modal open onClose={onClose} wide title={`Historia clínica · ${titular?.name || ''}`}>
      <div className="space-y-4">
        <div className="flex items-start gap-2 bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-500">
          <Lock size={13} className="shrink-0 mt-0.5" />
          <span>Información clínica confidencial. Úsala solo para la atención de este paciente. Incluye atenciones de {otherDoctors > 0 ? `${otherDoctors} otro(s) médico(s) y ` : ''}tus propias consultas.</span>
        </div>

        {currentBooking && (
          <div className="bg-primary-light/60 border border-primary/20 rounded-xl p-3 text-xs">
            <p className="text-[10px] font-bold text-primary uppercase">Cita actual</p>
            <p className="font-semibold text-slate-700 mt-0.5">{cleanName(currentBooking.patientName)} · {currentBooking.reason}</p>
          </div>
        )}

        {/* Filtro por persona + orden */}
        <div className="flex flex-wrap items-center gap-2">
          {[['all', 'Todos'], ...people.map(([n, rel]) => [n, `${n.split(' ')[0]} · ${rel}`])].map(([k, label]) => (
            <button
              key={k}
              onClick={() => setWho(k)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border-2 transition ${who === k ? 'border-primary bg-primary-light text-primary' : 'border-slate-200 text-slate-500'}`}
            >
              {label}
            </button>
          ))}
          <button
            onClick={() => setOrder(order === 'desc' ? 'asc' : 'desc')}
            className="ml-auto flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-primary"
          >
            <ArrowDownUp size={13} /> {order === 'desc' ? 'Más recientes primero' : 'Más antiguas primero'}
          </button>
        </div>

        {/* Alergias y datos */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {people
            .filter(([n]) => who === 'all' || n === who)
            .map(([n, rel]) => {
              const k = known(n)
              return (
                <div key={n} className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-xs">
                  <p className="font-bold text-slate-700 flex items-center gap-1.5"><AlertCircle size={12} className="text-amber-600" /> {n} <Badge color="primary">{rel}</Badge></p>
                  <p className="text-slate-600 mt-1">Alergias: <b>{k?.allergies || 'No registradas'}</b>{k?.blood ? ` · Sangre ${k.blood}` : ''}</p>
                </div>
              )
            })}
        </div>

        {/* Línea de tiempo */}
        {groups.length === 0 && <p className="text-sm text-slate-400 text-center py-6">Este paciente aún no tiene atenciones completadas.</p>}
        <div data-testid="timeline" className="space-y-4">
          {groups.map((g) => (
            <div key={g.label}>
              <p className="text-[11px] font-bold text-slate-400 uppercase mb-2">{g.label}</p>
              <div className="space-y-3">
                {g.items.map((b) => {
                  const d = state.users[b.doctorId]
                  const mine = b.doctorId === currentUser.id
                  return (
                    <div key={b.id} data-testid="history-entry" className="relative pl-5 border-l-2 border-primary/25 ml-1.5">
                      <span className="absolute -left-[7px] top-2 w-3 h-3 rounded-full bg-primary ring-4 ring-white" />
                      <Card className="p-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <p className="text-xs font-bold text-slate-800">{fmtDate(b.completedAt || b.date)} · {b.modality}</p>
                          <Badge color={mine ? 'emerald' : 'amber'}>{mine ? 'Tu atención' : 'Otro médico'}</Badge>
                        </div>
                        <p className="text-xs text-slate-600 flex items-center gap-1.5 flex-wrap">
                          <b>{cleanName(b.patientName)}</b> <Badge color="primary">{relationOf(b, titular?.name)}</Badge>
                          {b.age ? <span className="text-slate-400">{b.age} años</span> : null}
                        </p>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1"><Stethoscope size={11} /> {d?.name} · {d?.specialty}</p>
                        <p className="text-xs text-slate-600"><b>Síntomas:</b> {b.reason}</p>
                        {b.diagnosis && <p className="text-xs text-slate-600"><b>Diagnóstico:</b> {b.diagnosis}</p>}
                        {b.prescription && <p className="text-xs text-slate-600"><b>Prescripción:</b> {b.prescription}</p>}
                        {b.clinicalNotes && (
                          <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2"><b>Notas clínicas:</b> {b.clinicalNotes}</p>
                        )}
                        {(b.certificate || b.certificateStatus === 'signed') && (
                          <Badge color="emerald"><FileText size={10} /> Certificado emitido</Badge>
                        )}
                      </Card>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  )
}

export function HistoryButtonLabel() {
  return <><ClipboardList size={14} /> Historia clínica completa</>
}

/* ═══════════════════════════════════════════════════════════════════════════
 * Reporte detallado del médico: desglose por atención + estado de cobro
 * ═══════════════════════════════════════════════════════════════════════════ */
function Mini({ label, v, tone = '' }) {
  return (
    <div className="bg-slate-50 rounded-xl py-1.5 px-2 min-w-0 text-center">
      <p className="text-[10px] text-slate-400 font-bold uppercase leading-tight">{label}</p>
      <p className={`text-xs font-bold break-words ${tone || 'text-slate-700'}`}>{v}</p>
    </div>
  )
}

export function DoctorReport() {
  const { state, currentUser } = useApp()
  const [period, setPeriod] = useState('month')
  const freq = PAYOUT_FREQS.find((f) => f.id === (currentUser.payoutFrequency || 'monthly'))
  const next = nextPayoutDate(freq.id)

  const now = new Date()
  const key = `${now.getFullYear()}-${now.getMonth()}`
  const mine = state.bookings
    .filter((b) => b.doctorId === currentUser.id && b.status === 'completed')
    .sort((a, b) => ts(b) - ts(a))
  const rows = mine.filter((b) => {
    if (period === 'all') return true
    const d = new Date(ts(b))
    return `${d.getFullYear()}-${d.getMonth()}` === key
  })

  const sum = (fn, list = rows) => r2(list.reduce((s, b) => s + fn(b), 0))
  const base = sum((b) => b.basePrice)
  const night = sum((b) => b.nightSurcharge || 0)
  const app = sum((b) => b.appFee)
  const share = sum((b) => b.doctorEarning - (b.nightSurcharge || 0)) // 93% de la base
  const total = sum((b) => b.doctorEarning)
  const settled = sum((b) => (b.settled ? b.doctorEarning : 0))
  const pending = r2(total - settled)

  const status = (b) =>
    b.settled
      ? { label: `Liquidado ${fmtDate(b.settledAt)}`, color: 'emerald' }
      : { label: `Pendiente · ${freq.label.toLowerCase()} · ${fmtDate(next.toISOString())}`, color: 'amber' }

  return (
    <Card className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2"><Receipt size={15} className="text-primary" /> Reporte detallado de atenciones</h3>
        <div className="flex gap-1.5">
          {[['month', 'Este mes'], ['all', 'Todo el historial']].map(([k, l]) => (
            <button key={k} onClick={() => setPeriod(k)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border-2 transition ${period === k ? 'border-primary bg-primary-light text-primary' : 'border-slate-200 text-slate-500'}`}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* Totales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <Mini label="Atenciones" v={rows.length} />
        <Mini label="Tarifa base" v={usd(base)} />
        <Mini label="Recargos nocturnos" v={usd(night)} tone="text-amber-600" />
        <Mini label="Comisión app 7%" v={usd(app)} />
        <Mini label="Tu 93% de la base" v={usd(share)} />
        <Mini label="Total acumulado" v={usd(total)} tone="text-primary" />
        <Mini label="Liquidado" v={usd(settled)} tone="text-emerald-600" />
        <Mini label="Pendiente de cobro" v={usd(pending)} tone="text-amber-600" />
      </div>
      <p className="text-[11px] text-slate-400">
        Frecuencia de pago: <b>{freq.label}</b> ({freq.hint.toLowerCase()}) · próximo pago <b>{fmtDate(next.toISOString())}</b>.
        Tu ganancia por atención = 93% de la tarifa base + recargo nocturno (+$5, 100% tuyo).
      </p>

      {rows.length === 0 && <p className="text-sm text-slate-400 text-center py-4" data-testid="report-empty">Sin atenciones completadas en este periodo.</p>}

      {/* Tarjetas (móvil y tablet) */}
      <div className="xl:hidden grid grid-cols-1 sm:grid-cols-2 gap-3">
        {rows.map((b) => {
          const st = status(b)
          const titular = state.users[b.patientId]
          return (
            <div key={b.id} data-testid="report-card" className="border border-slate-200 rounded-2xl p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">{fmtDate(b.completedAt || b.date)}</span>
                <span className="text-[10px] font-mono text-slate-400">{b.invoiceNo}</span>
              </div>
              <p className="text-xs text-slate-600 flex items-center gap-1.5 flex-wrap">
                <b>{cleanName(b.patientName)}</b> <Badge color="primary">{relationOf(b, titular?.name)}</Badge> <span className="text-slate-400">{b.modality}</span>
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                <Mini label="Base" v={usd(b.basePrice)} />
                <Mini label="Noct." v={b.nightSurcharge > 0 ? `+${usd(b.nightSurcharge)}` : '—'} tone={b.nightSurcharge > 0 ? 'text-amber-600' : ''} />
                <Mini label="7% app" v={usd(b.appFee)} />
                <Mini label="93% tuyo" v={usd(b.doctorEarning - (b.nightSurcharge || 0))} />
                <Mini label="Total" v={usd(b.doctorEarning)} tone="text-primary" />
              </div>
              <Badge color={st.color}>{st.label}</Badge>
            </div>
          )
        })}
      </div>

      {/* Tabla (escritorio ancho) */}
      {rows.length > 0 && (
        <div className="hidden xl:block">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-slate-400 uppercase text-[10px] border-b">
                <th className="text-left py-2 px-2">Fecha</th>
                <th className="text-left py-2 px-2">Paciente / parentesco</th>
                <th className="text-left py-2 px-2">Modalidad</th>
                <th className="text-right py-2 px-2">Base</th>
                <th className="text-right py-2 px-2">Noct.</th>
                <th className="text-right py-2 px-2">7% app</th>
                <th className="text-right py-2 px-2">93% tuyo</th>
                <th className="text-right py-2 px-2">Total</th>
                <th className="text-left py-2 px-2">Estado de cobro</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => {
                const st = status(b)
                const titular = state.users[b.patientId]
                return (
                  <tr key={b.id} data-testid="report-row" className="border-b border-slate-100 text-slate-600">
                    <td className="py-2 px-2 whitespace-nowrap">{fmtDate(b.completedAt || b.date)}</td>
                    <td className="py-2 px-2">{cleanName(b.patientName)} <Badge color="primary">{relationOf(b, titular?.name)}</Badge></td>
                    <td className="py-2 px-2">{b.modality}</td>
                    <td className="py-2 px-2 text-right">{usd(b.basePrice)}</td>
                    <td className="py-2 px-2 text-right text-amber-600">{b.nightSurcharge > 0 ? `+${usd(b.nightSurcharge)}` : '—'}</td>
                    <td className="py-2 px-2 text-right">{usd(b.appFee)}</td>
                    <td className="py-2 px-2 text-right">{usd(b.doctorEarning - (b.nightSurcharge || 0))}</td>
                    <td className="py-2 px-2 text-right font-bold text-primary">{usd(b.doctorEarning)}</td>
                    <td className="py-2 px-2"><Badge color={st.color}>{st.label}</Badge></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
