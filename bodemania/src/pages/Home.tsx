import { AnimatePresence, m } from 'framer-motion'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useCatalogStatus, useProducts, type Product } from '../data/catalog'
import { COLLECTIONS, inCollection, type CollectionId } from '../data/collections'
import { RULES, whatsappLink } from '../config/store'
import { money } from '../lib/format'
import { Link } from '../router'
import { hasBundledPhotos } from '../state/photos'
import { ArrowRight, Card, ChevronLeft, ChevronRight, Cube, Pix, Refresh, Shield, Truck, Upload, Whatsapp } from '../components/Icons'
import { CatalogPlaceholder } from '../components/CatalogStatus'
import ProductCard from '../components/ProductCard'
import ProductImage from '../components/ProductImage'

/** Produto com foto real (do banco ou da pasta do projeto). */
const hasPhoto = (p: Product) => !p.href && !!(p.images?.length || hasBundledPhotos(p.slug))
const minPrice = (items: Product[]) => (items.length ? Math.min(...items.map((p) => p.price)) : 0)

/** Ordena com os de foto primeiro (vitrine nunca abre com ilustração se houver foto). */
const photosFirst = (items: Product[]) => [...items.filter(hasPhoto), ...items.filter((p) => !hasPhoto(p))]

/* ───────────────────────── Banner rotativo ───────────────────────── */

type Slide = { id: string; bg: string; content: ReactNode }

function PhotoStack({ items }: { items: Product[] }) {
  return (
    <div className="grid grid-cols-4 gap-2 md:grid-cols-2 md:gap-3">
      {items.slice(0, 4).map((p, i) => (
        <Link key={p.id} to={`/p/${p.slug}`} className={`grid aspect-square place-items-center overflow-hidden rounded-lg bg-white shadow-lg ring-1 ring-black/5 transition hover:-translate-y-0.5 md:rounded-xl ${i % 2 ? 'md:translate-y-3' : ''}`}>
          <ProductImage p={p} fit="contain" className="h-full w-full p-2" />
        </Link>
      ))}
    </div>
  )
}

function HeroCarousel({ products }: { products: Product[] }) {
  const cargos = photosFirst(inCollection('cargos', products))
  const paramentos = photosFirst(inCollection('paramentos', products))
  const presentes = photosFirst(inCollection('presentes', products))
  const slides: Slide[] = []

  if (cargos.length)
    slides.push({
      id: 'cargos',
      bg: 'bg-gradient-to-br from-navy-950 via-navy-900 to-navy-700 text-white',
      content: (
        <>
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-gold-300 uppercase">Botons de cargo</p>
            <h2 className="mt-3 text-3xl leading-[1.05] font-extrabold md:text-5xl">
              Todos os cargos
              <br />
              da sua Loja
            </h2>
            <p className="mt-3 max-w-sm text-sm text-white/70 md:text-base">Diácono, Experto, Tesoureiro, Mestre de Cerimônias, Guarda do Templo e muito mais.</p>
            <p className="mt-5 text-sm text-white/70">
              a partir de <span className="text-3xl font-extrabold text-gold-300 tabular-nums">{money(minPrice(cargos))}</span>
            </p>
            <Link to="/colecao/cargos" className="btn btn-gold mt-5">
              Ver botons de cargo <ArrowRight size={18} />
            </Link>
          </div>
          <PhotoStack items={cargos} />
        </>
      ),
    })

  if (paramentos.length)
    slides.push({
      id: 'paramentos',
      bg: 'bg-gradient-to-br from-gold-50 via-white to-gold-100 text-navy-950',
      content: (
        <>
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-gold-700 uppercase">Paramentos</p>
            <h2 className="mt-3 text-3xl leading-[1.05] font-extrabold md:text-5xl">
              Conjuntos, punhos
              <br />e cintos
            </h2>
            <p className="mt-3 max-w-sm text-sm text-mute md:text-base">Para a sessão, a posse e o cargo. Peças sob encomenda conforme o rito e a Potência.</p>
            <p className="mt-5 text-sm text-mute">
              a partir de <span className="text-3xl font-extrabold text-navy-900 tabular-nums">{money(minPrice(paramentos))}</span>
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link to="/colecao/paramentos" className="btn btn-primary">
                Ver paramentos <ArrowRight size={18} />
              </Link>
              <a href={whatsappLink('Olá, Bodemania! Quero encomendar paramentos.')} target="_blank" rel="noreferrer" className="btn btn-ghost">
                <Whatsapp size={18} className="text-ok" /> Encomendar
              </a>
            </div>
          </div>
          <PhotoStack items={[...paramentos, ...presentes]} />
        </>
      ),
    })

  slides.push({
    id: 'pagamento',
    bg: 'bg-gradient-to-br from-[#0f5a3a] via-ok to-[#22a56b] text-white',
    content: (
      <>
        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-white/80 uppercase">Condições Bodemania</p>
          <h2 className="mt-3 text-3xl leading-[1.05] font-extrabold md:text-5xl">
            {RULES.pixDiscount * 100}% OFF
            <br />
            pagando no Pix
          </h2>
          <p className="mt-3 max-w-sm text-sm text-white/80 md:text-base">
            Ou parcele em até {RULES.maxInstallments}x sem juros no cartão. Frete grátis acima de {money(RULES.freeShippingFrom)}.
          </p>
          <Link to="/loja" className="btn mt-6 bg-white text-ok hover:bg-white/90">
            Aproveitar agora <ArrowRight size={18} />
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-3 text-center">
          {[
            [<Pix key="p" size={30} />, `${RULES.pixDiscount * 100}% off`, 'no Pix'],
            [<Card key="c" size={30} />, `${RULES.maxInstallments}x`, 'sem juros'],
            [<Truck key="t" size={30} />, 'Frete grátis', `acima de R$ ${RULES.freeShippingFrom}`],
          ].map(([icon, a, b]) => (
            <div key={String(a)} className="rounded-xl bg-white/12 p-4 ring-1 ring-white/20 backdrop-blur">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-white text-ok">{icon}</span>
              <p className="mt-3 text-lg font-extrabold">{a}</p>
              <p className="text-xs text-white/75">{b}</p>
            </div>
          ))}
        </div>
      </>
    ),
  })

  slides.push({
    id: '3d',
    bg: 'bg-[#121317] text-white layers',
    content: (
      <>
        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-filament uppercase">Impressão 3D · orçamento na hora</p>
          <h2 className="mt-3 text-3xl leading-[1.05] font-extrabold md:text-5xl">
            Tem um arquivo 3D?
            <br />O preço sai em segundos.
          </h2>
          <p className="mt-3 max-w-sm text-sm text-white/70 md:text-base">Envie seu STL, escolha material e cor e veja o valor na hora. Produção em 2 a 5 dias úteis.</p>
          <Link to="/orcamento-3d" className="btn btn-filament mt-6">
            <Cube size={18} /> Fazer orçamento
          </Link>
        </div>
        <div className="hidden place-items-center md:grid">
          <span className="grid h-48 w-48 place-items-center rounded-full bg-filament/15 text-filament ring-1 ring-filament/30">
            <Upload size={64} />
          </span>
        </div>
      </>
    ),
  })

  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const n = slides.length
  useEffect(() => {
    if (paused || n < 2) return
    const t = window.setTimeout(() => setI((x) => (x + 1) % n), 6500)
    return () => window.clearTimeout(t)
  }, [i, paused, n])
  const cur = slides[i % n]

  return (
    <section className="wrap pt-4 md:pt-6" aria-roledescription="carrossel" aria-label="Destaques">
      <div className="relative overflow-hidden rounded-2xl" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={cur.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className={`grid min-h-[440px] items-center gap-6 px-5 pt-7 pb-10 md:min-h-[400px] md:grid-cols-[1.1fr_1fr] md:gap-8 md:px-14 md:py-12 ${cur.bg}`}
            aria-roledescription="slide"
          >
            {cur.content}
          </m.div>
        </AnimatePresence>
        {n > 1 && (
          <>
            <button type="button" onClick={() => setI((x) => (x - 1 + n) % n)} className="absolute top-1/2 left-2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-navy-900 shadow-lg hover:bg-white md:grid" aria-label="Banner anterior">
              <ChevronLeft size={22} />
            </button>
            <button type="button" onClick={() => setI((x) => (x + 1) % n)} className="absolute top-1/2 right-2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-navy-900 shadow-lg hover:bg-white md:grid" aria-label="Próximo banner">
              <ChevronRight size={22} />
            </button>
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
              {slides.map((s, k) => (
                <button key={s.id} type="button" onClick={() => setI(k)} className={`h-2.5 rounded-full transition-all ${k === i % n ? 'w-7 bg-gold' : 'w-2.5 bg-white/60 ring-1 ring-black/10'}`} aria-label={`Banner ${k + 1}`} aria-current={k === i % n} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  )
}

/* ───────────────────────── Vantagens ───────────────────────── */

function Benefits() {
  const items = [
    { icon: Truck, title: 'Frete grátis', text: `acima de ${money(RULES.freeShippingFrom)}` },
    { icon: Pix, title: `${RULES.pixDiscount * 100}% off no Pix`, text: 'aprovação na hora' },
    { icon: Card, title: `${RULES.maxInstallments}x sem juros`, text: 'em todos os cartões' },
    { icon: Refresh, title: 'Troca fácil', text: '7 dias para se arrepender' },
    { icon: Shield, title: 'Compra segura', text: 'site protegido' },
  ]
  return (
    <section className="wrap mt-4">
      <div className="no-scrollbar flex snap-x overflow-x-auto rounded-xl border border-line bg-white md:grid md:grid-cols-5 md:overflow-visible">
        {items.map(({ icon: Icon, title, text }, i) => (
          <div key={title} className={`flex min-w-[200px] snap-start items-center gap-3 px-4 py-3.5 md:min-w-0 ${i > 0 ? 'border-l border-line' : ''}`}>
            <Icon size={26} className="shrink-0 text-gold-600" />
            <span>
              <span className="block text-sm font-bold">{title}</span>
              <span className="block text-xs text-mute">{text}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}

/* ───────────────────────── Departamentos ───────────────────────── */

function Departments({ products }: { products: Product[] }) {
  const items = COLLECTIONS.map((c) => {
    const list = inCollection(c.id, products)
    const withPhoto = list.filter(hasPhoto)
    return { c, count: list.length, cover: withPhoto.find((p) => p.slug === c.cover) ?? withPhoto[0] ?? list[0] }
  }).filter((x) => x.count > 0)
  return (
    <section className="wrap mt-10 md:mt-12">
      <Heading title="Compre por departamento" />
      <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-8 md:px-0">
        {items.map(({ c, count, cover }) => (
          <Link key={c.id} to={`/colecao/${c.id}`} className="group flex w-24 shrink-0 flex-col items-center text-center md:w-auto">
            <span className="grid aspect-square w-full place-items-center overflow-hidden rounded-full border-2 border-line bg-white transition group-hover:border-gold group-hover:shadow-lg">
              {c.id === 'impressao-3d' && !hasPhoto(cover) ? <Cube size={36} className="text-filament" /> : <ProductImage p={cover} fit="contain" className="h-full w-full p-3 transition duration-500 group-hover:scale-110" />}
            </span>
            <span className="mt-2 text-sm leading-tight font-semibold group-hover:text-navy-600">{c.name}</span>
            <span className="text-[0.7rem] text-mute">{count} itens</span>
          </Link>
        ))}
      </div>
    </section>
  )
}

/* ───────────────────────── Prateleiras ───────────────────────── */

function Heading({ title, to, sub }: { title: string; to?: string; sub?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4 border-b border-line pb-2">
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-navy-950 md:text-2xl">{title}</h2>
        {sub && <p className="text-sm text-mute">{sub}</p>}
      </div>
      {to && (
        <Link to={to} className="flex shrink-0 items-center gap-1 text-sm font-semibold text-navy-600 hover:underline">
          Ver todos <ArrowRight size={15} />
        </Link>
      )}
    </div>
  )
}

function Shelf({ title, sub, to, items }: { title: string; sub?: string; to?: string; items: Product[] }) {
  const row = useRef<HTMLDivElement>(null)
  if (!items.length) return null
  const scroll = (dir: 1 | -1) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.85, behavior: 'smooth' })
  return (
    <section className="wrap mt-10 md:mt-12">
      <Heading title={title} sub={sub} to={to} />
      <div className="relative">
        <div ref={row} className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
          {items.map((p) => (
            <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] md:w-[23.5%] lg:w-[calc((100%-4*0.75rem)/5)]">
              <ProductCard p={p} compact />
            </div>
          ))}
        </div>
        {items.length > 5 && (
          <>
            <button type="button" onClick={() => scroll(-1)} className="absolute top-[35%] -left-4 hidden h-10 w-10 place-items-center rounded-full border border-line bg-white shadow-md hover:bg-paper lg:grid" aria-label={`Voltar em ${title}`}>
              <ChevronLeft size={20} />
            </button>
            <button type="button" onClick={() => scroll(1)} className="absolute top-[35%] -right-4 hidden h-10 w-10 place-items-center rounded-full border border-line bg-white shadow-md hover:bg-paper lg:grid" aria-label={`Avançar em ${title}`}>
              <ChevronRight size={20} />
            </button>
          </>
        )}
      </div>
    </section>
  )
}

function PromoBanners({ products }: { products: Product[] }) {
  const lodge = photosFirst(inCollection('cargos', products)).slice(0, 3)
  return (
    <section className="wrap mt-10 grid gap-4 md:mt-12 md:grid-cols-2">
      <div className="flex items-center justify-between gap-4 overflow-hidden rounded-2xl bg-navy-900 p-6 text-white md:p-8">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold tracking-widest text-gold-300 uppercase">Para Lojas e Potências</p>
          <h3 className="mt-2 text-2xl leading-tight font-extrabold">Kit de cargos para toda a diretoria</h3>
          <p className="mt-2 text-sm text-white/70">Compras em quantidade com condição especial.</p>
          <a href={whatsappLink('Olá, Bodemania! Quero um orçamento para a minha Loja.')} target="_blank" rel="noreferrer" className="btn btn-gold btn-sm mt-4">
            <Whatsapp size={16} /> Pedir orçamento
          </a>
        </div>
        <div className="hidden shrink-0 grid-cols-2 gap-2 sm:grid">
          {lodge.slice(0, 2).map((p, i) => (
            <span key={p.id} className={`grid h-24 w-24 place-items-center rounded-xl bg-white shadow-xl xl:h-28 xl:w-28 ${i === 1 ? 'translate-y-4' : '-translate-y-2'}`}>
              <ProductImage p={p} fit="contain" className="h-full w-full p-2" />
            </span>
          ))}
        </div>
      </div>
      <Link to="/orcamento-3d" className="layers group relative flex items-center overflow-hidden rounded-2xl bg-[#121317] p-6 text-white md:p-8">
        <div className="absolute -right-16 -bottom-16 h-64 w-64 rounded-full bg-filament/30 blur-3xl" />
        <div className="relative max-w-[70%]">
          <p className="text-xs font-bold tracking-widest text-filament uppercase">Ateliê 3D</p>
          <h3 className="mt-2 text-2xl leading-tight font-extrabold">Imprima o seu arquivo ou peça uma peça sob medida</h3>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-filament group-hover:underline">
            Orçamento instantâneo <ArrowRight size={16} />
          </span>
        </div>
        <Cube size={88} className="absolute right-6 text-filament/80 transition group-hover:rotate-12" />
      </Link>
    </section>
  )
}

/* ───────────────────────── Página ───────────────────────── */

export default function Home() {
  const products = useProducts()
  const status = useCatalogStatus()
  const shelf = useMemo(() => products.filter((p) => !p.href), [products])
  const col = (id: CollectionId) => photosFirst(inCollection(id, products)).slice(0, 15)
  const highlights = useMemo(() => {
    const flagged = shelf.filter((p) => p.badge === 'Mais vendido' || p.badge === 'Novo' || p.compareAt)
    const featured = [...flagged, ...photosFirst(inCollection('paramentos', shelf)), ...photosFirst(inCollection('presentes', shelf)), ...photosFirst(shelf)]
    return photosFirst([...new Map(featured.map((p) => [p.id, p])).values()]).slice(0, 15)
  }, [shelf])

  if (!products.length)
    return (
      <div className="wrap py-10">
        <CatalogPlaceholder status={status} />
      </div>
    )

  return (
    <>
      <HeroCarousel products={shelf} />
      <Benefits />
      <Departments products={shelf} />
      <Shelf title="Destaques da loja" sub="Os mais procurados pelos Irmãos" to="/loja" items={highlights} />
      <Shelf title="Botons de cargo" sub="Para toda a diretoria da Loja" to="/colecao/cargos" items={col('cargos')} />
      <PromoBanners products={shelf} />
      <Shelf title="Paramentos e presentes" to="/colecao/paramentos" items={[...col('paramentos'), ...col('presentes')]} />
      <Shelf title="DeMolay" to="/colecao/demolay" items={col('demolay')} />
      <Shelf title="Arco-Íris e Filhas de Jó" to="/colecao/arco-iris" items={[...col('arco-iris'), ...col('filhas-de-jo')]} />
      <Shelf title="Impressão 3D" sub="Decoração, utilidades e peças sob medida" to="/colecao/impressao-3d" items={col('impressao-3d')} />
    </>
  )
}
