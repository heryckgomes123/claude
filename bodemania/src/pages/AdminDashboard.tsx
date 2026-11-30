import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import type { Product } from '../data/catalog'
import { formatDate, money } from '../lib/format'
import { Link } from '../router'
import { hasBundledPhotos } from '../state/photos'
import { messageOf, toast, useUser, type Order } from '../state/shop'
import { Alert, ArrowRight, Bag, Box, Card, Chart, Clock, Plus, Tag, Users } from '../components/Icons'
import ProductImage from '../components/ProductImage'
import { StatusPill } from './OrderPage'
import { useAdminOrders } from './AdminOrders'
import { AdminTitle, Panel, Stat } from './AdminShared'

const DAY = 86_400_000
const isPaid = (o: Order) => o.status !== 'aguardando' && o.status !== 'cancelado'
const dayKey = (d: Date) => d.toISOString().slice(0, 10)

function SalesChart({ orders }: { orders: Order[] }) {
  const days = useMemo(() => {
    const today = new Date()
    today.setHours(12, 0, 0, 0)
    const list = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(today.getTime() - (13 - i) * DAY)
      return { key: dayKey(d), label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }), total: 0, count: 0 }
    })
    for (const o of orders.filter(isPaid)) {
      const k = dayKey(new Date(new Date(o.createdAt).setHours(12, 0, 0, 0)))
      const d = list.find((x) => x.key === k)
      if (d) {
        d.total += o.total
        d.count += 1
      }
    }
    return list
  }, [orders])
  const max = Math.max(...days.map((d) => d.total), 1)
  const sum = days.reduce((s, d) => s + d.total, 0)

  return (
    <Panel title="Vendas pagas · últimos 14 dias" action={<span className="text-sm font-bold text-navy-950 tabular-nums">{money(sum)}</span>}>
      <div className="px-4 pt-4 pb-3 md:px-5">
        {sum === 0 ? (
          <p className="grid h-44 place-items-center text-center text-sm text-mute">Nenhuma venda paga nos últimos 14 dias.</p>
        ) : (
          <div className="flex h-44 items-end gap-1.5" role="img" aria-label={`Vendas por dia, total ${money(sum)}`}>
            {days.map((d) => (
              <div key={d.key} className="group relative flex h-full flex-1 flex-col justify-end">
                <div className="w-full rounded-t-md bg-navy-700 transition group-hover:bg-gold" style={{ height: `${Math.max(d.total ? 4 : 1, (d.total / max) * 100)}%`, opacity: d.total ? 1 : 0.25 }} />
                <span className="pointer-events-none absolute -top-9 left-1/2 z-10 hidden -translate-x-1/2 rounded-md bg-navy-950 px-2 py-1 text-[11px] whitespace-nowrap text-white group-hover:block">
                  {d.label}: {money(d.total)} · {d.count} ped.
                </span>
              </div>
            ))}
          </div>
        )}
        <div className="mt-1.5 flex justify-between text-[10px] text-mute">
          <span>{days[0].label}</span>
          <span>{days[6].label}</span>
          <span>hoje</span>
        </div>
      </div>
    </Panel>
  )
}

export function AdminDashboard() {
  const user = useUser()
  const { orders } = useAdminOrders()
  const [products, setProducts] = useState<Product[]>([])
  useEffect(() => {
    api.admin.loadProducts().then(setProducts).catch((e) => toast(messageOf(e), 'err'))
  }, [])

  const since = Date.now() - 30 * DAY
  const last30 = orders.filter((o) => new Date(o.createdAt).getTime() >= since)
  const paid30 = last30.filter(isPaid)
  const revenue = paid30.reduce((s, o) => s + o.total, 0)
  const toShip = orders.filter((o) => o.status === 'pago' || o.status === 'producao')
  const waiting = orders.filter((o) => o.status === 'aguardando')

  const active = products.filter((p) => p.active !== false && !p.href)
  const noPhoto = active.filter((p) => !p.images?.length && !hasBundledPhotos(p.slug))
  const lowStock = active.filter((p) => p.stock !== undefined && p.stock <= 3)
  const suspicious = active.filter((p) => /\bteste\b|fict[ií]cio/i.test(p.name) || p.price <= 1)

  const top = useMemo(() => {
    const m = new Map<string, { id: string; name: string; qty: number; total: number }>()
    for (const o of orders.filter(isPaid))
      for (const it of o.items) {
        const cur = m.get(it.productId) ?? { id: it.productId, name: it.name, qty: 0, total: 0 }
        cur.qty += it.qty
        cur.total += it.qty * it.unitPrice
        m.set(it.productId, cur)
      }
    return [...m.values()].sort((a, b) => b.qty - a.qty).slice(0, 5)
  }, [orders])

  const alerts: { tone: 'err' | 'warn'; text: string; to: string }[] = [
    ...suspicious.map((p) => ({ tone: 'err' as const, text: `“${p.name}” está ATIVO na loja por ${money(p.price)}. Clientes podem comprar. Desative se for só teste.`, to: '/admin/produtos' })),
    ...(toShip.length ? [{ tone: 'warn' as const, text: `${toShip.length} ${toShip.length === 1 ? 'pedido pago espera' : 'pedidos pagos esperam'} produção ou envio.`, to: '/admin/pedidos' }] : []),
    ...(lowStock.length ? [{ tone: 'warn' as const, text: `${lowStock.length} produto(s) com estoque baixo (3 ou menos).`, to: '/admin/produtos' }] : []),
    ...(noPhoto.length ? [{ tone: 'warn' as const, text: `${noPhoto.length} produto(s) ativo(s) sem foto — fotos vendem mais.`, to: '/admin/produtos' }] : []),
  ]

  const hour = new Date().getHours()
  const hello = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'

  return (
    <div>
      <AdminTitle
        title={`${hello}, ${user?.name.split(' ')[0] || 'equipe'}!`}
        sub="Resumo da loja nos últimos 30 dias."
        action={
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/produtos?novo=1" className="btn btn-primary btn-sm">
              <Plus size={16} /> Novo produto
            </Link>
            <Link to="/admin/cupons" className="btn btn-ghost btn-sm">
              <Tag size={16} /> Criar cupom
            </Link>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Faturamento (pagos)" value={money(revenue)} hint={`${paid30.length} pedidos pagos`} tone="ok" icon={<Chart size={18} />} />
        <Stat label="Ticket médio" value={money(paid30.length ? revenue / paid30.length : 0)} hint="por pedido pago" icon={<Card size={18} />} />
        <Stat label="Para preparar / enviar" value={String(toShip.length)} hint="pagos ou em produção" tone="filament" icon={<Box size={18} />} />
        <Stat label="Aguardando pagamento" value={String(waiting.length)} hint="Pix e boleto em aberto" tone="gold" icon={<Clock size={18} />} />
      </div>

      {alerts.length > 0 && (
        <div className="mt-4 space-y-2">
          {alerts.map((a) => (
            <Link key={a.text} to={a.to} className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition hover:shadow-sm ${a.tone === 'err' ? 'border-err/30 bg-err-50 text-err' : 'border-gold-300 bg-gold-50 text-gold-700'}`}>
              <Alert size={18} className="shrink-0" />
              <span className="flex-1">{a.text}</span>
              <ArrowRight size={16} className="shrink-0" />
            </Link>
          ))}
        </div>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <SalesChart orders={orders} />
        <Panel title="Catálogo">
          <dl className="divide-y divide-line text-sm">
            {[
              ['Produtos ativos na loja', active.length],
              ['Inativos (não aparecem)', products.filter((p) => p.active === false).length],
              ['Sem foto', noPhoto.length],
              ['Estoque baixo', lowStock.length],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between px-4 py-3 md:px-5">
                <dt className="text-mute">{k}</dt>
                <dd className="font-bold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="border-t border-line p-3">
            <Link to="/admin/produtos" className="btn btn-ghost btn-sm w-full">
              Gerenciar produtos
            </Link>
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Panel
          title="Últimos pedidos"
          action={
            <Link to="/admin/pedidos" className="text-xs font-semibold text-navy-600 hover:underline">
              Ver todos
            </Link>
          }
        >
          {orders.length === 0 ? (
            <p className="p-8 text-center text-sm text-mute">Nenhum pedido ainda.</p>
          ) : (
            <ul className="divide-y divide-line">
              {orders.slice(0, 6).map((o) => (
                <li key={o.id}>
                  <Link to="/admin/pedidos" className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm hover:bg-paper md:px-5">
                    <span className="font-bold text-navy-900">{o.id}</span>
                    <span className="min-w-0 flex-1 truncate">{o.customer.name}</span>
                    <span className="text-xs text-mute">{formatDate(o.createdAt)}</span>
                    <span className="font-semibold tabular-nums">{money(o.total)}</span>
                    <StatusPill order={o} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Mais vendidos">
          {top.length === 0 ? (
            <p className="p-8 text-center text-sm text-mute">Aparece aqui depois das primeiras vendas.</p>
          ) : (
            <ul className="divide-y divide-line">
              {top.map((t, i) => (
                <li key={t.id} className="flex items-center gap-3 px-4 py-2.5 text-sm md:px-5">
                  <span className="w-4 text-xs font-bold text-mute">{i + 1}</span>
                  <ProductImage productId={t.id} fit="contain" className="h-10 w-10 shrink-0 rounded-lg bg-white ring-1 ring-line" />
                  <span className="min-w-0 flex-1 truncate">{t.name}</span>
                  <span className="text-xs text-mute tabular-nums">{t.qty} un.</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {[
          { to: '/admin/clientes', icon: Users, title: 'Clientes', text: 'Cadastros da loja' },
          { to: '/admin/equipe', icon: Users, title: 'Equipe do painel', text: 'Dar acesso a outra pessoa' },
          { to: '/', icon: Bag, title: 'Ver a loja', text: 'Como o cliente vê' },
        ].map(({ to, icon: Icon, title, text }) => (
          <Link key={to} to={to} className="flex items-center gap-3 rounded-xl border border-line bg-white p-4 hover:border-navy-700">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-navy-100 text-navy-700">
              <Icon size={19} />
            </span>
            <span className="flex-1">
              <span className="block text-sm font-bold">{title}</span>
              <span className="text-xs text-mute">{text}</span>
            </span>
            <ArrowRight size={16} className="text-mute" />
          </Link>
        ))}
      </div>
    </div>
  )
}
