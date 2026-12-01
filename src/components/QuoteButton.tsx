import type { ServiceId } from '../config/quote'
import { track } from '../lib/analytics'
import { useProjectActions } from '../state/actions'
import { QuoteIcon } from './Icons'

interface QuoteButtonProps {
  /** De onde o orçamento foi aberto (analytics, sem dados pessoais). */
  source: string
  label?: string
  /** Linha pequena acima do rótulo (só no tamanho grande). */
  kicker?: string
  /** Rótulo curto para telas estreitas (tamanho pequeno). */
  shortLabel?: string
  size?: 'sm' | 'md' | 'lg'
  tone?: 'primary' | 'dark' | 'light' | 'ghost'
  service?: ServiceId | null
  className?: string
}

/**
 * Botão padrão para abrir o orçamento. Todos usam o mesmo ícone de prancheta,
 * para o visitante reconhecer “isto é o orçamento” em qualquer ponto da página.
 */
export function QuoteButton({
  source,
  label = 'Montar meu projeto',
  kicker,
  shortLabel,
  size = 'md',
  tone = 'primary',
  service = null,
  className = '',
}: QuoteButtonProps) {
  const { startQuoteWith } = useProjectActions()
  const sizeClass = size === 'md' ? '' : `btn-${size}`

  return (
    <button
      type="button"
      onClick={() => {
        if (source === 'hero' || source === 'header') track('hero_cta_click', { cta: source })
        startQuoteWith(service, source)
      }}
      className={`btn btn-${tone} ${sizeClass} ${className}`}
    >
      {size === 'sm' && <QuoteIcon size={17} />}
      {kicker && size === 'lg' ? (
        <span className="btn-stack">
          <span className="btn-kicker">{kicker}</span>
          <span>{label}</span>
        </span>
      ) : shortLabel ? (
        <>
          <span className="sm:hidden">{shortLabel}</span>
          <span className="hidden sm:inline">{label}</span>
        </>
      ) : (
        <span>{label}</span>
      )}
      {size !== 'sm' && (
        <span className="btn-chip" aria-hidden="true">
          <QuoteIcon size={size === 'lg' ? 21 : 18} />
        </span>
      )}
    </button>
  )
}
