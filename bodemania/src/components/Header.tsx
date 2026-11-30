import { useEffect, useState } from 'react'
import { CATEGORIES, UNIVERSES, useProducts, type Universe } from '../data/catalog'
import { COLLECTIONS, inCollection } from '../data/collections'
import { RULES, STORE, whatsappLink } from '../config/store'
import { money } from '../lib/format'
import { Link, useRoute } from '../router'
import { favStore, openCart, uiStore, useCart, useUser } from '../state/shop'
import { Bag, ChevronDown, ChevronLeft, ChevronRight, Cube, Heart, Home, Lock, Menu, Shield, Truck, User, Whatsapp } from './Icons'
import Logo, { Mark } from './Logo'
import ProductImage from './ProductImage'
import SearchBox from './SearchBox'
import { Sheet } from './ui'

const PROMOS = [
  `Frete grátis acima de ${money(RULES.freeShippingFrom)}`,
  `${RULES.pixDiscount * 100}% de desconto no Pix`,
  `Até ${RULES.maxInstallments}x sem juros no cartão`,
  'Primeira compra? Use o cupom BEMVINDO10',
]

/** Faixa de cima: atendimento + promoções + links úteis. */
function TopBar() {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = window.setInterval(() => setI((x) => (x + 1) % PROMOS.length), 3800)
    return () => window.clearInterval(t)
  }, [])
  return (
    <div className="bg-navy-950 text-[0.76rem] text-white/80">
      <div className="wrap flex h-9 items-center justify-center gap-6 md:justify-between">
        <a href={whatsappLink()} target="_blank" rel="noreferrer" className="hidden items-center gap-1.5 hover:text-white md:flex">
          <Whatsapp size={14} className="text-[#25d366]" /> Atendimento: {STORE.phone}
        </a>
        <span key={i} className="font-semibold text-gold-300">
          {PROMOS[i]}
        </span>
        <nav className="hidden items-center gap-5 md:flex" aria-label="Links úteis">
          <Link to="/rastreio" className="hover:text-white">
            Rastrear pedido
          </Link>
          <Link to="/ajuda" className="hover:text-white">
            Ajuda
          </Link>
          <Link to="/contato" className="hover:text-white">
            Contato
          </Link>
        </nav>
      </div>
    </div>
  )
}

/** Menu "Todas as categorias": departamentos à esquerda, coleções com foto à direita. */
function AllDepartments() {
  const products = useProducts()
  return (
    <div className="group relative">
      <Link to="/loja" className="flex h-11 items-center gap-2 bg-gold px-4 text-[0.88rem] font-bold whitespace-nowrap text-navy-950 hover:bg-gold-300" aria-haspopup="true">
        <Menu size={18} /> Todas as categorias <ChevronDown size={15} className="transition group-hover:rotate-180" />
      </Link>
      <div className="invisible absolute top-full left-0 z-50 grid w-[760px] translate-y-1 grid-cols-[230px_1fr] overflow-hidden rounded-b-xl border border-line bg-white text-ink opacity-0 shadow-2xl transition group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
        <div className="border-r border-line bg-paper py-2">
          {(['maconaria', '3d'] as Universe[]).map((u) => (
            <div key={u} className="mb-1">
              <p className="px-4 pt-2 pb-1 text-[0.68rem] font-bold tracking-wider text-mute uppercase">{UNIVERSES[u].name}</p>
              {CATEGORIES.filter((c) => c.universe === u && products.some((p) => p.category === c.id && !p.href)).map((c) => (
                <Link key={c.id} to={`/c/${c.id}`} className="flex items-center justify-between px-4 py-1.5 text-sm hover:bg-white hover:text-navy-600">
                  {c.name} <ChevronRight size={14} className="text-mute-2" />
                </Link>
              ))}
            </div>
          ))}
          <Link to="/orcamento-3d" className="mx-4 mt-2 flex items-center gap-1.5 text-sm font-semibold text-filament">
            <Cube size={16} /> Orçamento 3D na hora
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-2 p-4">
          {COLLECTIONS.filter((c) => c.cover).map((c) => {
            const items = inCollection(c.id, products)
            if (!items.length) return null
            const cover = items.find((p) => p.slug === c.cover) ?? items[0]
            return (
              <Link key={c.id} to={`/colecao/${c.id}`} className="flex items-center gap-3 rounded-lg p-2 hover:bg-paper">
                <ProductImage p={cover} fit="contain" className="h-12 w-12 shrink-0 rounded-lg bg-white ring-1 ring-line" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{c.name}</span>
                  <span className="text-xs text-mute">{items.length} produtos</span>
                </span>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/** [link, nome, só em telas largas] — os dois últimos também estão em "Todas as categorias". */
const DEPT_LINKS: [string, string, boolean?][] = [
  ['/colecao/botons', 'Botons'],
  ['/colecao/cargos', 'Cargos'],
  ['/colecao/paramentos', 'Paramentos'],
  ['/colecao/presentes', 'Presentes'],
  ['/colecao/demolay', 'DeMolay'],
  ['/colecao/arco-iris', 'Arco-Íris', true],
  ['/colecao/filhas-de-jo', 'Filhas de Jó', true],
]

function MobileMenu() {
  const open = uiStore.use((s) => s.menuOpen)
  const user = useUser()
  const products = useProducts()
  const close = () => uiStore.set({ menuOpen: false })
  return (
    <Sheet open={open} onClose={close} side="left" title={<Logo compact />}>
      <nav className="p-3" onClick={(e) => (e.target as HTMLElement).closest('a') && close()}>
        <Link to={user ? '/conta' : '/entrar'} className="mb-3 flex items-center gap-3 rounded-xl bg-navy-900 p-4 text-white">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-white/10">
            <User />
          </span>
          <span>
            <span className="block text-sm font-semibold">{user ? `Olá, ${user.name.split(' ')[0]}` : 'Entrar ou criar conta'}</span>
            <span className="text-xs text-white/60">{user ? 'Pedidos, endereços e dados' : 'Acompanhe pedidos e compre mais rápido'}</span>
          </span>
        </Link>
        {user?.role === 'admin' && (
          <Link to="/admin" className="mb-3 flex items-center gap-2 rounded-xl border border-gold-300 bg-gold-50 px-4 py-3 text-sm font-semibold text-gold-700">
            <Shield size={18} /> Painel da loja
          </Link>
        )}
        <p className="px-3 pt-2 pb-2 text-[0.68rem] font-bold tracking-wider text-mute uppercase">Departamentos</p>
        {COLLECTIONS.map((c) => {
          const items = inCollection(c.id, products)
          if (!items.length) return null
          const cover = items.find((p) => p.slug === c.cover) ?? items[0]
          return (
            <Link key={c.id} to={`/colecao/${c.id}`} className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-paper-2">
              <ProductImage p={cover} fit="contain" className="h-9 w-9 rounded-lg bg-white ring-1 ring-line" />
              <span className="flex-1 text-[15px] font-medium">{c.name}</span>
              <span className="text-xs text-mute">{items.length}</span>
            </Link>
          )
        })}
        <div className="mt-3 border-t border-line pt-3">
          {[
            ['/loja', 'Ver toda a loja'],
            ['/orcamento-3d', 'Orçamento 3D instantâneo'],
            ['/rastreio', 'Rastrear pedido'],
            ['/favoritos', 'Favoritos'],
            ['/ajuda', 'Ajuda e perguntas frequentes'],
            ['/contato', 'Fale com a gente'],
          ].map(([to, label]) => (
            <Link key={to} to={to} className="block rounded-lg px-3 py-3 text-[15px] font-medium hover:bg-paper-2">
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </Sheet>
  )
}

export default function Header() {
  const { totals } = useCart()
  const user = useUser()
  const favCount = favStore.use((s) => s.ids.length)
  const { path } = useRoute()
  const [scrolled, setScrolled] = useState(false)
  const checkout = path.startsWith('/checkout')

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  if (checkout)
    return (
      <header className="sticky top-[env(safe-area-inset-top,0px)] z-40 border-b border-line bg-white">
        <div className="wrap grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-2">
          <Link to="/carrinho" className="-ml-2 flex h-11 items-center gap-1 justify-self-start rounded-lg px-2 text-sm font-semibold text-navy-700 hover:bg-paper-2">
            <ChevronLeft size={20} /> <span className="hidden xs:inline">Voltar ao</span> carrinho
          </Link>
          <Link to="/" aria-label="Bodemania — início">
            <Mark size={42} />
          </Link>
          <div className="flex items-center gap-4 justify-self-end">
            <span className="hidden items-center gap-2 text-xs font-medium text-ok md:flex">
              <Lock size={16} /> Ambiente 100% seguro
            </span>
            <Link to="/" className="-mr-2 flex h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-navy-700 hover:bg-paper-2">
              <Home size={19} /> Início
            </Link>
          </div>
        </div>
      </header>
    )

  return (
    <>
      <TopBar />
      <header className={`sticky top-[env(safe-area-inset-top,0px)] z-40 bg-white transition-shadow ${scrolled ? 'shadow-[0_8px_30px_-18px_rgba(13,26,43,.45)]' : ''}`}>
        <div className="wrap flex h-16 items-center gap-3 md:h-[84px] md:gap-8">
          <button type="button" className="-ml-2 grid h-11 w-11 place-items-center rounded-lg hover:bg-paper-2 lg:hidden" onClick={() => uiStore.set({ menuOpen: true })} aria-label="Abrir menu">
            <Menu size={24} />
          </button>
          <Link to="/" aria-label="Bodemania — início" className="shrink-0">
            <Logo />
          </Link>
          <div className="hidden flex-1 md:block">
            <SearchBox />
          </div>
          <div className="ml-auto flex items-center gap-1 md:ml-0 md:gap-2">
            {user?.role === 'admin' && (
              <Link to="/admin" className="hidden h-11 items-center gap-1.5 rounded-lg border border-gold-300 bg-gold-50 px-3 text-xs font-bold text-gold-700 hover:bg-gold-100 lg:flex">
                <Shield size={16} /> Painel da loja
              </Link>
            )}
            <Link to={user ? '/conta' : '/entrar'} className="hidden h-12 items-center gap-2 rounded-lg px-2 hover:bg-paper-2 sm:flex" aria-label="Minha conta">
              <User size={26} className="text-navy-900" />
              <span className="hidden text-left text-xs leading-tight xl:block">
                <span className="block text-mute">{user ? `Olá, ${user.name.split(' ')[0]}` : 'Olá! Entre ou'}</span>
                <span className="font-bold text-ink">{user ? 'Minha conta' : 'cadastre-se'}</span>
              </span>
            </Link>
            <Link to="/favoritos" className="relative hidden h-12 w-12 place-items-center rounded-lg hover:bg-paper-2 sm:grid" aria-label={`Favoritos (${favCount})`}>
              <Heart size={24} className="text-navy-900" />
              {favCount > 0 && <span className="absolute top-1.5 right-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-filament px-1 text-[10px] font-bold text-white">{favCount}</span>}
            </Link>
            <button type="button" onClick={openCart} className="relative flex h-12 items-center gap-2 rounded-lg px-2 hover:bg-paper-2" aria-label={`Carrinho (${totals.count} itens)`}>
              <span className="relative">
                <Bag size={26} className="text-navy-900" />
                <span className="absolute -top-1.5 -right-2 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[11px] font-bold text-navy-950">{totals.count}</span>
              </span>
              <span className="hidden text-left text-xs leading-tight lg:block">
                <span className="block text-mute">Meu carrinho</span>
                <span className="font-bold text-ink tabular-nums">{money(totals.subtotal)}</span>
              </span>
            </button>
          </div>
        </div>
        <div className="wrap pb-3 md:hidden">
          <SearchBox />
        </div>
        <nav className="hidden bg-navy-900 text-white lg:block" aria-label="Departamentos">
          <div className="wrap flex items-center gap-1">
            <AllDepartments />
            {DEPT_LINKS.map(([to, label, wide]) => (
              <Link key={to} to={to} className={`${wide ? 'hidden xl:flex' : 'flex'} h-11 items-center px-3 text-[0.88rem] font-medium whitespace-nowrap hover:bg-white/10 ${path === to ? 'bg-white/10' : ''}`}>
                {label}
              </Link>
            ))}
            <Link to="/orcamento-3d" className="ml-auto flex h-11 items-center gap-1.5 px-3 text-[0.88rem] font-semibold whitespace-nowrap text-[#ff8a6e] hover:bg-white/10">
              <Cube size={17} /> Impressão 3D
            </Link>
            <Link to="/rastreio" className="hidden h-11 items-center gap-1.5 px-3 text-[0.82rem] text-white/70 hover:text-white xl:flex">
              <Truck size={16} /> Rastreio
            </Link>
          </div>
        </nav>
      </header>
      <MobileMenu />
    </>
  )
}
