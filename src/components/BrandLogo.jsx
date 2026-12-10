import React from 'react'

/**
 * MediGo brand logo: medical cross + location pin / pulse.
 * Simple, modern, works on light and dark backgrounds.
 */
export default function BrandLogo({ size = 36, withText = true, dark = false }) {
  const text = dark ? '#FFFFFF' : '#0F4C81'
  return (
    <div className="flex items-center gap-2 select-none">
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-label="MediGo">
        <defs>
          <linearGradient id="mgGrad" x1="0" y1="0" x2="48" y2="48">
            <stop offset="0%" stopColor="#0F4C81" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
        </defs>
        {/* Pin shape */}
        <path
          d="M24 3c-8.28 0-15 6.72-15 15 0 10.5 15 27 15 27s15-16.5 15-27c0-8.28-6.72-15-15-15z"
          fill="url(#mgGrad)"
        />
        {/* Medical cross cut-out */}
        <rect x="21.5" y="12" width="5" height="13" rx="1.5" fill="#fff" />
        <rect x="17.5" y="16" width="13" height="5" rx="1.5" fill="#fff" />
        {/* Pulse line across the pin */}
        <path
          d="M14 28.5h4l2-4 3 7 2.5-5 2 2H32"
          stroke="#F59E0B"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
      {withText && (
        <span className="text-xl font-bold tracking-tight" style={{ color: text }}>
          Medi<span className="text-emerald2">Go</span>
        </span>
      )}
    </div>
  )
}
