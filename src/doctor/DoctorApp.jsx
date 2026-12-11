import React, { createContext, useCallback, useContext, useMemo, useState } from 'react'
import {
  CalendarCheck, DollarSign, User, CheckCircle2, XCircle, Clock, Moon, ToggleLeft, ToggleRight,
  FileText, LogOut, BadgeCheck, Star, LayoutDashboard, Users2, CreditCard, Banknote, MapPin,
  Mail, Printer, Download, Eye, PenLine, CalendarPlus, ShieldAlert, Hourglass, FlaskConical,
  Stethoscope, Receipt, HeartPulse, TrendingUp, ClipboardList,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { usd, fmtDate } from '../utils/pricing'
import { SPECIALTIES } from '../data/mockData'
import {
  PLANS, PAYOUT_FREQS, membershipStatus, nextPayoutDate, planLabel, planById, RENEW_WINDOW_DAYS,
} from '../utils/membership'
import { pendingPayout } from '../utils/payouts'
import { generateInvoicePDF, generateCertificatePDF } from '../components/pdf'
import VoucherPicker from '../components/VoucherPicker'
import BottomNav from '../components/BottomNav'
import { ClinicalHistoryModal, DoctorReport, cleanName, relationOf } from './DoctorExtras'
import { Card, Button, Badge, StatusBadge, Input, Select, EmptyState, Modal, DoctorAvatar, Stars } from '../components/ui'

/* ─────────────── Toast mínimo ─────────────── */
const ToastCtx = createContext(() => {})
const useToast = () => useContext(ToastCtx)

function ToastHost({ children }) {
  const [msg, setMsg] = useState(null)
  const show = useCallback((m) => {
    setMsg(m)
    setTimeout(() => setMsg(null), 3500)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && (
        <div className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-[60] bg-slate-900 text-white text-sm font-semibold px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 max-w-[90vw]">
          <CheckCircle2 size={16} className="text-emerald-400 shrink-0" /> {msg}
        </div>
      )}
    </ToastCtx.Provider>
  )
}

/* ─────────────── Helpers ─────────────── */
const certStatus = (b) =>
  b.certificateStatus && b.certificateStatus !== 'none' ? b.certificateStatus : b.certificate ? 'signed' : 'none'


const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`

const TABS = [
  { id: 'dashboard', label: 'Resumen', icon: LayoutDashboard },
  { id: 'inbox', label: 'Bandeja', icon: CalendarCheck },
  { id: 'patients', label: 'Atendidos', icon: Users2 },
  { id: 'membership', label: 'Membresía', icon: CreditCard },
  { id: 'profile', label: 'Mi perfil', icon: User },
]

/* ═══════════════════════ Raíz ═══════════════════════ */
export default function DoctorApp() {
  const { currentUser, state, logout } = useApp()
  const [tab, setTab] = useState('dashboard')

  // Pendiente / rechazado: se muestra la pantalla de estado. Al aprobarse (Context) se despliega el panel.
  if (currentUser.approved !== true) return <RegistrationStatus />

  const pendingCount = state.bookings.filter((b) => b.doctorId === currentUser.id && b.status === 'pending').length
  const ms = membershipStatus(currentUser)

  const bottomItems = [
    { id: 'inbox', label: 'Bandeja', icon: CalendarCheck, badge: pendingCount },
    { id: 'patients', label: 'Atendidos', icon: Users2 },
    { id: 'dashboard', label: 'Métricas', icon: LayoutDashboard },
    { id: 'membership', label: 'Membresía', icon: CreditCard, dot: ms.key !== 'active' },
    { id: 'profile', label: 'Perfil', icon: User },
  ]

  return (
    <ToastHost>
      <div className="min-h-screen bg-surface">
        <header className="bg-primary text-white sticky top-0 z-30">
          <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <DoctorAvatar src={currentUser.avatar} size={42} />
              <div className="min-w-0">
                <p className="font-bold text-sm leading-tight truncate">{currentUser.name}</p>
                <p className="text-[11px] text-white/70 truncate">{currentUser.specialty} · Mat. {currentUser.license}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:inline-flex"><Badge color={ms.color}>{ms.label}</Badge></span>
              <Badge color="emerald"><Banknote size={12} /> {usd(pendingPayout(state.bookings, currentUser.id).amount)}</Badge>
              <button
              onClick={logout}
              aria-label="Cerrar sesión"
              className="flex items-center gap-1.5 p-2 sm:px-3 rounded-lg hover:bg-white/10 text-xs font-bold"
            >
              <LogOut size={18} /> <span className="hidden sm:inline">Cerrar sesión</span>
            </button>
            </div>
          </div>
          <div className="hidden md:flex max-w-6xl mx-auto px-4 gap-1 overflow-x-auto scrollbar-hide">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold whitespace-nowrap border-b-2 transition ${tab === t.id ? 'border-amber2' : 'border-transparent text-white/60'}`}
              >
                <t.icon size={14} /> {t.label}
                {t.id === 'inbox' && pendingCount > 0 && (
                  <span className="bg-amber2 text-white text-[10px] px-1.5 rounded-full">{pendingCount}</span>
                )}
                {t.id === 'membership' && ms.key !== 'active' && <span className="w-2 h-2 rounded-full bg-amber2" />}
              </button>
            ))}
          </div>
        </header>

        <main data-testid="main" className="max-w-6xl mx-auto p-4 sm:p-6 pb-24 sm:pb-24 md:pb-6 space-y-4">
          <MembershipBanner onGo={() => setTab('membership')} />
          {tab === 'dashboard' && <Dashboard />}
          {tab === 'inbox' && <Inbox />}
          {tab === 'patients' && <PatientsTab />}
          {tab === 'membership' && <MembershipTab />}
          {tab === 'profile' && <ProfileTab />}
        </main>

        {/* Navegación inferior (solo móvil) */}
        <BottomNav className="md:hidden" items={bottomItems} active={tab} onChange={setTab} />
      </div>
    </ToastHost>
  )
}

/* ═══════════════════════ Estado de registro ═══════════════════════ */
function RegistrationStatus() {
  const { currentUser, logout } = useApp()
  const rejected = currentUser.registrationStatus === 'rejected'
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-5">
      <Card className="max-w-md w-full p-6 text-center">
        <div className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center mb-4 ${rejected ? 'bg-red-50' : 'bg-amber-50'}`}>
          {rejected ? <ShieldAlert size={30} className="text-red-500" /> : <Hourglass size={30} className="text-amber2" />}
        </div>
        <h2 className="text-lg font-bold text-slate-900">
          {rejected ? 'Solicitud rechazada' : 'Solicitud pendiente de aprobación'}
        </h2>
        <p className="text-sm text-slate-500 mt-2">
          {rejected
            ? 'El Verificador Médico no aprobó tu registro. Revisa tus documentos y vuelve a registrarte.'
            : 'El Verificador Médico está revisando tus títulos y permisos. Cuando te apruebe, este panel se habilitará automáticamente y aparecerás en el catálogo.'}
        </p>
        {currentUser.reviewNote && (
          <p className="mt-3 text-xs text-left bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-600">
            <b>Observación del verificador:</b> {currentUser.reviewNote}
          </p>
        )}
        <div className="mt-4 bg-slate-50 rounded-2xl p-4 text-left flex gap-3">
          <DoctorAvatar src={currentUser.avatar} size={48} />
          <div className="min-w-0">
            <p className="font-bold text-sm text-slate-800 truncate">{currentUser.name}</p>
            <p className="text-xs text-slate-500">{currentUser.specialty} · {currentUser.city}</p>
            <p className="text-xs text-slate-400">
              {currentUser.modalidad} · {currentUser.is24_7 ? '24/7' : `${currentUser.scheduleStart}–${currentUser.scheduleEnd}`} · {usd(currentUser.basePrice)}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">{(currentUser.documents || []).length} documento(s) adjuntos</p>
          </div>
        </div>
        <Button variant="outline" className="w-full mt-5" onClick={logout}>Salir</Button>
      </Card>
    </div>
  )
}

/* ═══════════════════════ Banner de membresía ═══════════════════════ */
function MembershipBanner({ onGo }) {
  const { currentUser } = useApp()
  const ms = membershipStatus(currentUser)
  if (currentUser.active === false) {
    return (
      <div className="flex items-center gap-3 border rounded-2xl p-3.5 bg-red-50 border-red-200 text-red-700">
        <ShieldAlert size={18} className="shrink-0" />
        <p className="text-xs font-semibold flex-1">
          El Administrador puso tu cuenta como Inactiva: no apareces en el catálogo de pacientes. Contacta a soporte para reactivarla.
        </p>
      </div>
    )
  }
  if (ms.key === 'active' && !ms.renewWindow) return null
  const cfg = {
    active: ['amber', Clock, `Tu membresía vence en ${ms.daysLeft} día(s). Renueva ahora para no perder visibilidad (se habilita desde ${RENEW_WINDOW_DAYS} días antes).`],
    grace: ['amber', Hourglass, `En espera / Prórroga: te quedan ${ms.graceLeft} día(s) de prórroga. Si no pagas, pasarás a Inactivo y saldrás del catálogo.`],
    inactive: ['red', ShieldAlert, 'Membresía inactiva: ya no apareces en el catálogo de pacientes. Renueva para volver.'],
    none: ['red', ShieldAlert, 'Sin membresía: renueva para aparecer en el catálogo.'],
  }[ms.key]
  const [color, Icon, text] = cfg
  const tone = color === 'red' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-amber-50 border-amber-200 text-amber-800'
  return (
    <div className={`flex items-center gap-3 border rounded-2xl p-3.5 ${tone}`}>
      <Icon size={18} className="shrink-0" />
      <p className="text-xs font-semibold flex-1">{text}</p>
      <Button size="sm" variant={color === 'red' ? 'danger' : 'amber'} onClick={onGo}>Renovar</Button>
    </div>
  )
}

/* ═══════════════════════ Dashboard ═══════════════════════ */
function Dashboard() {
  const { currentUser, state, updateDoctor } = useApp()
  const mine = state.bookings.filter((b) => b.doctorId === currentUser.id)
  const completed = mine.filter((b) => b.status === 'completed')
  const thisMonth = monthKey()
  const monthDone = completed.filter((b) => monthKey(new Date(b.completedAt || b.date + 'T12:00:00')) === thisMonth)
  const monthEarn = monthDone.reduce((s, b) => s + b.doctorEarning, 0)
  const nightExtra = monthDone.reduce((s, b) => s + b.nightSurcharge, 0)
  const appFees = monthDone.reduce((s, b) => s + b.appFee, 0)
  const persons = new Set(completed.map((b) => `${b.patientId}|${cleanName(b.patientName)}`))
  const pending = mine.filter((b) => b.status === 'pending').length
  const owed = pendingPayout(state.bookings, currentUser.id)
  const myPayouts = (state.payouts || []).filter((p) => p.doctorId === currentUser.id)

  const freq = currentUser.payoutFrequency || 'monthly'
  const next = nextPayoutDate(freq)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi icon={TrendingUp} tone="emerald" label="Ganancias del mes" value={usd(monthEarn)} sub={`${monthDone.length} atención(es) este mes`} />
        <Kpi icon={Users2} tone="primary" label="Pacientes atendidos" value={persons.size} sub={`${completed.length} atención(es) en total`} />
        <Kpi icon={Banknote} tone="slate" label="Saldo por pagar" value={usd(owed.amount)} sub={`Próximo pago: ${fmtDate(next.toISOString())}`} />
        <Kpi icon={CalendarCheck} tone="amber" label="Solicitudes nuevas" value={pending} sub="En tu bandeja" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="font-bold text-sm text-slate-800 mb-1 flex items-center gap-2">
            <Receipt size={15} className="text-primary" /> Frecuencia de pago
          </h3>
          <p className="text-xs text-slate-500 mb-3">Elige cada cuánto la app te transfiere tu saldo acumulado.</p>
          <div className="grid grid-cols-3 gap-2">
            {PAYOUT_FREQS.map((f) => (
              <button
                key={f.id}
                onClick={() => updateDoctor(currentUser.id, { payoutFrequency: f.id })}
                className={`p-3 rounded-xl border-2 text-center transition ${freq === f.id ? 'border-primary bg-primary-light' : 'border-slate-200'}`}
              >
                <p className={`text-xs font-bold ${freq === f.id ? 'text-primary' : 'text-slate-600'}`}>{f.label}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{f.hint}</p>
              </button>
            ))}
          </div>
          <div className="mt-3 bg-emerald-50 rounded-xl p-3 text-xs text-emerald-700 font-medium">
            Próximo pago ({PAYOUT_FREQS.find((f) => f.id === freq)?.label.toLowerCase()}): <b>{fmtDate(next.toISOString())}</b> · saldo a transferir <b>{usd(owed.amount)}</b>
            <span className="block text-[11px] text-emerald-600 mt-0.5">
              {owed.count} atención(es): 93% {usd(owed.base)}{owed.night > 0 ? ` + recargos nocturnos ${usd(owed.night)}` : ''}
            </span>
          </div>
          {myPayouts.length > 0 && (
            <div className="mt-3 space-y-1.5">
              <p className="text-[11px] font-bold text-slate-400 uppercase">Liquidaciones recibidas</p>
              {myPayouts.slice(0, 4).map((p) => (
                <div key={p.id} className="flex justify-between bg-slate-50 rounded-xl px-3 py-2 text-xs">
                  <span className="text-slate-600">{fmtDate(p.date)} · {p.count} atención(es)</span>
                  <span className="font-bold text-emerald-600">{usd(p.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase">Estado de atención</p>
              <p className="font-bold text-slate-800 mt-0.5">{currentUser.available ? 'Disponible para nuevas citas' : 'Ocupado (no apareces en el catálogo)'}</p>
            </div>
            <button onClick={() => updateDoctor(currentUser.id, { available: !currentUser.available })} aria-label="Cambiar disponibilidad">
              {currentUser.available ? <ToggleRight size={38} className="text-emerald2" /> : <ToggleLeft size={38} className="text-slate-300" />}
            </button>
          </div>
          {currentUser.is24_7 && (
            <p className="mt-3 flex items-center gap-1.5 text-amber-600 text-xs font-semibold">
              <Moon size={13} /> 24/7 activo: domicilios nocturnos con +{usd(state.config.nightSurcharge)} (100% para ti)
            </p>
          )}
          <div className="mt-4 border-t pt-3 text-xs">
            <Row l="Tu participación" v="93% de la tarifa base" />
            <Row l="Comisión de la app" v={`7% fijo · ${usd(appFees)} este mes`} />
            <Row l="Recargos nocturnos (mes)" v={usd(nightExtra)} />
            <Row l="IVA vigente" v={`${state.config.ivaPct}% (lo paga el paciente)`} />
          </div>
          <div className="flex items-center gap-2 mt-3">
            <Stars rating={currentUser.rating} />
            <span className="font-bold text-slate-800 text-sm">{currentUser.rating}</span>
            <span className="text-xs text-slate-400">({currentUser.reviews} valoraciones)</span>
          </div>
        </Card>
      </div>

      <DoctorReport />
    </div>
  )
}

function Kpi({ icon: Icon, label, value, sub, tone }) {
  const tones = { primary: 'bg-primary', emerald: 'bg-emerald2', amber: 'bg-amber2', slate: 'bg-slate-800' }
  return (
    <Card className="p-3.5 sm:p-4 flex items-center gap-3">
      <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center shrink-0 text-white ${tones[tone]}`}><Icon size={20} /></div>
      <div className="min-w-0">
        <p className="text-[10px] sm:text-[11px] text-slate-400 font-semibold uppercase leading-tight">{label}</p>
        <p className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">{value}</p>
        <p className="text-[11px] text-slate-400 leading-tight">{sub}</p>
      </div>
    </Card>
  )
}

function Row({ l, v }) {
  return (
    <div className="flex justify-between py-1.5 border-b last:border-0 gap-3">
      <span className="text-slate-500">{l}</span>
      <span className="font-semibold text-slate-700 text-right">{v}</span>
    </div>
  )
}

/* ═══════════════════════ Detalle de solicitud ═══════════════════════ */
function BookingDetails({ booking }) {
  const { state } = useApp()
  const [histOpen, setHistOpen] = useState(false)
  const titular = state.users[booking.patientId]
  const rel = relationOf(booking, titular?.name)
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <DoctorAvatar src={titular?.avatar} size={40} />
        <div className="min-w-0">
          <p className="text-[11px] text-slate-400 font-semibold uppercase">Titular</p>
          <p className="font-bold text-sm text-slate-800 truncate">{titular?.name}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <Field wide l="Paciente" v={<>{cleanName(booking.patientName)} <Badge color="primary">{rel}</Badge></>} />
        <Field l="Edad" v={booking.age ? `${booking.age} años` : '—'} />
        <Field l="Modalidad" v={booking.modality} />
        <Field wide l="Dirección" v={<><MapPin size={11} className="inline -mt-0.5 text-emerald2" /> {booking.address || titular?.address || '—'}</>} />
        <Field wide l="Fecha y hora" v={`${fmtDate(booking.date)} · ${booking.time}`} />
      </div>
      <p className="text-sm text-slate-600 bg-slate-50 rounded-xl p-3">
        <span className="font-semibold">Síntomas:</span> {booking.reason}
      </p>
      <Button size="sm" variant="outline" className="w-full sm:w-auto" onClick={() => setHistOpen(true)}>
        <ClipboardList size={14} /> Ver historia clínica del paciente
      </Button>
      {histOpen && (
        <ClinicalHistoryModal
          patientId={booking.patientId}
          focusName={cleanName(booking.patientName)}
          currentBooking={booking}
          onClose={() => setHistOpen(false)}
        />
      )}
      <PaymentProof booking={booking} />
      {booking.certificateRequested && certStatus(booking) === 'none' && (
        <Badge color="amber"><FileText size={10} /> El paciente solicitó certificado médico</Badge>
      )}
    </div>
  )
}

function Field({ l, v, wide }) {
  return (
    <div className={`bg-slate-50 rounded-xl px-3 py-2 min-w-0 ${wide ? 'col-span-2' : ''}`}>
      <p className="text-[10px] text-slate-400 font-bold uppercase">{l}</p>
      <p className="font-semibold text-slate-700 break-words">{v}</p>
    </div>
  )
}

function PaymentProof({ booking }) {
  const transfer = booking.paymentMethod === 'transfer'
  return (
    <div className="flex items-center gap-3 border border-slate-200 rounded-xl p-2.5">
      {transfer && booking.voucherImage ? (
        <a href={booking.voucherImage} target="_blank" rel="noreferrer">
          <img src={booking.voucherImage} alt="Voucher" className="w-14 h-10 rounded-lg object-cover border" />
        </a>
      ) : (
        <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
          {transfer ? <Banknote size={18} className="text-emerald2" /> : <CreditCard size={18} className="text-emerald2" />}
        </div>
      )}
      <div className="min-w-0">
        <p className="text-[10px] text-slate-400 font-bold uppercase">Comprobante de pago</p>
        <p className="text-xs font-semibold text-slate-700 break-words">
          {transfer ? `Transferencia · ${booking.voucherRef || 'voucher'}` : `Tarjeta · recibo ${booking.invoiceNo}`}
        </p>
      </div>
      <Badge color="emerald" className="ml-auto">{usd(booking.total)}</Badge>
    </div>
  )
}

function MoneyPills({ booking }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <Badge color="primary">Base {usd(booking.basePrice)}</Badge>
      {booking.nightSurcharge > 0 && <Badge color="amber"><Moon size={10} /> +{usd(booking.nightSurcharge)} nocturno</Badge>}
      <Badge color="emerald">Ganas {usd(booking.doctorEarning)}</Badge>
    </div>
  )
}

/* ═══════════════════════ Bandeja ═══════════════════════ */
function Inbox() {
  const { currentUser, state } = useApp()
  const mine = state.bookings.filter((b) => b.doctorId === currentUser.id)
  const requests = mine.filter((b) => b.status === 'pending')
  const active = mine.filter((b) => ['confirmed', 'in_progress'].includes(b.status))
  return (
    <div className="space-y-4">
      <h2 className="font-bold text-slate-800 text-sm px-1">Citas solicitadas ({requests.length})</h2>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {requests.map((b) => <RequestCard key={b.id} booking={b} />)}
      </div>
      {requests.length === 0 && (
        <EmptyState icon={CalendarCheck} title="Sin solicitudes pendientes" subtitle="Cuando un paciente reserve contigo, aparecerá aquí al instante." />
      )}
      <h2 className="font-bold text-slate-800 text-sm px-1 pt-2">Citas activas ({active.length})</h2>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {active.map((b) => <ActiveCard key={b.id} booking={b} />)}
      </div>
      {active.length === 0 && <p className="text-xs text-slate-400 px-1">Ninguna cita confirmada por ahora. Las atendidas pasan a la pestaña "Atendidos".</p>}
    </div>
  )
}

function RequestCard({ booking }) {
  const { updateBooking } = useApp()
  return (
    <Card className="p-4 space-y-3">
      <BookingDetails booking={booking} />
      <MoneyPills booking={booking} />
      <div className="flex gap-2">
        <Button size="sm" variant="emerald" onClick={() => updateBooking(booking.id, { status: 'confirmed' })}>
          <CheckCircle2 size={14} /> Aceptar
        </Button>
        <Button size="sm" variant="ghost" onClick={() => updateBooking(booking.id, { status: 'cancelled' })}>
          <XCircle size={14} /> Rechazar
        </Button>
      </div>
    </Card>
  )
}

function ActiveCard({ booking }) {
  const [open, setOpen] = useState(false)
  const { updateBooking } = useApp()
  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <StatusBadge status={booking.status} />
        <MoneyPills booking={booking} />
      </div>
      <BookingDetails booking={booking} />
      <div className="flex flex-wrap gap-2">
        {booking.status === 'confirmed' && (
          <Button size="sm" variant="amber" onClick={() => updateBooking(booking.id, { status: 'in_progress' })}>
            <Clock size={14} /> Iniciar atención
          </Button>
        )}
        <Button size="sm" onClick={() => setOpen(true)}>
          <BadgeCheck size={14} /> Marcar como atendida
        </Button>
        <CertificateControls booking={booking} />
      </div>
      {open && <CompleteModal booking={booking} onClose={() => setOpen(false)} />}
    </Card>
  )
}

function CompleteModal({ booking, onClose }) {
  const { completeVisit } = useApp()
  const [diagnosis, setDiagnosis] = useState('')
  const [prescription, setPrescription] = useState('')
  const [clinicalNotes, setClinicalNotes] = useState('')
  return (
    <Modal open onClose={onClose} title="Marcar como atendida">
      <div className="space-y-4">
        <p className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3">
          Al finalizar se acredita <b>{usd(booking.doctorEarning)}</b> a tu saldo (93% de la base{booking.nightSurcharge > 0 ? ' + recargo nocturno 100%' : ''}) y el paciente pasa a "Atendidos".
        </p>
        <Input label="Diagnóstico" placeholder="Ej.: Faringitis viral" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} />
        <label className="block">
          <span className="block text-xs font-semibold text-slate-600 mb-1.5">Prescripción</span>
          <textarea rows={3} value={prescription} onChange={(e) => setPrescription(e.target.value)}
            placeholder="Medicamentos e indicaciones…"
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" />
        </label>
        <label className="block">
          <span className="block text-xs font-semibold text-slate-600 mb-1.5">Notas clínicas (opcional · visibles para otros médicos)</span>
          <textarea rows={2} value={clinicalNotes} onChange={(e) => setClinicalNotes(e.target.value)}
            placeholder="Antecedentes, hallazgos, alergias detectadas, recomendaciones…"
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" />
        </label>
        {booking.certificateRequested && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">
            El paciente pidió certificado: podrás entregarlo y firmarlo desde la pestaña "Atendidos".
          </p>
        )}
        <Button className="w-full" variant="emerald" disabled={!diagnosis.trim()}
          onClick={() => { completeVisit(booking.id, { diagnosis, prescription, clinicalNotes }); onClose() }}>
          <CheckCircle2 size={16} /> Finalizar y acreditar {usd(booking.doctorEarning)}
        </Button>
      </div>
    </Modal>
  )
}

/* ═══════════════════════ Certificado médico express ═══════════════════════ */
function CertificateControls({ booking }) {
  const [open, setOpen] = useState(false)
  const status = certStatus(booking)
  if (!booking.certificateRequested && status === 'none') return null

  const label =
    status === 'none' ? 'Entregar certificado médico' : status === 'delivered' ? 'Firmar certificado' : 'Ver certificado'
  return (
    <>
      <Button size="sm" variant={status === 'signed' ? 'outline' : 'emerald'} onClick={() => setOpen(true)}>
        <FileText size={13} /> {label}
      </Button>
      {status === 'delivered' && <Badge color="amber">Entregado · sin firmar</Badge>}
      {status === 'signed' && <Badge color="emerald"><PenLine size={10} /> Firmado</Badge>}
      {open && <CertificateModal bookingId={booking.id} onClose={() => setOpen(false)} />}
    </>
  )
}

function CertificateModal({ bookingId, onClose }) {
  const { state, currentUser, deliverCertificate, signCertificate } = useApp()
  const toast = useToast()
  const booking = state.bookings.find((b) => b.id === bookingId)
  const titular = state.users[booking.patientId]
  const status = certStatus(booking)
  const data0 = booking.certificateData || {}
  const [diagnosis, setDiagnosis] = useState(data0.diagnosis || booking.diagnosis || booking.reason || '')
  const [restDays, setRestDays] = useState(data0.restDays ?? 1)
  const [notes, setNotes] = useState(data0.notes || '')
  const editable = status === 'none'

  const pdfBooking = { ...booking, certificateData: editable ? { diagnosis, restDays, notes } : data0 }

  return (
    <Modal open onClose={onClose} title="Certificado médico express">
      <div className="space-y-4">
        {/* Plantilla */}
        <div className="border-2 border-slate-200 rounded-2xl p-4 bg-white text-xs space-y-2.5">
          <div className="flex justify-between items-start border-b pb-2">
            <p className="font-bold text-primary text-sm">MediGo · Certificado Médico</p>
            <p className="text-[10px] text-slate-400">REF {booking.invoiceNo}</p>
          </div>
          <p className="text-slate-600">
            Certifico que <b>{cleanName(booking.patientName)}</b>{booking.age ? `, de ${booking.age} años,` : ''} fue atendido/a el {fmtDate(booking.date)} ({booking.modality}).
          </p>
          {editable ? (
            <>
              <Input label="Diagnóstico" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} />
              <Input label="Días de reposo (0 = sin reposo)" type="number" min="0" value={restDays} onChange={(e) => setRestDays(e.target.value)} />
              <Input label="Observaciones" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej.: Apto para retomar actividades" />
            </>
          ) : (
            <div className="space-y-1">
              <p><b>Diagnóstico:</b> {data0.diagnosis || booking.diagnosis || booking.reason}</p>
              <p><b>Reposo:</b> {Number(data0.restDays) > 0 ? `${data0.restDays} día(s)` : 'No requiere reposo'}</p>
              <p><b>Observaciones:</b> {data0.notes || '—'}</p>
            </div>
          )}
          <div className="pt-4 text-center">
            <div className="h-9 flex items-end justify-center">
              {status === 'signed' ? (
                <span data-testid="signature" className="text-2xl text-primary" style={{ fontFamily: '"Brush Script MT","Segoe Script",cursive' }}>
                  {booking.certificateSignedBy || currentUser.name}
                </span>
              ) : (
                <span className="text-[10px] italic text-amber-600">{status === 'delivered' ? 'Pendiente de firma' : ''}</span>
              )}
            </div>
            <div className="border-t border-slate-300 w-48 mx-auto mt-1 pt-1">
              <p className="font-semibold text-slate-700">{currentUser.name}</p>
              <p className="text-[10px] text-slate-400">{currentUser.specialty} · Matr. {currentUser.license}</p>
            </div>
          </div>
        </div>

        {/* Acciones por etapa */}
        {status === 'none' && (
          <Button className="w-full" variant="emerald"
            onClick={() => {
              deliverCertificate(booking.id, { diagnosis, restDays: Number(restDays) || 0, notes })
              toast(`Certificado entregado a ${titular?.name}. Falta firmarlo.`)
            }}>
            <FileText size={16} /> Entregar certificado médico
          </Button>
        )}
        {status === 'delivered' && (
          <Button className="w-full" onClick={() => { signCertificate(booking.id); toast('Certificado firmado con tu nombre.') }}>
            <PenLine size={16} /> Firmar
          </Button>
        )}
        {status !== 'none' && (
          <div className="grid grid-cols-3 gap-2">
            <Button size="sm" variant="outline" onClick={() => generateCertificatePDF({ booking: pdfBooking, patient: titular, doctor: currentUser, mode: 'view' })}>
              <Eye size={13} /> Ver
            </Button>
            <Button size="sm" variant="outline" onClick={() => generateCertificatePDF({ booking: pdfBooking, patient: titular, doctor: currentUser, mode: 'print' })}>
              <Printer size={13} /> Imprimir
            </Button>
            <Button size="sm" variant="outline" onClick={() => generateCertificatePDF({ booking: pdfBooking, patient: titular, doctor: currentUser })}>
              <Download size={13} /> PDF
            </Button>
          </div>
        )}
      </div>
    </Modal>
  )
}

/* ═══════════════════════ Facturación por atención ═══════════════════════ */
function InvoiceActions({ booking }) {
  const { state, currentUser, updateBooking } = useApp()
  const toast = useToast()
  const titular = state.users[booking.patientId]
  const args = { booking, patient: titular, doctor: currentUser }
  const to = booking.emailInvoice || titular?.email
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge color="slate"><Receipt size={10} /> {booking.invoiceNo}</Badge>
      <Button size="sm" variant="outline" onClick={() => generateInvoicePDF({ ...args, mode: 'view' })}><Eye size={13} /> Ver</Button>
      <Button size="sm" variant="outline" onClick={() => generateInvoicePDF({ ...args, mode: 'print' })}><Printer size={13} /> Imprimir</Button>
      <Button size="sm" variant="outline" onClick={() => generateInvoicePDF(args)}><Download size={13} /> PDF</Button>
      <Button size="sm" variant="outline"
        onClick={() => {
          updateBooking(booking.id, { invoiceEmailedAt: new Date().toISOString(), invoiceEmailedTo: to })
          toast(`Factura ${booking.invoiceNo} enviada a ${to} (simulado)`)
        }}>
        <Mail size={13} /> Enviar
      </Button>
      {booking.invoiceEmailedAt && <Badge color="emerald">Enviada a {booking.invoiceEmailedTo}</Badge>}
    </div>
  )
}

/* ═══════════════════════ Pacientes atendidos e historial familiar ═══════════════════════ */
function PatientsTab() {
  const { currentUser, state } = useApp()
  const [selected, setSelected] = useState(null)

  const completed = useMemo(
    () => state.bookings
      .filter((b) => b.doctorId === currentUser.id && b.status === 'completed')
      .sort((a, b) => (b.completedAt || b.date).localeCompare(a.completedAt || a.date)),
    [state.bookings, currentUser.id]
  )

  // Agrupar por titular (cuenta del paciente)
  const titulars = useMemo(() => {
    const map = new Map()
    completed.forEach((b) => {
      if (!map.has(b.patientId)) map.set(b.patientId, [])
      map.get(b.patientId).push(b)
    })
    return [...map.entries()].map(([id, list]) => ({ id, user: state.users[id], list }))
  }, [completed, state.users])

  const current = titulars.find((t) => t.id === selected) || null

  if (titulars.length === 0) {
    return <EmptyState icon={Users2} title="Aún no tienes pacientes atendidos" subtitle="Cuando marques una cita como atendida, el paciente aparecerá aquí con su historial." />
  }

  return (
    <div className="grid lg:grid-cols-3 gap-4">
      <div className="space-y-2">
        <h2 className="font-bold text-slate-800 text-sm px-1">Pacientes atendidos ({titulars.length})</h2>
        {titulars.map((t) => (
          <button key={t.id} onClick={() => setSelected(t.id)} className="w-full text-left">
            <Card className={`p-3.5 flex items-center gap-3 transition ${selected === t.id ? 'ring-2 ring-primary' : 'hover:border-primary/40'}`}>
              <DoctorAvatar src={t.user?.avatar} size={44} />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sm text-slate-800 truncate">{t.user?.name}</p>
                <p className="text-[11px] text-slate-400">{t.list.length} atención(es) · última {fmtDate(t.list[0].completedAt || t.list[0].date)}</p>
              </div>
              <Badge color="primary">Ver historial</Badge>
            </Card>
          </button>
        ))}
      </div>
      <div className="lg:col-span-2">
        {current ? <PatientHistory titular={current} /> : (
          <EmptyState icon={HeartPulse} title="Selecciona un paciente" subtitle="Verás su historial de atenciones con fechas y parentescos (titular, hijos, esposa/o…)." />
        )}
      </div>
    </div>
  )
}

function PatientHistory({ titular }) {
  const { currentUser, state, setFollowUp, clearFollowUp } = useApp()
  const [followModal, setFollowModal] = useState(null)
  const [histOpen, setHistOpen] = useState(false)
  const titularName = titular.user?.name

  // Agrupar por persona atendida (titular y familiares)
  const persons = useMemo(() => {
    const map = new Map()
    titular.list.forEach((b) => {
      const name = cleanName(b.patientName)
      if (!map.has(name)) map.set(name, { name, relation: relationOf(b, titularName), age: b.age, list: [] })
      map.get(name).list.push(b)
    })
    return [...map.values()]
  }, [titular.list, titularName])

  // Resumen por parentesco
  const byRelation = persons.reduce((acc, p) => ({ ...acc, [p.relation]: (acc[p.relation] || 0) + p.list.length }), {})

  const followId = (name) => `fu-${currentUser.id}-${titular.id}-${name}`
  const followOf = (name) => (state.followUps || []).find((f) => f.id === followId(name))

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex items-center gap-3">
          <DoctorAvatar src={titular.user?.avatar} size={52} />
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900">{titularName}</h3>
            <p className="text-xs text-slate-500">{titular.user?.phone} · {titular.user?.address}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 mt-3">
          <span className="text-[11px] font-bold text-slate-400 uppercase mr-1 self-center">Historial familiar:</span>
          {Object.entries(byRelation).map(([rel, n]) => (
            <Badge key={rel} color="primary">{rel} · {n}</Badge>
          ))}
        </div>
        <Button size="sm" variant="outline" className="w-full sm:w-auto mt-3" onClick={() => setHistOpen(true)}>
          <ClipboardList size={14} /> Historia clínica completa (todos los médicos)
        </Button>
        {histOpen && <ClinicalHistoryModal patientId={titular.id} onClose={() => setHistOpen(false)} />}
      </Card>

      {persons.map((p) => {
        const fu = followOf(p.name)
        return (
          <Card key={p.name} className="p-4">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <p className="font-bold text-sm text-slate-800">{p.name} <Badge color="primary">{p.relation}</Badge></p>
                <p className="text-[11px] text-slate-400">{p.age ? `${p.age} años · ` : ''}{p.list.length} atención(es)</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-500">Seguimiento</span>
                <button
                  role="switch"
                  aria-checked={!!fu}
                  aria-label={`Seguimiento ${p.name}`}
                  onClick={() => (fu ? clearFollowUp(fu.id) : setFollowModal({ person: p }))}
                >
                  {fu ? <ToggleRight size={36} className="text-emerald2" /> : <ToggleLeft size={36} className="text-slate-300" />}
                </button>
              </div>
            </div>
            {fu && (
              <div className="mt-2 flex items-center gap-2 bg-emerald-50 text-emerald-700 rounded-xl px-3 py-2 text-xs font-semibold">
                <CalendarPlus size={14} /> Próxima atención: {fmtDate(fu.date)} · {fu.time}
                <button className="ml-auto underline" onClick={() => setFollowModal({ person: p, edit: fu })}>Cambiar</button>
              </div>
            )}

            <div className="mt-3 space-y-3">
              {p.list.map((b) => (
                <div key={b.id} className="border border-slate-200 rounded-2xl p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <p className="text-xs font-bold text-slate-700">{fmtDate(b.completedAt || b.date)} · {b.modality}</p>
                    <div className="flex items-center gap-1.5">
                      {b.rating && <Badge color="amber"><Star size={10} /> {b.rating}/5</Badge>}
                      <Badge color="emerald">+{usd(b.doctorEarning)}</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600"><b>Motivo:</b> {b.reason}</p>
                  {b.diagnosis && <p className="text-xs text-slate-600"><b>Diagnóstico:</b> {b.diagnosis}</p>}
                  {b.prescription && <p className="text-xs text-slate-600"><b>Prescripción:</b> {b.prescription}</p>}
                  {b.clinicalNotes && <p className="text-xs text-slate-600"><b>Notas clínicas:</b> {b.clinicalNotes}</p>}
                  <div className="flex flex-wrap items-center gap-2">
                    <CertificateControls booking={b} />
                  </div>
                  <InvoiceActions booking={b} />
                </div>
              ))}
            </div>
          </Card>
        )
      })}

      {followModal && (
        <FollowUpModal
          person={followModal.person}
          initial={followModal.edit}
          onClose={() => setFollowModal(null)}
          onSave={(date, time) => {
            setFollowUp({ doctorId: currentUser.id, patientId: titular.id, patientName: followModal.person.name, relation: followModal.person.relation, date, time })
            setFollowModal(null)
          }}
        />
      )}
    </div>
  )
}

function FollowUpModal({ person, initial, onClose, onSave }) {
  const today = new Date().toISOString().slice(0, 10)
  const [date, setDate] = useState(initial?.date || today)
  const [time, setTime] = useState(initial?.time || '10:00')
  return (
    <Modal open onClose={onClose} title={`Seguimiento · ${person.name}`}>
      <div className="space-y-4">
        <p className="text-xs text-slate-500">Agenda la próxima atención de {person.name} ({person.relation}). El paciente la verá en su app.</p>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Fecha" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
          <Input label="Hora" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
        <Button className="w-full" variant="emerald" disabled={!date || !time} onClick={() => onSave(date, time)}>
          <CalendarPlus size={16} /> Agendar seguimiento
        </Button>
      </div>
    </Modal>
  )
}

/* ═══════════════════════ Membresía ═══════════════════════ */
function MembershipTab() {
  const { currentUser, state, payMembership, simulateMembership } = useApp()
  const toast = useToast()
  const ms = membershipStatus(currentUser)
  const [planId, setPlanId] = useState('semester')
  const [method, setMethod] = useState('card')
  const [voucher, setVoucher] = useState(null)
  const [card, setCard] = useState({ holder: currentUser.name, number: '' })
  const plan = planById(planId)
  const payments = (state.membershipPayments || []).filter((p) => p.doctorId === currentUser.id)
  const end = currentUser.membership?.paidUntil

  const statusCopy = {
    active: `Activa · vence el ${end ? fmtDate(end) : '—'} (${ms.daysLeft} día(s))`,
    grace: `En espera / Prórroga · ${ms.graceLeft} día(s) para pagar`,
    inactive: 'Inactivo · fuera del catálogo',
    none: 'Sin membresía',
  }[ms.key]

  function pay() {
    payMembership(currentUser.id, planId, method, method === 'transfer' ? voucher : null, { cardLast4: card.number.slice(-4) || '4242' })
    setVoucher(null)
    toast(`Pago de ${usd(plan.price)} recibido. Membresía ${plan.label.toLowerCase()} activa.`)
  }

  return (
    <div className="grid lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 space-y-4">
        <Card className="p-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase">Estado de membresía</p>
              <p data-testid="ms-status" className="font-bold text-slate-900 mt-0.5">{statusCopy}</p>
              <p className="text-[11px] text-slate-400">Plan actual: {planLabel(currentUser.membership?.plan)}</p>
            </div>
            <Badge color={ms.color}>{ms.label}</Badge>
          </div>
        </Card>

        <Card className="p-4 space-y-4">
          <h3 className="font-bold text-sm text-slate-800">Elige tu plan</h3>
          <div className="grid sm:grid-cols-3 gap-2">
            {PLANS.map((p) => (
              <button key={p.id} onClick={() => setPlanId(p.id)}
                className={`relative p-3.5 rounded-2xl border-2 text-left transition ${planId === p.id ? 'border-primary bg-primary-light' : 'border-slate-200'}`}>
                {p.promo && <span className="absolute -top-2 right-3 bg-amber2 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">Promoción</span>}
                <p className="text-xs font-bold text-slate-500">{p.label}</p>
                <p className="text-2xl font-bold text-primary">${p.price}</p>
                <p className="text-[11px] text-slate-400">{p.period}</p>
              </button>
            ))}
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-600 mb-1.5">Método de pago</span>
            <div className="grid grid-cols-2 gap-2">
              {[['card', CreditCard, 'Tarjeta de débito'], ['transfer', Banknote, 'Transferencia']].map(([k, Icon, l]) => (
                <button key={k} onClick={() => setMethod(k)}
                  className={`p-3 rounded-xl border-2 text-left ${method === k ? 'border-primary bg-primary-light' : 'border-slate-200'}`}>
                  <Icon size={18} className={method === k ? 'text-primary' : 'text-slate-400'} />
                  <p className="text-xs font-bold text-slate-800 mt-1">{l}</p>
                </button>
              ))}
            </div>
          </div>

          {method === 'card' ? (
            <div className="space-y-3 border-2 border-slate-100 rounded-2xl p-3">
              <Input label="Titular de la tarjeta" value={card.holder} onChange={(e) => setCard({ ...card, holder: e.target.value })} />
              <Input label="Número (simulado)" placeholder="4242 4242 4242 4242" value={card.number}
                onChange={(e) => setCard({ ...card, number: e.target.value.replace(/\D/g, '').slice(0, 16) })} />
            </div>
          ) : (
            <div className="border-2 border-slate-100 rounded-2xl p-3">
              <VoucherPicker selectedId={voucher?.id} onSelect={setVoucher} />
            </div>
          )}

          <Button className="w-full" variant="emerald" onClick={pay} disabled={method === 'transfer' && !voucher}>
            {method === 'transfer' && !voucher ? 'Selecciona un voucher' : `Pagar ${usd(plan.price)} · ${plan.label}`}
          </Button>
          <p className="text-[10px] text-slate-400 text-center">Todo pago ingresa a la empresa dueña de la app. Prototipo: no se procesa ningún cobro real.</p>
        </Card>

        <Card className="p-4">
          <h3 className="font-bold text-sm text-slate-800 mb-2">Historial de pagos</h3>
          {payments.length === 0 && <p className="text-xs text-slate-400">Aún no registras pagos de membresía.</p>}
          <div className="space-y-2">
            {payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between bg-slate-50 rounded-xl px-3 py-2 text-xs">
                <div>
                  <p className="font-bold text-slate-700">{planLabel(p.plan)} · {usd(p.amount)}</p>
                  <p className="text-slate-400">{fmtDate(p.date)} · {p.method === 'card' ? 'Tarjeta' : `Transferencia (${p.voucherRef})`}</p>
                </div>
                <Badge color="emerald">Hasta {fmtDate(p.paidUntil)}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="space-y-4">
        <Card className="p-4">
          <h3 className="font-bold text-sm text-slate-800 mb-2">Reglas</h3>
          <ul className="text-xs text-slate-500 space-y-1.5 list-disc pl-4">
            <li>Paga desde <b>{RENEW_WINDOW_DAYS} días antes</b> del siguiente periodo.</li>
            <li>Si vence, pasas a <b>En espera / Prórroga</b> por <b>2 días máximo</b> y sigues visible.</li>
            <li>Si pasan esos 2 días sin pago, quedas <b>Inactivo</b> y sales del catálogo automáticamente.</li>
          </ul>
        </Card>
        <Card className="p-4 border-dashed border-2 border-amber-300 bg-amber-50/40">
          <h3 className="font-bold text-sm text-amber-800 mb-1 flex items-center gap-1.5"><FlaskConical size={14} /> Simulación (demo)</h3>
          <p className="text-[11px] text-amber-700 mb-3">Mueve la fecha de vencimiento de tu membresía para probar las reglas.</p>
          <div className="grid grid-cols-2 gap-2">
            <Button size="sm" variant="outline" onClick={() => simulateMembership(currentUser.id, 'in4days')}>Faltan 4 días</Button>
            <Button size="sm" variant="outline" onClick={() => simulateMembership(currentUser.id, 'expireNow')}>Vencer ahora</Button>
            <Button size="sm" variant="outline" onClick={() => simulateMembership(currentUser.id, 'day1')}>Avanzar 1 día</Button>
            <Button size="sm" variant="outline" onClick={() => simulateMembership(currentUser.id, 'day3')}>Avanzar 3 días</Button>
          </div>
        </Card>
      </div>
    </div>
  )
}

/* ═══════════════════════ Perfil ═══════════════════════ */
function ProfileTab() {
  const { currentUser, updateDoctor, state, logout } = useApp()
  const [form, setForm] = useState({
    specialty: currentUser.specialty,
    basePrice: currentUser.basePrice,
    bio: currentUser.bio,
    is24_7: currentUser.is24_7,
    modalidad: currentUser.modalidad || 'Híbrido',
    scheduleStart: currentUser.scheduleStart,
    scheduleEnd: currentUser.scheduleEnd,
  })
  const [saved, setSaved] = useState(false)

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Card className="p-4 space-y-4">
        <div className="flex items-center gap-4">
          <DoctorAvatar src={currentUser.avatar} size={64} />
          <div>
            <h3 className="font-bold text-slate-900">{currentUser.name}</h3>
            <p className="text-xs text-slate-500">{currentUser.email} · {currentUser.city}</p>
            <div className="flex gap-1.5 mt-1.5">
              <Badge color="primary"><Stethoscope size={10} /> {form.specialty}</Badge>
              {currentUser.is24_7 && <Badge color="amber"><Clock size={10} /> 24/7</Badge>}
            </div>
          </div>
        </div>
        <div className="border-t pt-3 space-y-1.5">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Documentos de respaldo</p>
          {(currentUser.documents || []).map((d, i) => (
            <div key={i} className="flex items-center gap-2 bg-slate-50 rounded-xl p-2">
              <img src={d.url} alt="" className="w-10 h-8 rounded object-cover" />
              <p className="text-xs font-semibold text-slate-700 flex-1 truncate">{d.type} · <span className="font-mono text-slate-400">{d.code}</span></p>
              <Badge color={d.verified ? 'emerald' : 'amber'}>{d.verified ? 'Verificado' : 'Pendiente'}</Badge>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-4 space-y-4">
        <h3 className="font-bold text-sm text-slate-800">Datos profesionales</h3>
        <Select label="Especialidad" value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })}>
          {SPECIALTIES.map((s) => <option key={s}>{s}</option>)}
        </Select>
        <Input label="Tarifa base por consulta (USD)" type="number" min="1" value={form.basePrice}
          onChange={(e) => setForm({ ...form, basePrice: +e.target.value })} />
        <div className="p-3 bg-primary-light/50 rounded-xl text-xs text-primary font-medium">
          Con tarifa ${form.basePrice}: recibes {usd(form.basePrice * 0.93)} · la app retiene {usd(form.basePrice * 0.07)}. Domicilio nocturno 24/7: +{usd(state.config.nightSurcharge)} extra para ti.
        </div>
        <label className="block">
          <span className="block text-xs font-semibold text-slate-600 mb-1.5">Biografía</span>
          <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" />
        </label>
        <div>
          <span className="block text-xs font-semibold text-slate-600 mb-1.5">Modalidad de atención</span>
          <div className="grid grid-cols-3 gap-2">
            {['Solo Domicilio', 'Solo Consultorio', 'Híbrido'].map((m) => (
              <button key={m} onClick={() => setForm({ ...form, modalidad: m })}
                className={`p-2.5 rounded-xl text-xs font-bold border-2 transition ${form.modalidad === m ? 'border-primary bg-primary-light text-primary' : 'border-slate-200 text-slate-400'}`}>
                {m}
              </button>
            ))}
          </div>
        </div>
        <label className="flex items-center justify-between p-3 bg-amber-50 border border-amber-200 rounded-xl cursor-pointer">
          <div>
            <p className="text-xs font-bold text-amber-700">Médico 24/7</p>
            <p className="text-[10px] text-amber-600">Habilita domicilios nocturnos con recargo 100% para ti</p>
          </div>
          <input type="checkbox" checked={form.is24_7} onChange={(e) => setForm({ ...form, is24_7: e.target.checked })} className="w-5 h-5 accent-amber2" />
        </label>
        {!form.is24_7 && (
          <div className="grid grid-cols-2 gap-3">
            <Input label="Horario desde" type="time" value={form.scheduleStart} onChange={(e) => setForm({ ...form, scheduleStart: e.target.value })} />
            <Input label="Horario hasta" type="time" value={form.scheduleEnd} onChange={(e) => setForm({ ...form, scheduleEnd: e.target.value })} />
          </div>
        )}
        <Button className="w-full" onClick={() => { updateDoctor(currentUser.id, form); setSaved(true); setTimeout(() => setSaved(false), 1500) }}>
          {saved ? 'Guardado ✓' : 'Guardar cambios'}
        </Button>
        <Button className="w-full" variant="outline" onClick={logout}>
          <LogOut size={16} /> Cerrar sesión
        </Button>
      </Card>
    </div>
  )
}
