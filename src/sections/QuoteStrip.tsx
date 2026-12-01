import { Check } from '../components/Icons'
import { QuoteButton } from '../components/QuoteButton'
import { Reveal } from '../components/Reveal'
import { QUOTE_STRIP } from '../config/content'
import { projectCount, useProject } from '../state/project'

/** Faixa de orçamento logo abaixo da abertura: deixa claro onde e como pedir. */
export function QuoteStrip() {
  const { state } = useProject()
  const count = projectCount(state)
  const picks = count + state.services.length

  return (
    <section id="orcamento" data-scene="orcamento" aria-labelledby="orcamento-title" className="relative pb-6 pt-10 md:pt-14">
      <div className="container-x">
        <Reveal>
          <div className="hud chrome-edge relative overflow-hidden rounded-[28px] p-5 sm:p-8 lg:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-volt-500/25 blur-[90px]"
            />
            <div className="relative grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-4">
                <p className="eyebrow flex items-center gap-2 text-ion-300">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-ion-300 shadow-[0_0_10px_var(--color-ion-300)]" />
                  {QUOTE_STRIP.eyebrow}
                </p>
                <h2 id="orcamento-title" className="display mt-3 text-[1.9rem] text-bone md:text-[2.4rem]">
                  {QUOTE_STRIP.title}
                </h2>
                <p className="mt-3 leading-relaxed text-mute">{QUOTE_STRIP.text}</p>
              </div>

              <ol className="relative grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-2">
                {QUOTE_STRIP.steps.map((step, i) => (
                  <li key={step.title} className="flex gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5">
                    <span
                      aria-hidden="true"
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-b from-volt-400 to-volt-700 font-display text-[0.85rem] font-bold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.4),0_6px_16px_-6px_rgb(122_69_255/0.9)]"
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-display text-[0.98rem] font-semibold leading-tight text-bone">{step.title}</span>
                      <span className="mt-0.5 block text-[0.84rem] leading-snug text-mute">{step.text}</span>
                    </span>
                  </li>
                ))}
              </ol>

              <div className="flex flex-col items-stretch gap-3 sm:items-start lg:col-span-3 lg:items-stretch">
                <QuoteButton source="quote_strip" size="lg" kicker="Orçamento sem compromisso" label="Montar meu projeto" />
                <p className="flex items-center justify-center gap-2 text-[0.85rem] text-mute sm:justify-start lg:justify-center">
                  {picks > 0 ? (
                    <>
                      <Check size={15} strokeWidth={2.4} className="text-ion-300" />
                      Suas escolhas já entram no orçamento
                    </>
                  ) : (
                    QUOTE_STRIP.note
                  )}
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
