import { AnimatePresence, m, useScroll, useSpring } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Close, Layers, Menu } from '../components/Icons'
import { Logo } from '../components/Logo'
import { QuoteButton } from '../components/QuoteButton'
import { NAV_LINKS } from '../config/content'
import type { SceneId } from '../config/mascot'
import { projectCount, useProject } from '../state/project'
import { useUI } from '../state/ui'

/** Qual item do menu acende em cada cena. */
const NAV_FOR_SCENE: Partial<Record<SceneId, string>> = {
  criacoes: '#criacoes',
  imagens: '#criacoes',
  videos: '#criacoes',
  experiencias: '#criacoes',
  direcao: '#criacoes',
  solucoes: '#solucoes',
  'como-funciona': '#como-funciona',
}

/** Cabeçalho em cápsula flutuante, com seção ativa, progresso de leitura e orçamento sempre à mão. */
export function Header() {
  const ui = useUI()
  const { state } = useProject()
  const count = projectCount(state)
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.3 })
  const active = NAV_FOR_SCENE[ui.scene]

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-[max(0.6rem,env(safe-area-inset-top))] sm:px-5 sm:pt-4">
      <div
        className={`pointer-events-auto relative mx-auto max-w-[1240px] overflow-hidden rounded-[22px] transition-[background-color,box-shadow,border-color] duration-500 ${
          scrolled || menuOpen ? 'hud' : 'border border-white/[0.06] bg-ink-950/35 backdrop-blur-md'
        }`}
      >
        <nav aria-label="Principal" className="flex h-[58px] items-center justify-between gap-3 pl-4 pr-2 sm:h-16 sm:pl-5">
          <a href="#inicio" className="shrink-0 rounded-lg" aria-label="INTELRA — voltar ao início" onClick={() => setMenuOpen(false)}>
            <Logo className="h-7 w-auto sm:h-8" />
          </a>

          <ul className="hidden items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.03] p-1 lg:flex">
            {NAV_LINKS.map((link) => {
              const current = active === link.href
              return (
                <li key={link.href}>
                  <a
                    href={link.href}
                    aria-current={current ? 'location' : undefined}
                    className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-[0.88rem] transition-colors ${
                      current ? 'bg-white/[0.1] text-bone shadow-[inset_0_1px_0_rgb(255_255_255/0.1)]' : 'text-bone/65 hover:text-bone'
                    }`}
                  >
                    {current && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-ion-300 shadow-[0_0_8px_var(--color-ion-300)]" />}
                    {link.label}
                  </a>
                </li>
              )
            })}
          </ul>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={ui.openSummary}
              className="hidden h-[42px] items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.04] pl-3 pr-1.5 text-[0.85rem] font-medium text-bone/90 transition-colors hover:border-white/30 hover:text-bone md:inline-flex"
              aria-label={`Meu projeto: ${count} ${count === 1 ? 'escolha' : 'escolhas'}`}
            >
              <Layers size={16} />
              Meu projeto
              <span className={`count-badge ${count ? 'bg-ion-400 text-ink-950' : 'bg-white/10 text-mute'}`}>{count}</span>
            </button>
            <QuoteButton source="header" size="sm" label="Pedir orçamento" shortLabel="Orçamento" />
            <button
              type="button"
              className="grid h-[42px] w-[42px] place-items-center rounded-full border border-white/[0.12] bg-white/[0.04] text-bone lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
              onClick={() => setMenuOpen((o) => !o)}
            >
              {menuOpen ? <Close size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {menuOpen && (
            <m.div
              id="mobile-menu"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden lg:hidden"
            >
              <div className="flex flex-col gap-1 border-t border-white/[0.07] px-3 pb-4 pt-2">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className="rounded-2xl px-3 py-3 font-display text-lg font-semibold text-bone hover:bg-white/5"
                  >
                    {link.label}
                  </a>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    ui.openSummary()
                  }}
                  className="flex items-center justify-between rounded-2xl px-3 py-3 text-left font-display text-lg font-semibold text-bone hover:bg-white/5"
                >
                  Meu projeto
                  <span className={`count-badge ${count ? 'bg-ion-400 text-ink-950' : 'bg-white/10 text-mute'}`}>{count}</span>
                </button>
                <QuoteButton source="header_menu" size="lg" kicker="Orçamento sem compromisso" className="mt-2 w-full justify-between" />
              </div>
            </m.div>
          )}
        </AnimatePresence>

        {/* Progresso de leitura */}
        <m.span
          aria-hidden="true"
          style={{ scaleX: progress }}
          className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-volt-500 via-volt-300 to-ion-300"
        />
      </div>
    </header>
  )
}
