import { AnimatePresence, m } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Layers } from '../components/Icons'
import { QuoteButton } from '../components/QuoteButton'
import { SCENE_LABELS } from '../config/mascot'
import { projectCount, useProject } from '../state/project'
import { useUI } from '../state/ui'
import { Mascot } from './Mascot'
import { useMascotLine } from './useMascotLine'

/**
 * HUD inferior: o anfitrião, a cena atual, “Meu projeto” e o orçamento numa cápsula só.
 * Aparece depois da abertura (que já tem o robô e os CTAs). A página reserva o espaço
 * equivalente no fim, para a cápsula nunca esconder o último conteúdo.
 */
export function MascotDock() {
  const ui = useUI()
  const { state } = useProject()
  const line = useMascotLine()
  const dockRef = useRef<HTMLDivElement>(null)
  const count = projectCount(state)
  // No celular, a fala aparece num balão acima da cápsula, só quando o visitante toca no robô.
  const [bubble, setBubble] = useState(false)
  useEffect(() => setBubble(false), [ui.scene])

  const hidden = ui.scene === 'inicio'
  const showSpeech = !ui.mascotMinimized && !ui.videoPlaying

  useEffect(() => {
    const el = dockRef.current
    if (!el) return
    const root = document.documentElement
    const update = () => root.style.setProperty('--dock-h', `${el.offsetHeight + 8}px`)
    const ro = new ResizeObserver(update)
    ro.observe(el)
    update()
    return () => {
      ro.disconnect()
      root.style.removeProperty('--dock-h')
    }
  }, [])

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-[transform,opacity] duration-500 ease-[var(--ease-premium)] ${
        hidden ? 'translate-y-[130%] opacity-0' : 'translate-y-0 opacity-100'
      }`}
      aria-hidden={hidden ? true : undefined}
      inert={hidden ? true : undefined}
    >
      <div ref={dockRef} className="pointer-events-auto w-full max-w-[720px]">
        <aside aria-label="Guia e orçamento" className="hud relative flex items-center gap-2 rounded-[24px] p-1.5 pl-2 sm:gap-3 sm:p-2 sm:pl-3">
          <button
            type="button"
            onClick={() => (window.matchMedia('(min-width: 640px)').matches ? ui.setMascotMinimized(!ui.mascotMinimized) : setBubble((b) => !b))}
            aria-expanded={bubble || !ui.mascotMinimized}
            aria-controls="dock-speech"
            aria-label="Mostrar ou esconder a fala do robô guia"
            className="relative -mt-6 shrink-0 rounded-2xl transition-transform hover:-translate-y-0.5"
          >
            <Mascot state={line.state} size={52} shadow={false} />
            <span
              aria-hidden="true"
              className="absolute bottom-1 right-0 h-2.5 w-2.5 rounded-full border-2 border-ink-900 bg-ion-400 shadow-[0_0_8px_var(--color-ion-400)]"
            />
          </button>

          {/* Balão (celular) */}
          <AnimatePresence>
            {bubble && (
              <m.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.2 }}
                style={{ transformOrigin: '24px 100%' }}
                className="hud absolute bottom-[calc(100%+10px)] left-0 right-0 rounded-2xl rounded-bl-md p-3.5 sm:hidden"
              >
                <p className="text-[0.92rem] leading-snug text-bone">{line.text}</p>
                {line.action === 'quote' && (
                  <button
                    type="button"
                    onClick={() => {
                      setBubble(false)
                      ui.openQuote({ source: 'mascot_bubble' })
                    }}
                    className="mt-2 inline-flex items-center gap-1 text-[0.85rem] font-semibold text-ion-300"
                  >
                    Organizar agora <ArrowRight size={14} />
                  </button>
                )}
              </m.div>
            )}
          </AnimatePresence>

          <div id="dock-speech" className="min-w-0 flex-1">
            <p className="eyebrow text-[0.55rem] text-mute sm:hidden">Agora</p>
            <p className="truncate text-[0.8rem] font-semibold text-bone sm:hidden">{SCENE_LABELS[ui.scene]}</p>
            <div className="hidden sm:block">
            <AnimatePresence initial={false} mode="wait">
              {showSpeech ? (
                <m.div
                  key={line.text}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                >
                  <p className="eyebrow hidden text-[0.6rem] text-ion-300 sm:block">{SCENE_LABELS[ui.scene]}</p>
                  <p className="line-clamp-2 text-[0.8rem] leading-snug text-bone/90 sm:mt-0.5 sm:line-clamp-1 sm:text-[0.86rem]">{line.text}</p>
                  {line.action === 'quote' && (
                    <button
                      type="button"
                      onClick={() => ui.openQuote({ source: 'mascot_dock' })}
                      className="hidden items-center gap-1 text-[0.78rem] font-semibold text-ion-300 hover:text-ion-200 sm:inline-flex"
                    >
                      Organizar agora <ArrowRight size={13} />
                    </button>
                  )}
                </m.div>
              ) : (
                <m.p key="scene" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="eyebrow truncate text-[0.62rem] text-mute">
                  {SCENE_LABELS[ui.scene]}
                </m.p>
              )}
            </AnimatePresence>
            </div>
          </div>

          <button
            type="button"
            onClick={ui.openSummary}
            className="relative inline-flex h-[42px] shrink-0 items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.04] px-3 text-[0.82rem] font-semibold text-bone transition-colors hover:border-white/30"
            aria-label={`Meu projeto: ${count} ${count === 1 ? 'escolha' : 'escolhas'}`}
          >
            <Layers size={16} />
            <span className="hidden sm:inline">Projeto</span>
            <span className={`count-badge ${count ? 'bg-ion-400 text-ink-950' : 'bg-white/10 text-mute'}`}>{count}</span>
          </button>
          <QuoteButton source="dock" size="sm" label="Pedir orçamento" shortLabel="Orçamento" className="shrink-0" />
        </aside>
      </div>
    </div>
  )
}
