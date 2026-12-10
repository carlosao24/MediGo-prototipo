import React, { useMemo, useState } from 'react'
import {
  LayoutDashboard, Receipt, Percent, Building2, TrendingUp, Moon, CheckCircle2, Search,
  LogOut, Ban, Wallet as WalletIcon, FileText, BadgeCheck, CreditCard, Banknote, Eye,
  ToggleLeft, ToggleRight, Users2, Stethoscope, Clock, MoreHorizontal,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { usd, fmtDate } from '../utils/pricing'
import {
  membershipStatus, paymentStatus, doctorState, planLabel, PAYOUT_FREQS, nextPayoutDate,
} from '../utils/membership'
import { pendingPayout } from '../utils/payouts'
import BottomNav from '../components/BottomNav'
import { Card, Button, Badge, StatusBadge, Input, EmptyState, Modal, DoctorAvatar } from '../components/ui'

const TABS = [
  { id: 'dashboard', label: 'Resumen', icon: LayoutDashboard },
  { id: 'approvals', label: 'Aprobaciones', icon: BadgeCheck },
  { id: 'audit', label: 'Membresías', icon: CreditCard },
  { id: 'payouts', label: 'Pagos a médicos', icon: Banknote },
  { id: 'bookings', label: 'Citas', icon: Receipt },
  { id: 'finance', label: 'Finanzas', icon: Building2 },
]

const r2 = (n) => +n.toFixed(2)
const doctorsOf = (state) => Object.values(state.users).filter((u) => u.role === 'doctor')
const scheduleOf = (d) => (d.is24_7 ? '24/7' : `${d.scheduleStart} - ${d.scheduleEnd}`)

export default function AdminApp() {
  const [tab, setTab] = useState('dashboard')
  const { logout, state, currentUser } = useApp()
  const pendingCount = doctorsOf(state).filter((d) => d.registrationStatus === 'pending').length
  const [moreOpen, setMoreOpen] = useState(false)
  const bottomItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'approvals', label: 'Aprobaciones', icon: BadgeCheck, badge: pendingCount },
    { id: 'audit', label: 'Membresías', icon: CreditCard },
    { id: 'payouts', label: 'Pagos', icon: Banknote },
    { id: 'more', label: 'Más', icon: MoreHorizontal },
  ]
  const activeBottom = ['bookings', 'finance'].includes(tab) ? 'more' : tab
  return (
    <div className="min-h-screen bg-surface">
      <header className="bg-slate-900 text-white sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
              <Building2 size={18} />
            </div>
            <div>
              <p className="font-bold text-sm leading-tight">Panel de Administración</p>
              <p className="text-[11px] text-white/60">MediGo Ecuador · USD · {currentUser?.name}</p>
            </div>
          </div>
          <button onClick={logout} className="p-2 rounded-lg hover:bg-white/10" aria-label="Salir"><LogOut size={18} /></button>
        </div>
        <div className="hidden md:flex max-w-6xl mx-auto px-4 gap-1 overflow-x-auto scrollbar-hide">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold whitespace-nowrap border-b-2 transition ${tab === t.id ? 'border-emerald2' : 'border-transparent text-white/60'}`}
            >
              <t.icon size={14} /> {t.label}
              {t.id === 'approvals' && pendingCount > 0 && (
                <span className="bg-amber2 text-white text-[10px] px-1.5 rounded-full">{pendingCount}</span>
              )}
            </button>
          ))}
        </div>
      </header>
      <main data-testid="main" className="max-w-6xl mx-auto p-4 sm:p-6 pb-24 sm:pb-24 md:pb-6">
        {tab === 'dashboard' && <Dashboard />}
        {tab === 'approvals' && <ApprovalsTab />}
        {tab === 'audit' && <AuditTab />}
        {tab === 'payouts' && <PayoutsTab />}
        {tab === 'bookings' && <BookingsTab />}
        {tab === 'finance' && <FinanceTab />}
      </main>

      {/* Navegación inferior (solo móvil) */}
      <BottomNav
        className="md:hidden"
        items={bottomItems}
        active={activeBottom}
        onChange={(id) => (id === 'more' ? setMoreOpen(true) : setTab(id))}
      />
      <Modal open={moreOpen} onClose={() => setMoreOpen(false)} title="Más secciones">
        <div className="grid grid-cols-2 gap-3">
          {[
            ['bookings', 'Citas', Receipt],
            ['finance', 'Finanzas', Building2],
          ].map(([id, label, Icon]) => (
            <button
              key={id}
              data-more={id}
              onClick={() => { setTab(id); setMoreOpen(false) }}
              className={`p-4 rounded-2xl border-2 text-center transition ${tab === id ? 'border-primary bg-primary-light text-primary' : 'border-slate-200 text-slate-600'}`}
            >
              <Icon size={22} className="mx-auto" />
              <p className="text-xs font-bold mt-1.5">{label}</p>
            </button>
          ))}
        </div>
      </Modal>
    </div>
  )
}

/* ─────────────────────────── Piezas comunes ─────────────────────────── */
function KPI({ icon: Icon, label, value, sub, tone = 'primary', testId }) {
  const tones = {
    primary: 'bg-primary text-white',
    emerald: 'bg-emerald2 text-white',
    amber: 'bg-amber2 text-white',
    slate: 'bg-slate-800 text-white',
  }
  return (
    <Card className="p-4 flex items-center gap-3">
      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${tones[tone]}`}>
        <Icon size={20} />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] text-slate-400 font-semibold uppercase leading-tight">{label}</p>
        <p data-testid={testId} className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">{value}</p>
        {sub && <p className="text-[11px] text-slate-400 leading-tight">{sub}</p>}
      </div>
    </Card>
  )
}

// Finanzas de la empresa: 7% acumulado (citas completadas) + membresías cobradas
function useFinance() {
  const { state } = useApp()
  return useMemo(() => {
    const completed = state.bookings.filter((b) => b.status === 'completed')
    const appGains = r2(completed.reduce((s, b) => s + b.appFee, 0))
    const membershipGains = r2((state.membershipPayments || []).reduce((s, p) => s + p.amount, 0))
    return {
      completed,
      appGains,
      membershipGains,
      total: r2(appGains + membershipGains),
      ivaCollected: r2(completed.reduce((s, b) => s + b.ivaAmount, 0)),
    }
  }, [state.bookings, state.membershipPayments])
}

function DocViewer({ doc, onClose }) {
  return (
    <Modal open={!!doc} onClose={onClose} title={doc?.type || 'Documento'}>
      {doc && (
        <div className="space-y-3">
          <img src={doc.url} alt={doc.type} className="w-full rounded-2xl border border-slate-200 object-contain max-h-80 bg-slate-50" />
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono text-slate-500">{doc.code}</span>
            <Badge color={doc.verified ? 'emerald' : 'amber'}>{doc.verified ? 'Verificado' : 'Por verificar'}</Badge>
          </div>
        </div>
      )}
    </Modal>
  )
}

/* ─────────────────────────── 1. Dashboard ─────────────────────────── */
function Dashboard() {
  const { state } = useApp()
  const fin = useFinance()
  const [q, setQ] = useState('')
  const doctors = doctorsOf(state)
    .filter((d) => d.name.toLowerCase().includes(q.toLowerCase()) || d.specialty.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name))
  const nightVisits = state.bookings.filter((b) => b.nightSurcharge > 0 && b.status === 'completed')

  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-3 gap-3">
        <KPI icon={TrendingUp} tone="primary" testId="gain-app" label="Ganancias por uso de la app" value={usd(fin.appGains)}
          sub={`7% acumulado · ${fin.completed.length} citas completadas`} />
        <KPI icon={CreditCard} tone="amber" testId="gain-membership" label="Ganancias por membresías" value={usd(fin.membershipGains)}
          sub={`${(state.membershipPayments || []).length} pagos de médicos`} />
        <Card className="p-4 flex items-center gap-3 bg-gradient-to-br from-emerald2 to-emerald-600 text-white border-0">
          <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center shrink-0"><WalletIcon size={20} /></div>
          <div className="min-w-0">
            <p className="text-[11px] text-white/80 font-semibold uppercase">Total general ganado</p>
            <p data-testid="gain-total" className="text-2xl font-bold">{usd(fin.total)}</p>
            <p className="text-[11px] text-white/80">App + membresías</p>
          </div>
        </Card>
      </div>
      <p className="text-[11px] text-slate-400 px-1">
        El IVA ({usd(fin.ivaCollected)} recaudado en citas completadas) se muestra aparte: es un impuesto por declarar, no ganancia. Los recargos nocturnos van 100% al médico.
      </p>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="font-bold text-sm text-slate-800 mb-3 flex items-center gap-2"><Percent size={15} className="text-primary" /> Configuración de IVA</h3>
          <IvaEditor />
        </Card>
        <Card className="p-4">
          <h3 className="font-bold text-sm text-slate-800 mb-3 flex items-center gap-2"><Moon size={15} className="text-amber2" /> Recargo nocturno</h3>
          <NightEditor />
          <p className="text-[11px] text-slate-400 mt-3">
            Solo médico 24/7 + A domicilio + 22:00–06:00. Va 100% al médico ({nightVisits.length} atención(es) nocturna(s) completada(s)); el 7% de la app no cambia.
          </p>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
          <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
            <Users2 size={15} className="text-primary" /> Médicos registrados <Badge color="slate">{doctors.length}</Badge>
          </h3>
          <div className="w-full sm:w-64"><Input icon={Search} placeholder="Buscar médico o especialidad…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        </div>
        {/* Móvil: tarjetas */}
        <div className="md:hidden grid grid-cols-1 sm:grid-cols-2 gap-2">
          {doctors.map((d) => {
            const st = doctorState(d)
            return (
              <div key={d.id} data-testid="doctor-card" className="border border-slate-200 rounded-2xl p-3 space-y-2.5">
                <div className="flex items-center gap-3">
                  <img src={d.avatar} alt="" className="w-10 h-10 rounded-xl object-cover shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm text-slate-800 truncate">{d.name}</p>
                    <p className="text-xs text-slate-500 truncate">{d.specialty}</p>
                  </div>
                  <Badge color={st.color}>{st.label}</Badge>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Mini label="Horario" v={scheduleOf(d)} />
                  <Mini label="Plan" v={d.membership ? planLabel(d.membership.plan) : '—'} />
                </div>
              </div>
            )
          })}
        </div>

        {/* Escritorio: tabla */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs min-w-[640px]">
            <thead>
              <tr className="text-slate-400 uppercase text-[10px] border-b">
                <th className="text-left py-2 px-2">Médico</th>
                <th className="text-left py-2 px-2">Especialidad</th>
                <th className="text-left py-2 px-2">Horario</th>
                <th className="text-left py-2 px-2">Plan</th>
                <th className="text-left py-2 px-2">Estado</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((d) => {
                const st = doctorState(d)
                return (
                  <tr key={d.id} data-testid="doctor-row" className="border-b border-slate-100">
                    <td className="py-2 px-2">
                      <div className="flex items-center gap-2">
                        <img src={d.avatar} alt="" className="w-8 h-8 rounded-lg object-cover" />
                        <span className="font-bold text-slate-700">{d.name}</span>
                      </div>
                    </td>
                    <td className="py-2 px-2 text-slate-600">{d.specialty}</td>
                    <td className="py-2 px-2 text-slate-600">{scheduleOf(d)}</td>
                    <td className="py-2 px-2 text-slate-600">{d.membership ? planLabel(d.membership.plan) : '—'}</td>
                    <td className="py-2 px-2"><Badge color={st.color}>{st.label}</Badge></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

function IvaEditor() {
  const { state, setIva } = useApp()
  const [custom, setCustom] = useState('')
  const presets = [0, 10, 12, 15]
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {presets.map((v) => (
          <button
            key={v}
            onClick={() => setIva(v)}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold border-2 transition ${state.config.ivaPct === v ? 'border-primary bg-primary-light text-primary' : 'border-slate-200 text-slate-500'}`}
          >
            {v}%
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="number" min="0" max="100" step="0.5" placeholder="Otro %"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          className="flex-1 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
        />
        <Button size="sm" onClick={() => { if (custom !== '' && +custom >= 0) { setIva(+custom); setCustom('') } }} disabled={custom === '' || +custom < 0}>Aplicar</Button>
      </div>
      <p className="text-xs text-slate-500">IVA vigente: <b data-testid="iva-current" className="text-primary">{state.config.ivaPct}%</b>. Se aplica sobre el subtotal (base + recargo nocturno) y lo paga el paciente en las nuevas reservas.</p>
    </div>
  )
}

function NightEditor() {
  const { state, setNightSurcharge } = useApp()
  const [v, setV] = useState(state.config.nightSurcharge)
  return (
    <div className="flex gap-2">
      <div className="flex-1 relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">$</span>
        <input type="number" step="0.5" min="0" value={v} onChange={(e) => setV(+e.target.value)}
          className="w-full pl-7 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm" />
      </div>
      <Button size="sm" variant="amber" onClick={() => setNightSurcharge(v)}>Guardar</Button>
    </div>
  )
}

/* ─────────────────────────── 2. Control 1: Aprobaciones ─────────────────────────── */
function ApprovalsTab() {
  const { state, approveDoctor, rejectDoctor } = useApp()
  const [viewDoc, setViewDoc] = useState(null)
  const all = doctorsOf(state)
  const pending = all.filter((d) => d.registrationStatus === 'pending')
  const resolved = all.filter((d) => d.registrationStatus !== 'pending')

  const DocList = ({ d }) => (
    <div className="grid sm:grid-cols-2 gap-2">
      {(d.documents || []).map((doc, i) => (
        <button key={i} onClick={() => setViewDoc(doc)} className="flex items-center gap-2 bg-white rounded-xl p-2 border border-slate-200 hover:border-primary/40 text-left">
          <img src={doc.url} alt="" className="w-12 h-9 rounded object-cover" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-700 truncate">{doc.type}</p>
            <p className="text-[10px] font-mono text-slate-400 truncate">{doc.code}</p>
          </div>
          <Eye size={14} className="text-slate-400" />
        </button>
      ))}
    </div>
  )

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-bold text-slate-800 text-sm mb-3 flex items-center gap-2">
          Solicitudes pendientes <Badge color={pending.length ? 'amber' : 'slate'}>{pending.length}</Badge>
        </h2>
        {pending.length === 0 && <EmptyState icon={BadgeCheck} title="Sin solicitudes pendientes" subtitle="Los médicos que se registren desde el login aparecerán aquí para revisar sus títulos y permisos." />}
        <div className="grid lg:grid-cols-2 gap-3">
          {pending.map((d) => (
            <Card key={d.id} className="p-4 border-amber-200 bg-amber-50/40 space-y-3" >
              <div className="flex gap-3">
                <DoctorAvatar src={d.avatar} size={56} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-900">{d.name}</p>
                  <p className="text-xs text-slate-500">{d.specialty} · {d.city}</p>
                  <p className="text-xs text-slate-400">Usuario {d.username} · {d.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <Mini label="Horario" v={scheduleOf(d)} />
                <Mini label="Modalidad" v={d.modalidad?.replace('Solo ', '')} />
                <Mini label="Tarifa" v={usd(d.basePrice)} />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase mb-1.5">Títulos y permisos</p>
                <DocList d={d} />
              </div>
              <p className="text-[11px] text-slate-400">Registrado el {fmtDate(d.registeredAt || new Date().toISOString())}</p>
              <div className="flex gap-2">
                <Button size="sm" variant="emerald" className="flex-1" onClick={() => approveDoctor(d.id)}>
                  <CheckCircle2 size={13} /> Aprobar
                </Button>
                <Button size="sm" variant="ghost" className="flex-1" onClick={() => rejectDoctor(d.id)}>
                  <Ban size={13} /> Rechazar
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h2 className="font-bold text-slate-800 text-sm mb-3">Revisados ({resolved.length})</h2>
        <div className="grid lg:grid-cols-2 gap-2">
          {resolved.map((d) => (
            <Card key={d.id} className="p-3 space-y-2">
              <div className="flex items-center gap-3">
                <DoctorAvatar src={d.avatar} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sm text-slate-800 truncate">{d.name}</p>
                  <p className="text-[11px] text-slate-400">{d.specialty} · {d.city}</p>
                </div>
                <Badge color={d.approved ? 'emerald' : 'red'}>{d.approved ? 'Aprobado' : 'Rechazado'}</Badge>
                {!d.approved && (
                  <Button size="sm" variant="emerald" onClick={() => approveDoctor(d.id)}>Aprobar</Button>
                )}
              </div>
              <DocList d={d} />
            </Card>
          ))}
        </div>
      </div>
      <DocViewer doc={viewDoc} onClose={() => setViewDoc(null)} />
    </div>
  )
}

function Mini({ label, v }) {
  return (
    <div className="bg-slate-50 rounded-xl py-2">
      <p className="text-[10px] text-slate-400 font-bold uppercase">{label}</p>
      <p className="text-xs font-bold text-slate-700">{v}</p>
    </div>
  )
}

/* ─────────────────────────── 3. Control 2: Auditoría de membresías ─────────────────────────── */
const FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: 'paid', label: 'Pagado' },
  { id: 'pending', label: 'Pendiente' },
  { id: 'grace', label: 'En prórroga' },
  { id: 'inactive', label: 'Inactivo' },
]

function AuditTab() {
  const { state, setDoctorActive } = useApp()
  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')
  const [proofFor, setProofFor] = useState(null)

  const rows = doctorsOf(state)
    .filter((d) => d.approved === true)
    .map((d) => ({ d, pay: paymentStatus(d) }))
    .filter(({ d, pay }) => (filter === 'all' || pay.key === filter) && d.name.toLowerCase().includes(q.toLowerCase()))
  const count = (k) => doctorsOf(state).filter((d) => d.approved === true && (k === 'all' || paymentStatus(d).key === k)).length

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <h2 className="font-bold text-sm text-slate-800">Auditoría de pagos de membresía</h2>
        <p className="text-xs text-slate-500 mt-1">
          Estado de pago: <b>Pagado</b> (vigente) · <b>Pendiente</b> (a 4 días o menos de vencer, o sin membresía) · <b>En prórroga</b> (venció hace menos de 2 días) · <b>Inactivo</b> (2 días sin pago).
          Este es el <b>único lugar</b> donde se puede poner a un médico Activo o Inactivo.
        </p>
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button key={f.id} onClick={() => setFilter(f.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border-2 transition ${filter === f.id ? 'border-primary bg-primary-light text-primary' : 'border-slate-200 text-slate-500'}`}>
            {f.label} · {count(f.id)}
          </button>
        ))}
        <div className="ml-auto w-full sm:w-56"><Input icon={Search} placeholder="Buscar médico…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {rows.map(({ d, pay }) => {
          const ms = membershipStatus(d)
          const isActive = d.active !== false
          const last = (state.membershipPayments || []).filter((p) => p.doctorId === d.id).sort((a, b) => b.date.localeCompare(a.date))[0]
          return (
            <Card key={d.id} data-testid="audit-row" className="p-4 space-y-3">
              <div className="flex items-start gap-3">
                <DoctorAvatar src={d.avatar} size={46} online={isActive} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sm text-slate-800 truncate">{d.name}</p>
                  <p className="text-xs text-slate-500">{d.specialty}</p>
                </div>
                <Badge color={pay.color}>{pay.label}</Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <Mini label="Membresía" v={planLabel(d.membership?.plan)} />
                <Mini label="Vence" v={d.membership?.paidUntil ? fmtDate(d.membership.paidUntil) : '—'} />
                <Mini label="Último pago" v={last ? usd(last.amount) : '—'} />
              </div>

              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" className="flex-1" onClick={() => setProofFor(d)}>
                  {last?.method === 'card' ? <CreditCard size={13} /> : <FileText size={13} />}
                  {last ? (last.method === 'card' ? 'Ver recibo de tarjeta' : 'Ver voucher') : 'Ver comprobante'}
                </Button>
                <div className="flex items-center gap-1.5 pl-1">
                  <span className={`text-[11px] font-bold ${isActive ? 'text-emerald-600' : 'text-red-500'}`}>{isActive ? 'Activo' : 'Inactivo'}</span>
                  <button role="switch" aria-checked={isActive} aria-label={`Activo ${d.name}`} onClick={() => setDoctorActive(d.id, !isActive)}>
                    {isActive ? <ToggleRight size={38} className="text-emerald2" /> : <ToggleLeft size={38} className="text-slate-300" />}
                  </button>
                </div>
              </div>
              {isActive && !['active', 'grace'].includes(ms.key) && (
                <p className="text-[11px] text-red-500 font-semibold">Sin membresía vigente: no aparece en el catálogo aunque esté Activo.</p>
              )}
              {!isActive && <p className="text-[11px] text-red-500 font-semibold">Puesto Inactivo por el Admin: oculto del catálogo.</p>}
            </Card>
          )
        })}
      </div>
      {rows.length === 0 && <EmptyState icon={Stethoscope} title="Sin médicos en este filtro" />}

      <ProofModal doctor={proofFor} onClose={() => setProofFor(null)} />
    </div>
  )
}

function ProofModal({ doctor, onClose }) {
  const { state } = useApp()
  const payments = doctor
    ? (state.membershipPayments || []).filter((p) => p.doctorId === doctor.id).sort((a, b) => b.date.localeCompare(a.date))
    : []
  return (
    <Modal open={!!doctor} onClose={onClose} title={`Pagos · ${doctor?.name || ''}`}>
      <div className="space-y-4">
        {payments.length === 0 && (
          <p className="text-sm text-slate-500">
            Sin pagos registrados. {doctor?.membership?.plan === 'welcome' ? 'Tiene la membresía de bienvenida (sin pago).' : ''}
          </p>
        )}
        {payments.map((p) => (
          <div key={p.id} data-testid="proof" className="border border-slate-200 rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-700">{planLabel(p.plan)} · {usd(p.amount)}</p>
              <Badge color="emerald">Pagado</Badge>
            </div>
            {p.method === 'card' ? (
              <div className="border-2 border-dashed border-slate-300 rounded-2xl p-3 bg-white text-xs space-y-1">
                <p className="font-bold text-primary text-sm flex items-center gap-2"><CreditCard size={15} /> Recibo de tarjeta · {p.receiptNo}</p>
                <ReceiptRow l="Médico" v={doctor.name} />
                <ReceiptRow l="Concepto" v={`Membresía ${planLabel(p.plan).toLowerCase()}`} />
                <ReceiptRow l="Tarjeta" v={`•••• ${p.cardLast4 || '4242'}`} />
                <ReceiptRow l="Fecha de pago" v={fmtDate(p.date)} />
                <ReceiptRow l="Vigente hasta" v={fmtDate(p.paidUntil)} />
                <div className="border-t pt-1"><ReceiptRow l="Total pagado" v={usd(p.amount)} bold /></div>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-slate-500 flex items-center gap-1.5"><FileText size={13} /> Voucher de transferencia · <span className="font-mono">{p.voucherRef}</span></p>
                {p.voucherImage ? (
                  <a href={p.voucherImage} target="_blank" rel="noreferrer">
                    <img src={p.voucherImage} alt="Voucher" className="w-full rounded-xl border border-slate-200 object-contain max-h-64 bg-slate-50" />
                  </a>
                ) : (
                  <p className="text-xs text-amber-600">Voucher sin imagen disponible.</p>
                )}
                <ReceiptRow l="Fecha de pago" v={fmtDate(p.date)} />
                <ReceiptRow l="Vigente hasta" v={fmtDate(p.paidUntil)} />
              </div>
            )}
          </div>
        ))}
      </div>
    </Modal>
  )
}

function ReceiptRow({ l, v, bold }) {
  return (
    <div className="flex justify-between gap-3 text-xs">
      <span className="text-slate-500">{l}</span>
      <span className={bold ? 'font-bold text-primary' : 'font-semibold text-slate-700'}>{v}</span>
    </div>
  )
}

/* ─────────────────────────── 4. Pagos a médicos ─────────────────────────── */
function PayoutsTab() {
  const { state, settleDoctorPayout } = useApp()
  const [onlyOwed, setOnlyOwed] = useState(false)
  const [confirm, setConfirm] = useState(null)

  const rows = doctorsOf(state)
    .filter((d) => d.approved === true)
    .map((d) => ({ d, owed: pendingPayout(state.bookings, d.id) }))
    .filter((r) => !onlyOwed || r.owed.amount > 0)
    .sort((a, b) => b.owed.amount - a.owed.amount)
  const totalOwed = r2(rows.reduce((s, r) => s + r.owed.amount, 0))
  const totalPaid = r2((state.payouts || []).reduce((s, p) => s + p.amount, 0))

  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-3 gap-3">
        <KPI icon={Banknote} tone="amber" testId="owed-total" label="Por pagar a médicos" value={usd(totalOwed)} sub="93% + recargos nocturnos pendientes" />
        <KPI icon={CheckCircle2} tone="emerald" label="Liquidado" value={usd(totalPaid)} sub={`${(state.payouts || []).length} liquidación(es)`} />
        <KPI icon={Users2} tone="slate" label="Médicos con saldo" value={rows.filter((r) => r.owed.amount > 0).length} sub="Con liquidación pendiente" />
      </div>

      <div className="flex items-center justify-between px-1">
        <h2 className="font-bold text-sm text-slate-800">Liquidaciones por médico</h2>
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-500 cursor-pointer">
          <input type="checkbox" checked={onlyOwed} onChange={(e) => setOnlyOwed(e.target.checked)} className="accent-primary" /> Solo con saldo
        </label>
      </div>

      {/* Móvil / tablet: tarjetas por médico */}
      <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-3">
        {rows.map(({ d, owed }) => {
          const freq = PAYOUT_FREQS.find((f) => f.id === (d.payoutFrequency || 'monthly'))
          return (
            <Card key={d.id} data-testid="payout-card" data-doctor={d.id} className="p-4 space-y-3">
              <div className="flex items-center gap-3">
                <img src={d.avatar} alt="" className="w-10 h-10 rounded-xl object-cover shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sm text-slate-800 truncate">{d.name}</p>
                  <p className="text-xs text-slate-400 truncate">{d.specialty}</p>
                </div>
                <Badge color="primary">{freq?.label}</Badge>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Mini label="Atenc." v={owed.count} />
                <Mini label="93% base" v={usd(owed.base)} />
                <Mini label="+$5 noct." v={owed.night > 0 ? `+${usd(owed.night)}` : '—'} />
              </div>
              <div className="flex items-center justify-between gap-3 bg-slate-50 rounded-xl px-3 py-2.5">
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Monto a pagar</p>
                  <p className="text-lg font-bold text-slate-900">{usd(owed.amount)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Próx. pago</p>
                  <p className="text-xs font-semibold text-slate-600">{fmtDate(nextPayoutDate(freq?.id).toISOString())}</p>
                </div>
              </div>
              <Button className="w-full" variant="emerald" disabled={owed.amount <= 0} onClick={() => setConfirm({ d, owed })}>
                <CheckCircle2 size={14} /> Liquidación realizada
              </Button>
            </Card>
          )
        })}
      </div>

      {/* Escritorio: tabla */}
      <Card className="hidden lg:block p-4 overflow-x-auto">
        <table className="w-full text-xs min-w-[760px]">
          <thead>
            <tr className="text-slate-400 uppercase text-[10px] border-b">
              <th className="text-left py-2 px-2">Médico</th>
              <th className="text-left py-2 px-2">Frecuencia</th>
              <th className="text-left py-2 px-2">Próx. pago</th>
              <th className="text-right py-2 px-2">Atenc.</th>
              <th className="text-right py-2 px-2">93% base</th>
              <th className="text-right py-2 px-2">+$5 nocturno</th>
              <th className="text-right py-2 px-2">Monto a pagar</th>
              <th className="py-2 px-2"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ d, owed }) => {
              const freq = PAYOUT_FREQS.find((f) => f.id === (d.payoutFrequency || 'monthly'))
              return (
                <tr key={d.id} data-testid="payout-row" data-doctor={d.id} className="border-b border-slate-100">
                  <td className="py-2 px-2">
                    <div className="flex items-center gap-2">
                      <img src={d.avatar} alt="" className="w-8 h-8 rounded-lg object-cover" />
                      <div className="min-w-0">
                        <p className="font-bold text-slate-700 truncate">{d.name}</p>
                        <p className="text-[10px] text-slate-400">{d.specialty}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-2 px-2"><Badge color="primary">{freq?.label}</Badge></td>
                  <td className="py-2 px-2 text-slate-600">{fmtDate(nextPayoutDate(freq?.id).toISOString())}</td>
                  <td className="py-2 px-2 text-right text-slate-600">{owed.count}</td>
                  <td className="py-2 px-2 text-right text-slate-600">{usd(owed.base)}</td>
                  <td className="py-2 px-2 text-right text-amber-600 font-semibold">{owed.night > 0 ? `+${usd(owed.night)}` : '—'}</td>
                  <td data-testid="owed-amount" className="py-2 px-2 text-right font-bold text-slate-900">{usd(owed.amount)}</td>
                  <td className="py-2 px-2 text-right">
                    <Button size="sm" variant="emerald" disabled={owed.amount <= 0} onClick={() => setConfirm({ d, owed })}>
                      <CheckCircle2 size={13} /> Liquidación realizada
                    </Button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Card>

      <Card className="p-4">
        <h3 className="font-bold text-sm text-slate-800 mb-3">Historial de liquidaciones</h3>
        {(state.payouts || []).length === 0 && <p className="text-xs text-slate-400">Aún no se han marcado liquidaciones.</p>}
        <div className="space-y-2">
          {(state.payouts || []).map((p) => (
            <div key={p.id} data-testid="payout-history" className="flex items-center justify-between bg-slate-50 rounded-xl px-3 py-2 text-xs gap-2">
              <span className="font-bold text-slate-700">{state.users[p.doctorId]?.name}</span>
              <span className="text-slate-400">{fmtDate(p.date)} · {PAYOUT_FREQS.find((f) => f.id === p.frequency)?.label} · {p.count} atención(es){p.night > 0 ? ` · incl. ${usd(p.night)} nocturno` : ''}</span>
              <span className="font-bold text-emerald-600">{usd(p.amount)}</span>
            </div>
          ))}
        </div>
      </Card>

      <Modal open={!!confirm} onClose={() => setConfirm(null)} title="Confirmar liquidación">
        {confirm && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Vas a marcar como pagado a <b>{confirm.d.name}</b> ({PAYOUT_FREQS.find((f) => f.id === (confirm.d.payoutFrequency || 'monthly'))?.label.toLowerCase()}).
            </p>
            <div className="bg-slate-50 rounded-2xl p-4 space-y-1.5">
              <ReceiptRow l={`93% de ${confirm.owed.count} atención(es)`} v={usd(confirm.owed.base)} />
              <ReceiptRow l="Recargos nocturnos (+$5, 100% médico)" v={usd(confirm.owed.night)} />
              <div className="border-t pt-1.5"><ReceiptRow l="Total a pagar" v={usd(confirm.owed.amount)} bold /></div>
            </div>
            <Button className="w-full" variant="emerald" onClick={() => { settleDoctorPayout(confirm.d.id); setConfirm(null) }}>
              <CheckCircle2 size={16} /> Confirmar liquidación realizada
            </Button>
          </div>
        )}
      </Modal>
    </div>
  )
}

/* ─────────────────────────── Citas y finanzas ─────────────────────────── */
function BookingRow({ booking }) {
  const { state } = useApp()
  const p = state.users[booking.patientId]
  const d = state.users[booking.doctorId]
  return (
    <div className="flex items-center justify-between gap-2 bg-slate-50 rounded-xl px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-slate-700 truncate">{booking.patientName || p?.name} → {d?.name}</p>
        <p className="text-[11px] text-slate-400 truncate">{booking.invoiceNo} · {booking.modality} · {fmtDate(booking.date)}</p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-xs font-bold text-slate-800">{usd(booking.total)}</p>
        <p className="text-[10px] text-emerald-600 font-semibold">app 7%: {usd(booking.appFee)}</p>
      </div>
      <StatusBadge status={booking.status} />
    </div>
  )
}

function BookingsTab() {
  const { state } = useApp()
  return (
    <Card className="p-4">
      <h3 className="font-bold text-sm text-slate-800 mb-3">Todas las citas</h3>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
        {state.bookings.map((b) => <BookingRow key={b.id} booking={b} />)}
      </div>
    </Card>
  )
}

function FinanceTab() {
  const { state } = useApp()
  const fin = useFinance()
  const bookings = state.bookings.filter((b) => b.status !== 'cancelled')
  const rows = bookings.map((b) => {
    const p = state.users[b.patientId]
    const d = state.users[b.doctorId]
    return [
      b.invoiceNo,
      fmtDate(b.date),
      `${(b.patientName || p?.name || '').split(' ')[0]} → ${d?.name.split(' ').slice(-1)[0]}`,
      b.modality,
      usd(b.basePrice),
      b.nightSurcharge > 0 ? usd(b.nightSurcharge) : '—',
      usd(b.ivaAmount),
      usd(b.appFee),
      usd(b.doctorEarning),
      usd(b.total),
    ]
  })
  const totalDoctors = r2(fin.completed.reduce((s, b) => s + b.doctorEarning, 0))
  const totalGross = r2(fin.completed.reduce((s, b) => s + b.total, 0))

  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-3 gap-3">
        <KPI icon={Receipt} label="Cobrado a pacientes" value={usd(totalGross)} sub={`${fin.completed.length} citas completadas`} tone="slate" />
        <KPI icon={Building2} label="Para la empresa (7%)" value={usd(fin.appGains)} sub="Uso de la app" tone="emerald" />
        <KPI icon={Stethoscope} label="Para médicos" value={usd(totalDoctors)} sub="93% + nocturnos" tone="amber" />
      </div>

      {/* Móvil: tarjetas por cita */}
      <h3 className="md:hidden font-bold text-sm text-slate-800 px-1">Liquidación por cita</h3>
      <div className="md:hidden grid grid-cols-1 sm:grid-cols-2 gap-3">
        {rows.map((r, i) => (
          <Card key={i} className="p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-sm text-slate-800">{r[0]}</span>
              <span className="text-xs text-slate-400">{r[1]}</span>
            </div>
            <p className="text-xs text-slate-600">{r[2]} · {r[3]}</p>
            <div className="grid grid-cols-3 gap-2">
              <Mini label="Base" v={r[4]} />
              <Mini label="Noct." v={r[5]} />
              <Mini label="IVA" v={r[6]} />
              <Mini label="7% app" v={r[7]} />
              <Mini label="93% méd." v={r[8]} />
              <Mini label="Total" v={r[9]} />
            </div>
          </Card>
        ))}
      </div>

      {/* Escritorio: tabla */}
      <Card className="hidden md:block p-4 overflow-x-auto">
        <h3 className="font-bold text-sm text-slate-800 mb-3">Liquidación por cita</h3>
        <table className="w-full text-xs min-w-[640px]">
          <thead>
            <tr className="text-slate-400 uppercase text-[10px] border-b">
              <th className="text-left py-2 px-2">Factura</th>
              <th className="text-left py-2 px-2">Fecha</th>
              <th className="text-left py-2 px-2">Paciente → Médico</th>
              <th className="text-left py-2 px-2">Modalidad</th>
              <th className="text-right py-2 px-2">Base</th>
              <th className="text-right py-2 px-2">Noct.</th>
              <th className="text-right py-2 px-2">IVA</th>
              <th className="text-right py-2 px-2">7% app</th>
              <th className="text-right py-2 px-2">93% médico</th>
              <th className="text-right py-2 px-2">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-slate-100 text-slate-600">
                {r.map((c, j) => (
                  <td key={j} className={`py-2 px-2 ${j >= 4 ? 'text-right font-semibold' : ''} ${j === 7 ? 'text-emerald-600' : ''} ${j === 8 ? 'text-amber-600' : ''}`}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="p-4">
        <h3 className="font-bold text-sm text-slate-800 mb-2">Reglas financieras vigentes</h3>
        <ul className="text-xs text-slate-500 space-y-1.5 list-disc pl-4">
          <li>IVA configurable: <b>{state.config.ivaPct}%</b> (editable en Resumen).</li>
          <li>Comisión de la app: <b>7% de la tarifa base</b>, fija. El médico recibe el <b>93%</b>.</li>
          <li>Recargo nocturno: <b>+{usd(state.config.nightSurcharge)}</b> solo para médicos 24/7, a domicilio, entre 22:00 y 06:00. El 100% va al médico sin alterar el 7% de la app.</li>
          <li>Todo pago del paciente ingresa a la cuenta de la empresa; las membresías de médicos también.</li>
        </ul>
      </Card>
    </div>
  )
}
