import React, { useState } from 'react'
import {
  User, Lock, Smartphone, RotateCcw, Stethoscope, Building2, ShieldCheck,
  ArrowRight, UserPlus, Wand2,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import BrandLogo from '../components/BrandLogo'
import DoctorRegisterForm from './DoctorRegisterForm'
import PatientRegisterForm from './PatientRegisterForm'
import { Button, Input, Badge } from '../components/ui'

const QUICK_ACCOUNTS = [
  { username: 'carlos.lopez', password: '123456', label: 'Paciente', desc: 'carlos.lopez', icon: Smartphone },
  { username: 'dr.andres', password: '123456', label: 'Médico', desc: 'dr.andres', icon: Stethoscope },
  { username: 'admin', password: 'admin123', label: 'Admin', desc: 'admin', icon: Building2 },
  { username: 'verificador', password: 'verificador123', label: 'Verificador Médico', desc: 'verificador', icon: ShieldCheck },
]

export default function LoginScreen() {
  const { login, resetDemo } = useApp()
  const [mode, setMode] = useState('login') // login | register
  const [regRole, setRegRole] = useState('patient') // patient | doctor
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  function submit(e) {
    e.preventDefault()
    setNotice('')
    const r = login(username, password)
    if (!r.ok) setError(r.error)
  }

  function quickEnter(acc) {
    setUsername(acc.username)
    setPassword(acc.password)
    setError('')
    const r = login(acc.username, acc.password)
    if (!r.ok) setError(r.error)
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center p-5">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <BrandLogo size={56} />
          <p className="text-sm text-slate-500 mt-3 text-center font-medium">
            Tu médico, donde estés. Atención a domicilio y virtual en Ecuador.
          </p>
          <div className="flex gap-1.5 mt-3">
            <Badge color="emerald">USD $</Badge>
            <Badge color="primary">24/7</Badge>
            <Badge color="amber">A domicilio</Badge>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/70 shadow-lg shadow-slate-200/60 p-6 space-y-4">
          {/* Toggle login / registro (demo) */}
          <div className="flex bg-slate-100 rounded-xl p-1 text-xs font-bold">
            <button
              onClick={() => setMode('login')}
              className={`flex-1 py-2 rounded-lg transition ${mode === 'login' ? 'bg-white text-primary shadow-sm' : 'text-slate-500'}`}
            >
              Iniciar sesión
            </button>
            <button
              onClick={() => setMode('register')}
              className={`flex-1 py-2 rounded-lg transition ${mode === 'register' ? 'bg-white text-primary shadow-sm' : 'text-slate-500'}`}
            >
              Registrarme
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={submit} className="space-y-4">
              <Input
                icon={User}
                placeholder="carlos.lopez"
                label="Usuario"
                value={username}
                onChange={(e) => { setUsername(e.target.value); setError(''); setNotice('') }}
              />
              <Input
                icon={Lock}
                type="password"
                placeholder="••••••"
                label="Contraseña"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(''); setNotice('') }}
              />
              {error && <p className="text-xs text-red-500 font-semibold">{error}</p>}
              {notice && <p className="text-xs text-emerald-600 font-semibold">{notice}</p>}
              <Button className="w-full" type="submit" size="lg">
                Entrar <ArrowRight size={16} />
              </Button>

              <div className="relative py-2">
                <div className="border-t border-slate-100" />
                <span className="absolute left-1/2 -translate-x-1/2 -top-0.5 bg-white px-3 text-[10px] font-bold text-slate-400 uppercase">
                  Autocompletado rápido
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {QUICK_ACCOUNTS.map((a) => (
                  <button
                    key={a.username}
                    type="button"
                    onClick={() => quickEnter(a)}
                    className="p-3 rounded-2xl border-2 border-slate-200 hover:border-primary hover:bg-primary-light/40 transition text-center group"
                  >
                    <a.icon size={18} className="mx-auto text-slate-400 group-hover:text-primary" />
                    <p className="text-[11px] font-bold text-slate-700 mt-1.5">{a.label}</p>
                    <p className="text-[9px] text-slate-400 leading-tight font-mono">{a.desc}</p>
                  </button>
                ))}
              </div>

              <p className="text-[10px] text-slate-400 text-center leading-relaxed">
                <Wand2 size={10} className="inline -mt-0.5" /> Un clic en el rol entra directamente. También puedes escribir el usuario (ej. <b>carlos.lopez</b>) y su contraseña.
              </p>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Selector de rol */}
              <div>
                <span className="block text-xs font-semibold text-slate-600 mb-1.5">Quiero registrarme como</span>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ['patient', Smartphone, 'Usuario (Paciente)'],
                    ['doctor', Stethoscope, 'Doctor (Médico)'],
                  ].map(([k, Icon, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setRegRole(k)}
                      aria-pressed={regRole === k}
                      className={`p-3 rounded-2xl border-2 text-center transition ${regRole === k ? 'border-primary bg-primary-light text-primary' : 'border-slate-200 text-slate-400 hover:border-primary/40'}`}
                    >
                      <Icon size={18} className="mx-auto" />
                      <p className="text-[11px] font-bold mt-1">{label}</p>
                    </button>
                  ))}
                </div>
              </div>

              {regRole === 'patient' ? (
                <PatientRegisterForm
                  onDone={(u) => {
                    setMode('login')
                    setUsername(u)
                    setPassword('')
                    setNotice('Cuenta creada. Inicia sesión con tu usuario y contraseña.')
                  }}
                />
              ) : (
                <DoctorRegisterForm
                  onDone={(u) => {
                    setMode('login')
                    setUsername(u)
                    setPassword('')
                    setNotice('Solicitud enviada. Inicia sesión para ver el estado (pendiente de revisión del Verificador Médico).')
                  }}
                />
              )}
            </div>
          )}
        </div>

        <button
          onClick={() => { resetDemo(); setNotice('Datos demo reseteados') }}
          className="w-full mt-4 flex items-center justify-center gap-2 py-3 rounded-2xl text-xs font-bold text-slate-400 hover:text-red-500 hover:bg-red-50 transition"
        >
          <RotateCcw size={14} /> Resetear Datos Demo
        </button>

        <p className="text-[10px] text-slate-300 text-center mt-4">
          Prototipo interactivo · Datos simulados en localStorage · Sin pagos reales
        </p>
      </div>
    </div>
  )
}
