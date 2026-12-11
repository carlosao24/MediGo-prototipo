import React, { useState } from 'react'
import {
  BadgeCheck, History, LogOut, CheckCircle2, Ban, Eye, Search, ShieldCheck, FileText, Clock, Mail, User as UserIcon,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import { usd, fmtDate } from '../utils/pricing'
import BottomNav from '../components/BottomNav'
import DocViewer from '../components/DocViewer'
import { Card, Button, Badge, Input, EmptyState, Modal, DoctorAvatar } from '../components/ui'

const TABS = [
  { id: 'pending', label: 'Pendientes', icon: BadgeCheck },
  { id: 'reviewed', label: 'Revisados', icon: History },
]
const scheduleOf = (d) => (d.is24_7 ? '24/7' : `${d.scheduleStart} - ${d.scheduleEnd}`)
const doctorsOf = (state) => Object.values(state.users).filter((u) => u.role === 'doctor')

export default function VerifierApp() {
  const { currentUser, state, logout } = useApp()
  const [tab, setTab] = useState('pending')
  const pending = doctorsOf(state).filter((d) => d.registrationStatus === 'pending')
  const items = [
    { id: 'pending', label: 'Pendientes', icon: BadgeCheck, badge: pending.length },
    { id: 'reviewed', label: 'Revisados', icon: History },
  ]

  return (
    <div className="min-h-screen bg-surface">
      <header className="bg-primary text-white sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <ShieldCheck size={20} />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-sm leading-tight truncate">Verificador Médico</p>
              <p className="text-[11px] text-white/70 truncate">Revisión de títulos, permisos y datos de médicos</p>
            </div>
          </div>
          <button
            onClick={logout}
            aria-label="Cerrar sesión"
            className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold"
          >
            <LogOut size={15} /> <span>Cerrar sesión</span>
          </button>
        </div>
        <div className="hidden md:flex max-w-6xl mx-auto px-4 gap-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold whitespace-nowrap border-b-2 transition ${tab === t.id ? 'border-amber2' : 'border-transparent text-white/60'}`}
            >
              <t.icon size={14} /> {t.label}
              {t.id === 'pending' && pending.length > 0 && (
                <span className="bg-amber2 text-white text-[10px] px-1.5 rounded-full">{pending.length}</span>
              )}
            </button>
          ))}
        </div>
      </header>

      <main data-testid="main" className="max-w-6xl mx-auto p-4 sm:p-6 pb-24 sm:pb-24 md:pb-6 space-y-4">
        <Summary />
        {tab === 'pending' && <PendingList />}
        {tab === 'reviewed' && <ReviewedList />}
      </main>

      <BottomNav className="md:hidden" items={items} active={tab} onChange={setTab} />
    </div>
  )
}

function Summary() {
  const { state } = useApp()
  const docs = doctorsOf(state)
  const pending = docs.filter((d) => d.registrationStatus === 'pending').length
  const approved = docs.filter((d) => d.registrationStatus === 'approved' || (d.approved && !d.registrationStatus)).length
  const rejected = docs.filter((d) => d.registrationStatus === 'rejected').length
  const Stat = ({ label, value, tone }) => (
    <Card className="p-3.5 text-center">
      <p className={`text-xl font-bold ${tone}`}>{value}</p>
      <p className="text-[10px] text-slate-400 font-bold uppercase leading-tight">{label}</p>
    </Card>
  )
  return (
    <div className="grid grid-cols-3 gap-3">
      <Stat label="Pendientes" value={pending} tone="text-amber-600" />
      <Stat label="Aprobados" value={approved} tone="text-emerald-600" />
      <Stat label="Rechazados" value={rejected} tone="text-red-500" />
    </div>
  )
}

function DocButtons({ doctor, onView }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {(doctor.documents || []).map((doc, i) => (
        <button
          key={i}
          onClick={() => onView(doc)}
          className="flex items-center gap-2 bg-white rounded-xl p-2 border border-slate-200 hover:border-primary/40 text-left min-w-0"
        >
          <img src={doc.url} alt="" className="w-12 h-9 rounded object-cover shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-700 truncate">{doc.type}</p>
            <p className="text-[10px] font-mono text-slate-400 truncate">{doc.code}</p>
          </div>
          <Eye size={14} className="text-slate-400 shrink-0" />
        </button>
      ))}
      {(doctor.documents || []).length === 0 && <p className="text-xs text-red-500 font-semibold">Sin documentos adjuntos.</p>}
    </div>
  )
}

function PendingList() {
  const { state } = useApp()
  const [viewDoc, setViewDoc] = useState(null)
  const [review, setReview] = useState(null) // { doctor, decision }
  const pending = doctorsOf(state).filter((d) => d.registrationStatus === 'pending')

  return (
    <div className="space-y-3">
      <h2 className="font-bold text-slate-800 text-sm px-1 flex items-center gap-2">
        Médicos postulantes <Badge color={pending.length ? 'amber' : 'slate'}>{pending.length}</Badge>
      </h2>
      {pending.length === 0 && (
        <EmptyState icon={BadgeCheck} title="Sin postulaciones pendientes" subtitle="Cuando un médico se registre desde el login, aparecerá aquí para revisar sus títulos, permisos y datos." />
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
        {pending.map((d) => (
          <Card key={d.id} data-testid="pending-card" className="p-4 border-amber-200 bg-amber-50/40 space-y-3">
            <div className="flex gap-3">
              <DoctorAvatar src={d.avatar} size={56} />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-slate-900 leading-snug break-words">{d.name}</p>
                <p className="text-xs text-slate-500">{d.specialty} · {d.city}</p>
                <p className="text-[11px] text-slate-400 flex items-center gap-1 break-all"><UserIcon size={11} /> {d.username}</p>
                <p className="text-[11px] text-slate-400 flex items-center gap-1 break-all"><Mail size={11} /> {d.email}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <Mini label="Horario" v={scheduleOf(d)} />
              <Mini label="Modalidad" v={d.modalidad?.replace('Solo ', '')} />
              <Mini label="Tarifa" v={usd(d.basePrice)} />
              <Mini label="Matrícula" v={d.license || '—'} />
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase mb-1.5">Títulos y permisos</p>
              <DocButtons doctor={d} onView={setViewDoc} />
            </div>
            <p className="text-[11px] text-slate-400 flex items-center gap-1"><Clock size={11} /> Registrado el {fmtDate((d.registeredAt || new Date().toISOString()).slice(0, 10))}</p>
            <div className="flex gap-2">
              <Button size="sm" variant="emerald" className="flex-1" onClick={() => setReview({ doctor: d, decision: 'approved' })}>
                <CheckCircle2 size={14} /> Aprobar
              </Button>
              <Button size="sm" variant="danger" className="flex-1" onClick={() => setReview({ doctor: d, decision: 'rejected' })}>
                <Ban size={14} /> Rechazar
              </Button>
            </div>
          </Card>
        ))}
      </div>
      <DocViewer doc={viewDoc} onClose={() => setViewDoc(null)} />
      <ReviewModal review={review} onClose={() => setReview(null)} />
    </div>
  )
}

function Mini({ label, v }) {
  return (
    <div className="bg-white/70 border border-slate-100 rounded-xl py-2 px-1 min-w-0">
      <p className="text-[10px] text-slate-400 font-bold uppercase">{label}</p>
      <p className="text-xs font-bold text-slate-700 break-words">{v}</p>
    </div>
  )
}

function ReviewModal({ review, onClose }) {
  const { currentUser, reviewDoctor } = useApp()
  const [note, setNote] = useState('')
  if (!review) return null
  const approve = review.decision === 'approved'
  const close = () => { setNote(''); onClose() }
  return (
    <Modal open onClose={close} title={`${approve ? 'Aprobar' : 'Rechazar'} a ${review.doctor.name}`}>
      <div className="space-y-4">
        <p className="text-xs text-slate-500">
          {approve
            ? 'Al aprobar, el médico accede a su panel completo y entra al catálogo de pacientes (30 días de membresía de bienvenida).'
            : 'Al rechazar, el médico no podrá usar su panel y verá tu observación. Podrás aprobarlo después si corrige su documentación.'}
        </p>
        <label className="block">
          <span className="block text-xs font-semibold text-slate-600 mb-1.5">Motivo / observación (opcional)</span>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={approve ? 'Ej.: Título y permiso SEN verificados.' : 'Ej.: El permiso SEN adjunto está vencido.'}
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </label>
        <Button
          className="w-full"
          variant={approve ? 'emerald' : 'danger'}
          onClick={() => { reviewDoctor(review.doctor.id, review.decision, note, currentUser.name); close() }}
        >
          {approve ? <><CheckCircle2 size={16} /> Confirmar aprobación</> : <><Ban size={16} /> Confirmar rechazo</>}
        </Button>
      </div>
    </Modal>
  )
}

const FILTERS = [
  ['all', 'Todos'],
  ['approved', 'Aprobados'],
  ['rejected', 'Rechazados'],
]

function ReviewedList() {
  const { state } = useApp()
  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')
  const [viewDoc, setViewDoc] = useState(null)
  const [review, setReview] = useState(null)

  const rows = (state.reviewLog || [])
    .map((e) => ({ e, d: state.users[e.doctorId] }))
    .filter(({ e, d }) => d && (filter === 'all' || e.decision === filter) && d.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.e.date.localeCompare(a.e.date))

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map(([k, label]) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border-2 transition ${filter === k ? 'border-primary bg-primary-light text-primary' : 'border-slate-200 text-slate-500'}`}
          >
            {label}
          </button>
        ))}
        <div className="ml-auto w-full sm:w-60"><Input icon={Search} placeholder="Buscar médico…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>

      {rows.length === 0 && <EmptyState icon={FileText} title="Sin revisiones" subtitle="Las decisiones que tomes aparecerán aquí." />}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-start">
        {rows.map(({ e, d }) => (
          <Card key={e.id} data-testid="review-card" className="p-4 space-y-3">
            <div className="flex items-center gap-3">
              <DoctorAvatar src={d.avatar} size={44} />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sm text-slate-800 leading-snug break-words">{d.name}</p>
                <p className="text-xs text-slate-500">{d.specialty}</p>
              </div>
              <Badge color={e.decision === 'approved' ? 'emerald' : 'red'}>{e.decision === 'approved' ? 'Aprobado' : 'Rechazado'}</Badge>
            </div>
            <p className="text-[11px] text-slate-400">{fmtDate(e.date)} · por {e.by}</p>
            {e.note ? (
              <p className="text-xs text-slate-600 bg-slate-50 rounded-xl p-2.5"><b>Observación:</b> {e.note}</p>
            ) : (
              <p className="text-xs text-slate-400">Sin observación.</p>
            )}
            <DocButtons doctor={d} onView={setViewDoc} />
            {d.registrationStatus === 'rejected' && e.decision === 'rejected' && (
              <Button size="sm" variant="emerald" className="w-full" onClick={() => setReview({ doctor: d, decision: 'approved' })}>
                <CheckCircle2 size={14} /> Aprobar de todas formas
              </Button>
            )}
          </Card>
        ))}
      </div>
      <DocViewer doc={viewDoc} onClose={() => setViewDoc(null)} />
      <ReviewModal review={review} onClose={() => setReview(null)} />
    </div>
  )
}
