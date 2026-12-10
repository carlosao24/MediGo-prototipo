import React, { useMemo, useState } from 'react'
import {
  Search, MapPin, CalendarDays, FileText, Home, Clock, Star,
  Stethoscope, Download, CreditCard, Banknote, CheckCircle2,
  Moon, User, HeartPulse, FileCheck2, PencilLine, Users2, Compass, LogOut,
} from 'lucide-react'
import BrandLogo from '../components/BrandLogo'
import BottomNav from '../components/BottomNav'
import { useApp } from '../context/AppContext'
import { computeBookingMoney, isNightHour, usd, fmtDate } from '../utils/pricing'
import { servicesFor, SPECIALTIES } from '../data/mockData'
import { generateInvoicePDF, generateCertificatePDF } from '../components/pdf'
import VoucherPicker from '../components/VoucherPicker'
import { inCatalog } from '../utils/membership'
import {
  Card, Button, Badge, StatusBadge, Input, Select, EmptyState,
  Modal, DoctorAvatar, Stars,
} from '../components/ui'

const TABS = [
  { id: 'home', label: 'Explorar', icon: Compass },
  { id: 'bookings', label: 'Mis citas', icon: CalendarDays },
  { id: 'doctors', label: 'Mis médicos', icon: Stethoscope },
  { id: 'profile', label: 'Perfil', icon: User },
]

// Deriva ciudad desde texto libre de dirección
function cityFromAddress(addr = '') {
  const a = addr.toLowerCase()
  if (a.includes('guayaquil')) return 'Guayaquil'
  if (a.includes('cuenca')) return 'Cuenca'
  return 'Quito'
}

export default function PatientApp() {
  const [tab, setTab] = useState('home')

  return (
    <div className="min-h-screen bg-surface pb-24 max-w-5xl mx-auto">
      <PatientHeader onProfile={() => setTab('profile')} />
      <main className="p-4">
        {tab === 'home' && <CatalogTab onBooked={() => setTab('bookings')} />}
        {tab === 'bookings' && <BookingsTab />}
        {tab === 'doctors' && <MyDoctorsTab />}
        {tab === 'profile' && <ProfileTab />}
      </main>
      <BottomNav items={TABS} active={tab} onChange={setTab} innerClassName="max-w-5xl" />
    </div>
  )
}

function PatientHeader({ onProfile }) {
  const { currentUser } = useApp()
  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-100 px-4 py-2.5 flex items-center justify-between">
      <BrandLogo size={30} />
      <button onClick={onProfile} aria-label="Ir a mi perfil" className="shrink-0">
        <img src={currentUser.avatar} alt="" className="w-9 h-9 rounded-xl object-cover border border-slate-200" />
      </button>
    </header>
  )
}

/* ── Perfil / cerrar sesión ─────────────────────────────────────────────── */
function ProfileTab() {
  const { currentUser, logout } = useApp()
  const rows = [
    ['Correo', currentUser.email],
    ['Teléfono', currentUser.phone || '—'],
    ['Dirección', currentUser.address || 'Aún no agregada (hazlo en Explorar)'],
  ]
  return (
    <div className="space-y-4 max-w-xl mx-auto">
      <Card className="p-5 flex items-center gap-4">
        <img src={currentUser.avatar} alt="" className="w-16 h-16 rounded-2xl object-cover" />
        <div className="min-w-0">
          <p className="text-[11px] text-slate-400 font-semibold uppercase">Paciente</p>
          <h2 className="font-bold text-slate-900 text-lg leading-tight truncate">{currentUser.name}</h2>
          <p className="text-xs text-slate-500 font-mono">@{currentUser.username}</p>
        </div>
      </Card>
      <Card className="p-4">
        {rows.map(([l, v]) => (
          <div key={l} className="flex justify-between gap-4 py-2.5 border-b last:border-0 text-sm">
            <span className="text-slate-500 shrink-0">{l}</span>
            <span className="font-semibold text-slate-700 text-right break-words min-w-0">{v}</span>
          </div>
        ))}
      </Card>
      <Button variant="outline" className="w-full" size="lg" onClick={logout}>
        <LogOut size={16} /> Cerrar sesión
      </Button>
    </div>
  )
}

/* ── 1. Módulo de dirección obligatorio ─────────────────────────────────── */
function AddressModule() {
  const { currentUser, updatePatient } = useApp()
  const [value, setValue] = useState(currentUser.address || '')
  const [editing, setEditing] = useState(!currentUser.address)

  function save() {
    if (!value.trim()) return
    updatePatient(currentUser.id, { address: value.trim() })
    setEditing(false)
  }

  if (editing) {
    return (
      <Card className="p-4 border-amber-200 bg-amber-50/60">
        <div className="flex items-center gap-2 mb-2">
          <MapPin size={16} className="text-amber2" />
          <h3 className="text-sm font-bold text-slate-800">Agregar dirección</h3>
          <Badge color="amber">Requerido</Badge>
        </div>
        <p className="text-xs text-slate-500 mb-3">
          Necesitamos tu dirección para mostrarte los médicos cercanos y atender domicilios.
        </p>
        <div className="flex gap-2">
          <input
            value={value}
            autoFocus={!!currentUser.address}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && save()}
            placeholder="Ej.: Av. 6 de Diciembre N23-45, Quito"
            className="flex-1 px-3.5 py-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <Button onClick={save} disabled={!value.trim()}>Agregar</Button>
        </div>
      </Card>
    )
  }

  return (
    <Card className="p-4 flex items-center justify-between">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-2xl bg-emerald-50 flex items-center justify-center shrink-0">
          <MapPin size={18} className="text-emerald2" />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Mi dirección</p>
          <p className="text-sm font-semibold text-slate-700 truncate">{currentUser.address}</p>
          <p className="text-[11px] text-slate-400">Cerca de {cityFromAddress(currentUser.address)}</p>
        </div>
      </div>
      <button
        onClick={() => setEditing(true)}
        className="p-2 rounded-xl text-slate-400 hover:text-primary hover:bg-primary-light/60"
        aria-label="Editar dirección"
      >
        <PencilLine size={16} />
      </button>
    </Card>
  )
}

/* ── 2-3. Catálogo, búsqueda y tarjetas de médicos ───────────────────────── */
function CatalogTab({ onBooked }) {
  const { currentUser, state } = useApp()
  const [search, setSearch] = useState('')
  const [specialty, setSpecialty] = useState('')
  const [allCities, setAllCities] = useState(false)
  const [bookingDoctor, setBookingDoctor] = useState(null)

  const myCity = cityFromAddress(currentUser.address)
  const eligible = Object.values(state.users).filter(
    (u) =>
      inCatalog(u) &&        // aprobado por Admin + membresía activa o en prórroga
      u.available === true   // disponible (no ocupado)
  )
  const near = eligible.filter((d) => d.city === myCity)
  const pool = allCities ? eligible : near

  const filtered = pool.filter((d) => {
    const q = search.trim().toLowerCase()
    const matchQ = !q || d.name.toLowerCase().includes(q) || d.specialty.toLowerCase().includes(q)
    const matchS = !specialty || d.specialty === specialty
    return matchQ && matchS
  })

  return (
    <div className="space-y-4">
      {/* Dirección */}
      <AddressModule />

      {/* Búsqueda */}
      <Input
        icon={Search}
        placeholder="Buscar por médico o especialidad…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* Especialidades */}
      <div
        data-testid="specialty-carousel"
        className="flex flex-nowrap gap-2 overflow-x-auto no-scrollbar scrollbar-hide -mx-4 px-4 scroll-px-4 pb-1 snap-x"
      >
        <button
          onClick={() => setSpecialty('')}
          className={`shrink-0 snap-start px-3.5 py-2 rounded-full text-xs font-bold border-2 transition whitespace-nowrap ${!specialty ? 'border-primary bg-primary-light text-primary' : 'border-slate-200 text-slate-500'}`}
        >
          Todas
        </button>
        {SPECIALTIES.map((s) => (
          <button
            key={s}
            onClick={() => setSpecialty(s === specialty ? '' : s)}
            className={`shrink-0 snap-start px-3.5 py-2 rounded-full text-xs font-bold border-2 transition whitespace-nowrap ${specialty === s ? 'border-primary bg-primary-light text-primary' : 'border-slate-200 text-slate-500'}`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Conteo / filtro ciudad */}
      <div className="flex items-center justify-between px-1">
        <h2 className="font-bold text-slate-800 text-sm">
          {allCities ? 'Todas las ciudades' : `Cerca de ${myCity}`} · {filtered.length} médicos
        </h2>
        <button onClick={() => setAllCities((v) => !v)} className="text-[11px] font-bold text-primary">
          {allCities ? 'Solo mi ciudad' : 'Ver todas las ciudades'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-start">
        {filtered.map((d) => (
          <DoctorCard key={d.id} doctor={d} onBook={() => setBookingDoctor(d)} />
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full">
            <EmptyState
              icon={Stethoscope}
              title="Sin médicos disponibles"
              subtitle="Prueba otra especialidad o amplía la búsqueda a todas las ciudades."
            />
          </div>
        )}
      </div>

      {bookingDoctor && (
        <BookingFlow
          doctor={bookingDoctor}
          onClose={() => setBookingDoctor(null)}
          onDone={() => { setBookingDoctor(null); onBooked?.() }}
        />
      )}
    </div>
  )
}

function DoctorCard({ doctor, onBook }) {
  return (
    <Card className="p-4">
      <div className="flex gap-3.5">
        <DoctorAvatar src={doctor.avatar} size={56} online={doctor.available} />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-bold text-slate-900 text-[15px] leading-snug break-words">{doctor.name}</h3>
              <p className="text-xs text-slate-500 break-words">{doctor.specialty} · {doctor.city}</p>
            </div>
            <div className="flex items-center gap-1 text-xs shrink-0">
              <Star size={12} className="fill-amber-400 text-amber-400" />
              <span className="font-bold text-slate-700">{doctor.rating}</span>
              <span className="text-slate-400">({doctor.reviews})</span>
            </div>
          </div>

          <div className="flex items-center gap-2 mt-2">
            <Stars rating={doctor.rating} size={13} />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            <Badge color="slate">{doctor.modalidad}</Badge>
            {doctor.is24_7 ? (
              <Badge color="amber"><Moon size={10} /> 24/7</Badge>
            ) : (
              <Badge color="slate"><Clock size={10} /> {doctor.scheduleStart}–{doctor.scheduleEnd}</Badge>
            )}
            <Badge color="emerald"><CheckCircle2 size={10} /> Disponible</Badge>
          </div>

          <div className="flex items-center justify-between mt-3">
            <p className="text-sm font-bold text-primary">
              {usd(doctor.basePrice)}<span className="text-xs font-medium text-slate-400"> / consulta</span>
            </p>
            <Button size="sm" onClick={onBook}>Reservar</Button>
          </div>
        </div>
      </div>
    </Card>
  )
}

/* ── 4-5. Formulario de agendamiento + pago ─────────────────────────────── */
const RELATIONS = ['Yo mismo', 'Hijo/a', 'Esposo/a', 'Padre/Madre']

function BookingFlow({ doctor, onClose, onDone }) {
  const { currentUser, state, createBooking } = useApp()
  const services = servicesFor(doctor)
  const today = new Date().toISOString().slice(0, 10)

  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    address: currentUser.address,
    patientName: currentUser.name,
    relation: 'Yo mismo',
    age: '',
    emailInvoice: currentUser.email,
    modality: services.includes('A domicilio') ? 'A domicilio' : services[0],
    date: today,
    time: '15:00',
    reason: '',
    certificateRequested: true,
  })
  const [payment, setPayment] = useState('card')
  const [voucher, setVoucher] = useState(null)
  const [done, setDone] = useState(null)
  const [card, setCard] = useState({ holder: currentUser.name, number: '' })

  const hour = parseInt(form.time.split(':')[0], 10)
  const nightEligible =
    doctor.is24_7 && form.modality === 'A domicilio' && isNightHour(hour, state.config)

  const money = computeBookingMoney({
    basePrice: doctor.basePrice,
    modality: form.modality,
    time: form.time,
    doctor24_7: doctor.is24_7,
    config: state.config,
  })

  const set = (k) => (e) => setForm({ ...form, [k]: e.target ? e.target.value : e })

  function toPayment() {
    if (!form.patientName.trim() || !form.reason.trim() || !form.age) return
    setStep(2)
  }

  function confirm() {
    if (payment === 'transfer' && !voucher) return
    const booking = createBooking({
      patient: currentUser,
      doctor,
      form,
      money,
      paymentMethod: payment === 'card' ? 'card' : 'transfer',
      voucher: payment === 'transfer' ? voucher : null,
      invoiceDownloadedAt: payment === 'card' ? new Date().toISOString() : null,
    })
    if (payment === 'card') {
      // Recibo automático con tarjeta
      generateInvoicePDF({ booking, patient: currentUser, doctor, config: state.config })
    }
    setDone(booking)
  }

  if (done) {
    return (
      <Modal open onClose={onDone} title="Cita confirmada 🎉">
        <div className="text-center py-2">
          <CheckCircle2 size={48} className="text-emerald2 mx-auto mb-3" />
          <p className="font-bold text-slate-800">¡Listo, {done.patientName}!</p>
          <p className="text-sm text-slate-500 mt-1">
            {doctor.name} · {fmtDate(done.date)} · {done.time} · {done.modality}
          </p>
          {payment === 'transfer' && (
            <p className="text-xs text-slate-500 mt-2">
              Voucher: <b>{done.voucherRef}</b> — pendiente de verificación.
            </p>
          )}
          {payment === 'card' && (
            <p className="text-xs text-slate-500 mt-2">
              Se descargó tu recibo automático ({done.invoiceNo}). La cita ya está en la bandeja del médico.
            </p>
          )}
          <div className="mt-4 bg-slate-50 rounded-2xl p-4 text-left text-sm space-y-1.5">
            <MoneyRow l="Subtotal" v={usd(done.subtotal)} />
            <MoneyRow l={`IVA (${done.ivaPct}%)`} v={usd(done.ivaAmount)} />
            <div className="border-t pt-1.5 font-bold">
              <MoneyRow l="Total pagado" v={usd(done.total)} />
            </div>
          </div>
          {done.certificateRequested && (
            <p className="text-[11px] text-emerald-600 font-semibold mt-3">
              <FileCheck2 size={11} className="inline -mt-0.5" /> Solicitaste certificado médico: lo emitirá el médico al finalizar.
            </p>
          )}
        </div>
        <Button className="w-full mt-4" onClick={onDone}>Ver mis citas</Button>
      </Modal>
    )
  }

  return (
    <Modal open onClose={onClose} title={step === 1 ? 'Agendar consulta' : 'Pago y desglose'}>
      {step === 1 ? (
        <div className="space-y-4">
          {/* Precarga: titular + dirección */}
          <div className="bg-primary-light/40 rounded-2xl p-3.5 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500 font-semibold">Titular de la cuenta</span>
              <span className="font-bold text-primary">{currentUser.name}</span>
            </div>
            <div className="flex justify-between text-xs gap-3">
              <span className="text-slate-500 font-semibold shrink-0">Dirección</span>
              <span className="font-semibold text-slate-700 text-right">{form.address}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-3">
            <Input label="Nombre del paciente" value={form.patientName} onChange={set('patientName')} placeholder="¿Quién será atendido?" />
            <Select label="Parentesco" value={form.relation} onChange={set('relation')}>
              {RELATIONS.map((r) => <option key={r}>{r}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3">
            <Input label="Edad" type="number" min="0" max="120" value={form.age} onChange={set('age')} placeholder="Ej.: 38" />
            <Input label="Correo para factura" type="email" value={form.emailInvoice} onChange={set('emailInvoice')} />
          </div>

          {services.length > 1 && (
            <div>
              <span className="block text-xs font-semibold text-slate-600 mb-1.5">Modalidad</span>
              <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${services.length}, 1fr)` }}>
                {services.map((m) => (
                  <button
                    key={m}
                    onClick={() => setForm({ ...form, modality: m })}
                    className={`p-2.5 rounded-xl text-xs font-semibold border-2 transition ${form.modality === m ? 'border-primary bg-primary-light text-primary' : 'border-slate-200 text-slate-500'}`}
                  >
                    {m === 'A domicilio' ? '🏠' : m === 'Videoconsulta' ? '📹' : '🏥'} {m}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input label="Fecha" type="date" min={today} value={form.date} onChange={set('date')} />
            <Select label="Hora de la cita" value={form.time} onChange={set('time')}>
              {Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`).map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
          </div>

          {/* Simulador de horario nocturno */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] text-slate-400 font-semibold">Probar horario nocturno:</span>
            {['23:00', '02:00', '05:30'].map((t) => (
              <button
                key={t}
                onClick={() => setForm({ ...form, time: t, modality: services.includes('A domicilio') ? 'A domicilio' : form.modality })}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${form.time === t ? 'bg-amber2 text-white border-amber2' : 'border-amber-200 text-amber-600 bg-amber-50'}`}
              >
                <Moon size={10} className="inline -mt-0.5" /> {t}
              </button>
            ))}
          </div>

          {nightEligible && (
            <div className="flex gap-2 items-start bg-amber-50 border border-amber-200 rounded-xl p-3">
              <Moon size={16} className="text-amber2 mt-0.5 shrink-0" />
              <p className="text-xs text-amber-700 font-medium">
                Domicilio nocturno (22:00–06:00) con médico 24/7: aplica +{usd(state.config.nightSurcharge)}. Van 100% al médico; la comisión de la app (7% de la base) no cambia.
              </p>
            </div>
          )}

          <label className="block">
            <span className="block text-xs font-semibold text-slate-600 mb-1.5">Detalles / Síntomas *</span>
            <textarea
              rows={3}
              value={form.reason}
              onChange={set('reason')}
              placeholder="Describe los síntomas, duración, medicamentos actuales…"
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </label>

          <label className="flex items-center gap-2.5 p-3 bg-emerald-50 border border-emerald-200 rounded-xl cursor-pointer">
            <input
              type="checkbox"
              checked={form.certificateRequested}
              onChange={(e) => setForm({ ...form, certificateRequested: e.target.checked })}
              className="w-4 h-4 accent-emerald2"
            />
            <span className="text-xs font-semibold text-emerald-700">Solicitar certificado médico</span>
            <FileText size={14} className="text-emerald-600 ml-auto" />
          </label>

          <Button className="w-full" onClick={toPayment} disabled={!form.patientName.trim() || !form.reason.trim() || !form.age}>
            Continuar al pago
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Desglose */}
          <div className="bg-slate-50 rounded-2xl p-4 text-sm space-y-1.5">
            <p className="text-[11px] font-bold text-slate-400 uppercase mb-1">Desglose</p>
            <MoneyRow l={`Tarifa base (${doctor.name})`} v={usd(money.basePrice)} />
            {nightEligible && <MoneyRow l="Recargo nocturno (+$5 · 100% al médico)" v={usd(money.nightSurcharge)} highlight />}
            <div className="border-t my-1" />
            <MoneyRow l={`93% Médico${nightEligible ? ' (incluye +$5)' : ''}`} v={usd(money.doctorEarning)} />
            <MoneyRow l="7% Uso de la App (fijo)" v={usd(money.appFee)} />
            <div className="border-t my-1" />
            <MoneyRow l="Subtotal" v={usd(money.subtotal)} />
            <MoneyRow l={`IVA (${state.config.ivaPct}% configurable)`} v={usd(money.ivaAmount)} />
            <div className="border-t pt-1.5 font-bold">
              <MoneyRow l="Total a pagar" v={usd(money.total)} bold />
            </div>
          </div>

          {/* Método de pago */}
          <div>
            <span className="block text-xs font-semibold text-slate-600 mb-1.5">Método de pago</span>
            <div className="grid grid-cols-2 gap-2">
              <PayOption icon={CreditCard} label="Tarjeta débito/crédito" sub="Recibo automático" active={payment === 'card'} onClick={() => setPayment('card')} />
              <PayOption icon={Banknote} label="Transferencia" sub="Voucher" active={payment === 'transfer'} onClick={() => setPayment('transfer')} />
            </div>
          </div>

          {payment === 'card' && (
            <div className="space-y-3 border-2 border-slate-100 rounded-2xl p-3">
              <Input label="Titular de la tarjeta" value={card.holder} onChange={(e) => setCard({ ...card, holder: e.target.value })} />
              <Input
                label="Número (simulado)"
                value={card.number}
                onChange={(e) => setCard({ ...card, number: e.target.value.replace(/[^\d]/g, '').slice(0, 16) })}
                placeholder="4242 4242 4242 4242"
              />
              <p className="text-[10px] text-slate-400">Al confirmar se genera y descarga el recibo automáticamente. No se procesa ningún pago real.</p>
            </div>
          )}

          {payment === 'transfer' && (
            <div className="border-2 border-slate-100 rounded-2xl p-3">
              <VoucherPicker selectedId={voucher?.id} onSelect={setVoucher} />
            </div>
          )}

          <div className="flex gap-2">
            <Button variant="ghost" className="flex-1" onClick={() => setStep(1)}>Volver</Button>
            <Button
              variant="emerald"
              className="flex-[2]"
              onClick={confirm}
              disabled={payment === 'transfer' && !voucher}
            >
              {payment === 'transfer' && !voucher ? 'Selecciona un voucher' : `Confirmar y pagar ${usd(money.total)}`}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}

function PayOption({ icon: Icon, label, sub, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`p-3 rounded-xl border-2 text-left transition ${active ? 'border-primary bg-primary-light' : 'border-slate-200'}`}
    >
      <Icon size={18} className={active ? 'text-primary' : 'text-slate-400'} />
      <p className="text-xs font-bold text-slate-800 mt-1">{label}</p>
      <p className="text-[10px] text-slate-400">{sub}</p>
    </button>
  )
}

function MoneyRow({ l, v, bold, highlight }) {
  return (
    <div className="flex justify-between gap-3">
      <span className={highlight ? 'text-amber-600' : 'text-slate-500'}>{l}</span>
      <span className={`${bold ? 'font-bold text-primary' : highlight ? 'font-bold text-amber-600' : 'font-semibold text-slate-700'} shrink-0`}>{v}</span>
    </div>
  )
}

/* ── 5b. Mis citas ──────────────────────────────────────────────────────── */
function BookingsTab() {
  const { state, currentUser, updateBooking } = useApp()
  const [ratingBooking, setRatingBooking] = useState(null)

  const bookings = state.bookings.filter((b) => b.patientId === currentUser.id)

  function downloadInvoice(b) {
    generateInvoicePDF({
      booking: b,
      patient: currentUser,
      doctor: state.users[b.doctorId],
      config: state.config,
    })
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
      <h2 className="font-bold text-slate-800 col-span-full">Mis citas</h2>
      {(state.followUps || []).filter((f) => f.patientId === currentUser.id).map((f) => (
        <Card key={f.id} className="col-span-full p-3.5 flex items-center gap-3 bg-emerald-50 border-emerald-200">
          <CalendarDays size={18} className="text-emerald2 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-emerald-800">Seguimiento programado · {f.patientName}</p>
            <p className="text-[11px] text-emerald-700">
              {state.users[f.doctorId]?.name} · {fmtDate(f.date)} · {f.time}
            </p>
          </div>
        </Card>
      ))}
      {bookings.length === 0 && (
        <div className="col-span-full">
          <EmptyState icon={CalendarDays} title="Aún no tienes citas" subtitle="Reserva desde Inicio: catálogo → Reservar → Pago." />
        </div>
      )}
      {bookings.map((b) => {
        const doctor = state.users[b.doctorId]
        return (
          <Card key={b.id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex gap-3 min-w-0">
                <DoctorAvatar src={doctor?.avatar} size={44} />
                <div className="min-w-0">
                  <p className="font-bold text-sm text-slate-800 truncate">{doctor?.name}</p>
                  <p className="text-xs text-slate-500">{fmtDate(b.date)} · {b.time}</p>
                  <p className="text-[11px] text-slate-400">
                    Paciente: {b.patientName} {b.relation ? `(${b.relation})` : ''}
                  </p>
                  <div className="flex gap-1.5 mt-1.5 flex-wrap">
                    <StatusBadge status={b.status} />
                    <Badge color="slate">{b.modality}</Badge>
                    {b.certificateRequested && <Badge color="primary"><FileText size={10} /> Certificado solicitado</Badge>}
                  </div>
                </div>
              </div>
              <p className="text-sm font-bold text-primary shrink-0">{usd(b.total)}</p>
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              {['confirmed', 'in_progress', 'completed'].includes(b.status) && (
                <Button size="sm" variant="outline" onClick={() => downloadInvoice(b)}>
                  <Download size={13} /> Factura
                </Button>
              )}
              {b.status === 'completed' && b.certificate && (
                <Button
                  size="sm" variant="emerald"
                  onClick={() => generateCertificatePDF({ booking: b, patient: currentUser, doctor })}
                >
                  <FileText size={13} /> Certificado
                </Button>
              )}
              {b.status === 'completed' && !b.rating && (
                <Button size="sm" variant="amber" onClick={() => setRatingBooking(b)}>
                  <Star size={13} /> Calificar
                </Button>
              )}
              {b.status === 'pending' && (
                <Button size="sm" variant="ghost" onClick={() => updateBooking(b.id, { status: 'cancelled' })}>
                  Cancelar
                </Button>
              )}
            </div>
          </Card>
        )
      })}
      {ratingBooking && <RateModal booking={ratingBooking} onClose={() => setRatingBooking(null)} />}
    </div>
  )
}

function RateModal({ booking, onClose }) {
  const { rateBooking } = useApp()
  const [rating, setRating] = useState(5)
  const [review, setReview] = useState('')
  return (
    <Modal open onClose={onClose} title="Calificar atención">
      <div className="space-y-4">
        <div className="flex justify-center gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} onClick={() => setRating(n)} aria-label={`${n} estrellas`} className="p-1 transition hover:scale-110">
              <Star size={32} className={n <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} />
            </button>
          ))}
        </div>
        <textarea
          value={review}
          onChange={(e) => setReview(e.target.value)}
          placeholder="¿Cómo fue tu experiencia?"
          rows={3}
          className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        <Button className="w-full" onClick={() => { rateBooking(booking.id, rating, review || 'Sin comentario'); onClose() }}>
          Enviar calificación
        </Button>
      </div>
    </Modal>
  )
}

/* ── 6. Mis médicos y calificación ──────────────────────────────────────── */
function MyDoctorsTab() {
  const { state, currentUser } = useApp()
  const [ratingBooking, setRatingBooking] = useState(null)

  const myBookings = state.bookings.filter((b) => b.patientId === currentUser.id)
  const completed = myBookings.filter((b) => b.status === 'completed')

  // médicos únicos con los que hubo consultas (cualquier estado)
  const doctorIds = [...new Set(myBookings.map((b) => b.doctorId))]
  const doctors = doctorIds.map((id) => state.users[id]).filter(Boolean)

  function downloadInvoice(b) {
    generateInvoicePDF({ booking: b, patient: currentUser, doctor: state.users[b.doctorId], config: state.config })
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
      <h2 className="font-bold text-slate-800 col-span-full">Mis médicos</h2>
      {doctors.length === 0 && (
        <div className="col-span-full">
          <EmptyState icon={Stethoscope} title="Sin consultas previas" subtitle="Aquí aparecerán los médicos que te han atendido, con sus facturas y certificados." />
        </div>
      )}
      {doctors.map((d) => {
        const docBookings = myBookings.filter((b) => b.doctorId === d.id)
        const rated = docBookings.filter((b) => b.rating).length
        return (
          <Card key={d.id} className="p-4">
            <div className="flex gap-3.5">
              <DoctorAvatar src={d.avatar} size={52} />
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 text-sm leading-snug break-words">{d.name}</h3>
                    <p className="text-xs text-slate-500">{d.specialty}</p>
                  </div>
                  <Stars rating={d.rating} size={12} />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  {docBookings.length} consulta(s) · {rated} calificada(s)
                </p>
                <div className="flex flex-wrap gap-2 mt-2.5">
                  {docBookings.filter((b) => b.status === 'completed').map((b) => (
                    <span key={b.id} className="text-[11px] text-slate-500 font-medium">
                      {fmtDate(b.date)} · {b.patientName}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  {docBookings
                    .filter((b) => ['confirmed', 'in_progress', 'completed'].includes(b.status))
                    .map((b) => (
                      <Button key={'f' + b.id} size="sm" variant="outline" onClick={() => downloadInvoice(b)}>
                        <Download size={13} /> {b.invoiceNo}
                      </Button>
                    ))}
                  {docBookings
                    .filter((b) => b.status === 'completed' && b.certificate)
                    .map((b) => (
                      <Button
                        key={'c' + b.id} size="sm" variant="emerald"
                        onClick={() => generateCertificatePDF({ booking: b, patient: currentUser, doctor: d })}
                      >
                        <FileText size={13} /> Cert. {fmtDate(b.date)}
                      </Button>
                    ))}
                  {docBookings
                    .filter((b) => b.status === 'completed' && !b.rating)
                    .map((b) => (
                      <Button key={'r' + b.id} size="sm" variant="amber" onClick={() => setRatingBooking(b)}>
                        <Star size={13} /> Calificar
                      </Button>
                    ))}
                </div>
              </div>
            </div>
          </Card>
        )
      })}
      {ratingBooking && <RateModal booking={ratingBooking} onClose={() => setRatingBooking(null)} />}
    </div>
  )
}
