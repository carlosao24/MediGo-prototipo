import React from 'react'

export function Card({ children, className = '', onClick, ...rest }) {
  return (
    <div
      onClick={onClick}
      {...rest}
      className={`bg-white rounded-2xl border border-slate-200/70 shadow-sm ${className}`}
    >
      {children}
    </div>
  )
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}) {
  const variants = {
    primary: 'bg-primary text-white hover:bg-primary-dark shadow-sm',
    emerald: 'bg-emerald2 text-white hover:bg-emerald-600 shadow-sm',
    amber: 'bg-amber2 text-white hover:bg-amber-600 shadow-sm',
    outline: 'border border-primary/30 text-primary hover:bg-primary-light/60',
    ghost: 'text-slate-600 hover:bg-slate-100',
    danger: 'bg-red-500 text-white hover:bg-red-600',
  }
  // Objetivo táctil >= 36px en móvil; compacto en pantallas amplias
  const sizes = {
    sm: 'px-3 py-2 min-h-[36px] text-xs sm:py-1.5 sm:min-h-0',
    md: 'px-4 py-2.5 min-h-[42px] text-sm sm:min-h-0',
    lg: 'px-6 py-3.5 text-base',
  }
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function Badge({ children, color = 'slate' }) {
  const colors = {
    slate: 'bg-slate-100 text-slate-700',
    blue: 'bg-blue-100 text-blue-700',
    emerald: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-700',
    red: 'bg-red-100 text-red-600',
    primary: 'bg-primary-light text-primary',
  }
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${colors[color]}`}>
      {children}
    </span>
  )
}

export function StatusBadge({ status }) {
  const map = {
    pending: ['amber', 'Pendiente'],
    confirmed: ['blue', 'Confirmada'],
    in_progress: ['blue', 'En curso'],
    completed: ['emerald', 'Completada'],
    cancelled: ['red', 'Cancelada'],
  }
  const [color, label] = map[status] || ['slate', status]
  return <Badge color={color}>{label}</Badge>
}

export function Input({ label, icon: Icon, className = '', ...props }) {
  return (
    <label className="block">
      {label && <span className="block text-xs font-semibold text-slate-600 mb-1.5">{label}</span>}
      <div className="relative">
        {Icon && (
          <Icon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        )}
        <input
          className={`w-full ${Icon ? 'pl-10' : ''} pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${className}`}
          {...props}
        />
      </div>
    </label>
  )
}

export function Select({ label, children, className = '', ...props }) {
  return (
    <label className="block">
      {label && <span className="block text-xs font-semibold text-slate-600 mb-1.5">{label}</span>}
      <select
        className={`w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ${className}`}
        {...props}
      >
        {children}
      </select>
    </label>
  )
}

export function EmptyState({ icon: Icon, title, subtitle }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center px-6">
      {Icon && (
        <div className="w-16 h-16 rounded-2xl bg-primary-light flex items-center justify-center mb-4">
          <Icon size={28} className="text-primary" />
        </div>
      )}
      <h3 className="font-bold text-slate-800">{title}</h3>
      {subtitle && <p className="text-sm text-slate-500 mt-1 max-w-xs">{subtitle}</p>}
    </div>
  )
}

export function Modal({ open, onClose, title, children, footer, wide = false }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`relative w-full ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'} bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] max-h-[92vh] max-h-[92dvh] overflow-y-auto overscroll-contain animate-slideUp`}>
        <div className="flex items-start justify-between gap-3 mb-4">
          <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug min-w-0 break-words">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="-mt-1 -mr-2 w-10 h-10 shrink-0 flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-500"
          >
            ✕
          </button>
        </div>
        {children}
        {footer && <div className="mt-6">{footer}</div>}
      </div>
    </div>
  )
}

export function DoctorAvatar({ src, size = 48, online }) {
  return (
    <div className="relative shrink-0">
      <img src={src} alt="" className="rounded-2xl object-cover" style={{ width: size, height: size }} />
      {online !== undefined && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${online ? 'bg-emerald2' : 'bg-slate-300'}`}
        />
      )}
    </div>
  )
}

export function Stars({ rating, size = 14 }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-amber-500">
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill={i <= Math.round(rating || 0) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ))}
    </span>
  )
}
