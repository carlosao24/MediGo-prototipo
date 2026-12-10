import React from 'react'

/**
 * Barra de navegación inferior estilo app móvil (tipo Facebook):
 * iconos claros, etiquetas cortas e indicador superior en la pestaña activa.
 * items: [{ id, label, icon, badge?, dot? }]
 */
export default function BottomNav({ items, active, onChange, className = '', innerClassName = '' }) {
  return (
    <nav
      aria-label="Navegación principal"
      data-testid="bottom-nav"
      className={`fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] pb-safe ${className}`}
    >
      <div className={`flex mx-auto ${innerClassName}`}>
        {items.map((it) => {
          const on = active === it.id
          const Icon = it.icon
          return (
            <button
              key={it.id}
              data-nav={it.id}
              aria-current={on ? 'page' : undefined}
              onClick={() => onChange(it.id)}
              className="relative flex-1 min-w-0 flex flex-col items-center gap-1 pt-2.5 pb-2 transition active:scale-95"
            >
              {on && <span className="absolute top-0 inset-x-5 h-[3px] rounded-b-full bg-primary" />}
              <span className="relative">
                <Icon size={22} strokeWidth={on ? 2.4 : 1.8} className={on ? 'text-primary' : 'text-slate-400'} />
                {it.badge > 0 && (
                  <span className="absolute -top-1.5 -right-3 min-w-[16px] h-4 px-1 rounded-full bg-amber2 text-white text-[10px] font-bold flex items-center justify-center">
                    {it.badge}
                  </span>
                )}
                {it.dot && !on && <span className="absolute -top-0.5 -right-1.5 w-2 h-2 rounded-full bg-amber2" />}
              </span>
              <span className={`text-[10px] leading-none font-semibold truncate max-w-full px-1 ${on ? 'text-primary' : 'text-slate-400'}`}>
                {it.label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
