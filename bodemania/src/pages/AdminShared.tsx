/** Peças visuais do painel da loja. */
import type { ReactNode } from 'react'

export function AdminTitle({ title, sub, action }: { title: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy-950 md:text-[1.7rem]">{title}</h1>
        {sub && <p className="mt-1 text-sm text-mute">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

export function Panel({ title, action, children, className = '' }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-line bg-white ${className}`}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 md:px-5">
          <h2 className="text-sm font-bold text-navy-950">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Stat({ label, value, hint, tone = 'navy', icon }: { label: string; value: string; hint?: ReactNode; tone?: 'navy' | 'ok' | 'gold' | 'filament'; icon?: ReactNode }) {
  const tones = { navy: 'bg-navy-100 text-navy-700', ok: 'bg-ok-50 text-ok', gold: 'bg-gold-50 text-gold-700', filament: 'bg-filament-50 text-filament-600' }
  return (
    <div className="rounded-xl border border-line bg-white p-4 md:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold text-mute">{label}</p>
        {icon && <span className={`grid h-9 w-9 place-items-center rounded-lg ${tones[tone]}`}>{icon}</span>}
      </div>
      <p className="mt-1 text-2xl font-extrabold tracking-tight text-navy-950 tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-mute">{hint}</p>}
    </div>
  )
}
