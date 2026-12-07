import { RULES } from '../config/store'
import { categoryById, type Product } from '../data/catalog'
import { money } from '../lib/format'
import { Link, navigate } from '../router'
import { addToCart, favStore, openCart, pixPrice, toast, toggleFav } from '../state/shop'
import { Bag, Heart, Truck } from './Icons'
import { Badge } from './ui'
import ProductImage from './ProductImage'

export function defaultOptions(p: Product) {
  return Object.fromEntries((p.options ?? []).map((o) => [o.id, o.values[0].id]))
}

export const needsChoice = (p: Product) =>
  !!p.href || !!p.photoUpload || !!p.personalization?.required || (p.options ?? []).some((o) => o.values.length > 1 && !o.affectsArt)

export function installmentsText(price: number) {
  const n = Math.max(1, Math.min(RULES.maxInstallments, Math.floor(price / RULES.minInstallment)))
  return n > 1 ? `${n}x de ${money(price / n)} sem juros` : null
}

/** Card de produto no padrão de loja: foto em fundo branco, preço em destaque, Pix, parcelas e botão de compra sempre visível. */
export default function ProductCard({ p, compact }: { p: Product; compact?: boolean }) {
  const fav = favStore.use((s) => s.ids.includes(p.id))
  const to = p.href ?? `/p/${p.slug}`
  const inst = installmentsText(p.price)
  const choose = needsChoice(p)
  const off = p.compareAt ? Math.round((1 - p.price / p.compareAt) * 100) : 0
  const soldOut = p.stock === 0
  const badgeTone = p.badge === 'Mais vendido' ? 'gold' : p.badge === 'Novo' ? 'filament' : 'navy'

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white transition duration-200 hover:border-line-2 hover:shadow-[0_18px_40px_-24px_rgba(28,27,27,.35)]">
      <div className="relative">
        <Link to={to} aria-label={p.name} className="block aspect-square overflow-hidden bg-white">
          <ProductImage p={p} fit="contain" className={`h-full w-full p-2 transition duration-500 ease-out group-hover:scale-[1.05] ${soldOut ? 'opacity-50' : ''}`} />
        </Link>
        <div className="pointer-events-none absolute top-2 left-2 flex flex-col items-start gap-1">
          {off > 0 && <span className="rounded-md bg-err px-1.5 py-0.5 text-[0.7rem] font-bold text-white">-{off}%</span>}
          {p.badge && <Badge tone={badgeTone}>{p.badge}</Badge>}
          {soldOut && <Badge tone="navy">Esgotado</Badge>}
        </div>
        <button
          type="button"
          onClick={() => toggleFav(p.id)}
          className={`absolute top-1.5 right-1.5 grid h-9 w-9 place-items-center rounded-full bg-white/90 transition hover:scale-105 ${fav ? 'text-filament' : 'text-mute hover:text-ink'}`}
          aria-label={fav ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
          aria-pressed={fav}
        >
          <Heart size={18} filled={fav} />
        </button>
      </div>

      <div className="flex flex-1 flex-col border-t border-line/70 p-3">
        {!compact && <p className="truncate text-[0.68rem] font-semibold tracking-wide text-mute-2 uppercase">{categoryById(p.category)?.name}</p>}
        <h3 className="mt-0.5 line-clamp-2 min-h-[2.5em] text-[0.88rem] leading-tight font-medium text-ink">
          <Link to={to} className="hover:text-navy-600">
            {p.name}
          </Link>
        </h3>
        <div className="mt-auto pt-2">
          {p.compareAt && <p className="text-xs text-mute-2 line-through tabular-nums">{money(p.compareAt)}</p>}
          <p className="text-[1.15rem] leading-tight font-bold text-navy-950 tabular-nums">
            {p.priceFrom && <span className="mr-1 text-xs font-normal text-mute">a partir de</span>}
            {money(p.price)}
          </p>
          {!p.priceFrom && (
            <>
              <p className="text-[0.75rem] font-semibold text-ok tabular-nums">{money(pixPrice(p.price))} no Pix</p>
              {inst && <p className="text-[0.72rem] text-mute tabular-nums">ou {inst}</p>}
            </>
          )}
          {p.price >= RULES.freeShippingFrom && p.kind === 'physical' && (
            <p className="mt-1 flex items-center gap-1 text-[0.7rem] font-semibold text-navy-600">
              <Truck size={13} /> Frete grátis
            </p>
          )}
        </div>
        <button
          type="button"
          disabled={soldOut}
          onClick={() => {
            if (choose) return navigate(to)
            addToCart({ productId: p.id, qty: 1, options: defaultOptions(p) })
            toast(`${p.name} foi para o carrinho`)
            openCart()
          }}
          className={`btn btn-sm mt-3 w-full !min-h-10 ${choose ? 'btn-primary' : 'btn-buy'}`}
          aria-label={choose ? `Escolher opções de ${p.name}` : `Comprar ${p.name}`}
        >
          {!choose && <Bag size={16} />}
          {soldOut ? 'Esgotado' : choose ? (p.href ? 'Fazer orçamento' : 'Escolher opções') : 'Comprar'}
        </button>
      </div>
    </article>
  )
}
