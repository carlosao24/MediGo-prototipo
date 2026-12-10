import React, { useState } from 'react'
import { User, Lock, Mail, Phone, CalendarDays, UserPlus } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { Button, Input } from '../components/ui'

export default function PatientRegisterForm({ onDone }) {
  const { registerPatient } = useApp()
  const [f, setF] = useState({ name: '', username: '', password: '', email: '', phone: '', birthdate: '' })
  const [error, setError] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  function submit(e) {
    e.preventDefault()
    setError('')
    if (!f.name.trim() || !f.username.trim() || f.password.length < 4)
      return setError('Completa nombre, usuario y una contraseña de al menos 4 caracteres.')
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim()))
      return setError('Ingresa un correo válido (se usa para tus facturas).')
    const r = registerPatient(f)
    if (!r.ok) return setError(r.error)
    onDone?.(r.username)
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-xs text-slate-500 bg-primary-light/50 rounded-xl p-3">
        Crea tu cuenta de paciente. Al entrar te pediremos tu dirección para mostrarte los médicos cercanos.
      </p>
      <Input icon={User} label="Nombres y apellidos" placeholder="Tu nombre completo" value={f.name} onChange={set('name')} />
      <div className="grid grid-cols-2 gap-3">
        <Input icon={User} label="Usuario" placeholder="tu.usuario" value={f.username} onChange={set('username')} autoComplete="off" />
        <Input icon={Lock} type="password" label="Contraseña" placeholder="••••" value={f.password} onChange={set('password')} autoComplete="new-password" />
      </div>
      <Input icon={Mail} type="email" label="Correo (para facturas)" placeholder="correo@ejemplo.com" value={f.email} onChange={set('email')} />
      <div className="grid grid-cols-2 gap-3">
        <Input icon={Phone} label="Teléfono (opcional)" placeholder="+593 99 000 0000" value={f.phone} onChange={set('phone')} />
        <Input icon={CalendarDays} type="date" label="Nacimiento (opcional)" value={f.birthdate} onChange={set('birthdate')} />
      </div>
      {error && <p className="text-xs text-red-500 font-semibold">{error}</p>}
      <Button type="submit" size="lg" className="w-full">
        <UserPlus size={16} /> Crear cuenta de paciente
      </Button>
    </form>
  )
}
