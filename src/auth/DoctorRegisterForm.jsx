import React, { useRef, useState } from 'react'
import { User, Lock, Mail, MapPin, Upload, FileCheck2, UserPlus, Link2, Moon, Clock, Trash2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { SPECIALTIES } from '../data/mockData'
import { Button, Input, Select } from '../components/ui'

const AVATARS = [11, 12, 13, 14, 15, 16, 25, 26, 32, 45, 47, 48].map((n) => `https://i.pravatar.cc/160?img=${n}`)
const CITIES = ['Quito', 'Guayaquil', 'Cuenca']

// Documentos de prueba reutilizables (título y permiso)
const SAMPLE_DOCS = [
  {
    type: 'Título Profesional',
    code: 'CEU-DEMO-001',
    url: 'https://placehold.co/700x500/0F4C81/white/png?text=Titulo+Profesional+CEU-DEMO-001',
  },
  {
    type: 'Permiso SEN',
    code: 'SEN-DEMO-002',
    url: 'https://placehold.co/700x500/10B981/white/png?text=Permiso+SEN+SEN-DEMO-002',
  },
]

export default function DoctorRegisterForm({ onDone }) {
  const { registerDoctor } = useApp()
  const fileRef = useRef(null)
  const [f, setF] = useState({
    name: '',
    username: '',
    password: '',
    email: '',
    city: 'Quito',
    specialty: SPECIALTIES[0],
    avatar: AVATARS[0],
    avatarMode: 'avatar', // avatar | url
    avatarUrl: '',
    is24_7: false,
    scheduleStart: '08:00',
    scheduleEnd: '18:00',
    modalidad: 'Híbrido',
    basePrice: '30',
  })
  const [docs, setDocs] = useState([])
  const [error, setError] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  function addFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () =>
      setDocs((d) => [
        ...d,
        { type: 'Archivo subido', code: file.name, url: reader.result, verified: false },
      ])
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  function submit(e) {
    e.preventDefault()
    setError('')
    const avatar = f.avatarMode === 'url' ? f.avatarUrl.trim() : f.avatar
    if (!f.name.trim() || !f.username.trim() || f.password.length < 4)
      return setError('Completa nombre, usuario y una contraseña de al menos 4 caracteres.')
    if (!avatar) return setError('Indica una foto (URL) o elige un avatar.')
    if (!(Number(f.basePrice) > 0)) return setError('Ingresa una tarifa base válida.')
    if (!f.is24_7 && f.scheduleStart >= f.scheduleEnd)
      return setError('El horario "Desde" debe ser anterior a "Hasta".')
    if (docs.length === 0) return setError('Adjunta el respaldo de tu título y permisos (documentos de prueba o archivo).')
    const r = registerDoctor({ ...f, avatar, documents: docs.map((d) => ({ verified: false, ...d })) })
    if (!r.ok) return setError(r.error)
    onDone?.(r.username)
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-xs text-slate-500 bg-primary-light/50 rounded-xl p-3">
        Registro para médicos. Tu solicitud queda <b>pendiente</b> hasta que el <b>Verificador Médico</b> revise tus títulos, permisos y datos; al aprobarla se habilita tu panel y apareces en el catálogo.
      </p>

      <Input icon={User} label="Nombres y apellidos" placeholder="Dr. Juan Pérez" value={f.name} onChange={set('name')} />
      <div className="grid grid-cols-2 gap-3">
        <Input icon={User} label="Usuario" placeholder="dr.juan" value={f.username} onChange={set('username')} autoComplete="off" />
        <Input icon={Lock} type="password" label="Contraseña" placeholder="••••" value={f.password} onChange={set('password')} autoComplete="new-password" />
      </div>
      <Input icon={Mail} type="email" label="Correo (opcional)" value={f.email} onChange={set('email')} />

      {/* Foto */}
      <div>
        <span className="block text-xs font-semibold text-slate-600 mb-1.5">Foto de perfil</span>
        <div className="flex bg-slate-100 rounded-xl p-1 text-[11px] font-bold mb-2">
          {[['avatar', 'Elegir avatar'], ['url', 'URL web']].map(([k, l]) => (
            <button key={k} type="button" onClick={() => setF({ ...f, avatarMode: k })}
              className={`flex-1 py-1.5 rounded-lg ${f.avatarMode === k ? 'bg-white text-primary shadow-sm' : 'text-slate-500'}`}>
              {l}
            </button>
          ))}
        </div>
        {f.avatarMode === 'avatar' ? (
          <div className="grid grid-cols-6 gap-2">
            {AVATARS.map((a) => (
              <button key={a} type="button" onClick={() => setF({ ...f, avatar: a })}
                className={`rounded-xl overflow-hidden border-2 ${f.avatar === a ? 'border-primary' : 'border-transparent'}`}>
                <img src={a} alt="" className="w-full aspect-square object-cover" />
              </button>
            ))}
          </div>
        ) : (
          <Input icon={Link2} placeholder="https://…/foto.jpg" value={f.avatarUrl} onChange={set('avatarUrl')} />
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Select label="Especialidad" value={f.specialty} onChange={set('specialty')}>
          {SPECIALTIES.map((s) => <option key={s}>{s}</option>)}
        </Select>
        <Select label="Ciudad" value={f.city} onChange={set('city')}>
          {CITIES.map((c) => <option key={c}>{c}</option>)}
        </Select>
      </div>

      {/* Respaldo */}
      <div>
        <span className="block text-xs font-semibold text-slate-600 mb-1.5">Respaldo de títulos y permisos</span>
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" className="flex-1" onClick={() => setDocs(SAMPLE_DOCS.map((d) => ({ ...d, verified: false })))}>
            <FileCheck2 size={13} /> Usar documentos de prueba
          </Button>
          <Button type="button" size="sm" variant="outline" className="flex-1" onClick={() => fileRef.current?.click()}>
            <Upload size={13} /> Subir archivo
          </Button>
        </div>
        <input ref={fileRef} type="file" accept="image/*,.pdf" className="hidden" onChange={addFile} />
        <div className="mt-2 space-y-1.5">
          {docs.map((d, i) => (
            <div key={i} className="flex items-center gap-2 bg-slate-50 rounded-xl p-2">
              {d.url.startsWith('data:image') || d.url.startsWith('http')
                ? <img src={d.url} alt="" className="w-10 h-8 rounded object-cover" />
                : <FileCheck2 size={16} className="text-slate-400" />}
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold text-slate-700 truncate">{d.type}</p>
                <p className="text-[10px] text-slate-400 font-mono truncate">{d.code}</p>
              </div>
              <button type="button" onClick={() => setDocs(docs.filter((_, j) => j !== i))} className="p-1 text-slate-400 hover:text-red-500">
                <Trash2 size={13} />
              </button>
            </div>
          ))}
          {docs.length === 0 && <p className="text-[11px] text-slate-400">Aún no hay documentos adjuntos.</p>}
        </div>
      </div>

      {/* Horario */}
      <div>
        <span className="block text-xs font-semibold text-slate-600 mb-1.5">Horario de atención</span>
        <div className="grid grid-cols-2 gap-2 mb-2">
          <button type="button" onClick={() => setF({ ...f, is24_7: true })}
            className={`p-2.5 rounded-xl text-xs font-bold border-2 ${f.is24_7 ? 'border-amber2 bg-amber-50 text-amber-700' : 'border-slate-200 text-slate-400'}`}>
            <Moon size={12} className="inline -mt-0.5" /> 24/7
          </button>
          <button type="button" onClick={() => setF({ ...f, is24_7: false })}
            className={`p-2.5 rounded-xl text-xs font-bold border-2 ${!f.is24_7 ? 'border-primary bg-primary-light text-primary' : 'border-slate-200 text-slate-400'}`}>
            <Clock size={12} className="inline -mt-0.5" /> Desde – Hasta
          </button>
        </div>
        {!f.is24_7 && (
          <div className="grid grid-cols-2 gap-3">
            <Input label="Desde" type="time" value={f.scheduleStart} onChange={set('scheduleStart')} />
            <Input label="Hasta" type="time" value={f.scheduleEnd} onChange={set('scheduleEnd')} />
          </div>
        )}
      </div>

      {/* Modalidad + tarifa */}
      <div>
        <span className="block text-xs font-semibold text-slate-600 mb-1.5">Modalidad</span>
        <div className="grid grid-cols-3 gap-2">
          {[['Solo Domicilio', 'Domicilio'], ['Solo Consultorio', 'Consultorio'], ['Híbrido', 'Híbrido']].map(([v, l]) => (
            <button key={v} type="button" onClick={() => setF({ ...f, modalidad: v })}
              className={`p-2.5 rounded-xl text-xs font-bold border-2 ${f.modalidad === v ? 'border-primary bg-primary-light text-primary' : 'border-slate-200 text-slate-400'}`}>
              {l}
            </button>
          ))}
        </div>
      </div>
      <Input label="Tarifa base por consulta (USD)" type="number" min="1" value={f.basePrice} onChange={set('basePrice')} />

      {error && <p className="text-xs text-red-500 font-semibold">{error}</p>}
      <Button type="submit" size="lg" className="w-full">
        <UserPlus size={16} /> Enviar solicitud de registro
      </Button>
    </form>
  )
}
