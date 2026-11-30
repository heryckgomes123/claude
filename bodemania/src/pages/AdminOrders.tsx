import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import { formatDate, money, normalize } from '../lib/format'
import { maskCEP } from '../lib/masks'
import { Link } from '../router'
import { STATUS_FLOW, dbStore, messageOf, statusLabel, toast, type Order, type OrderItem, type OrderStatus } from '../state/shop'
import { ChevronDown, Copy, Search } from '../components/Icons'
import ProductImage from '../components/ProductImage'
import { StatusPill, Timeline } from './OrderPage'
import { AdminTitle } from './AdminShared'

/** Recarrega os pedidos (produção) a cada 30 s enquanto a tela estiver aberta. */
export function useAdminOrders() {
  const orders = dbStore.use((s) => s.orders)
  const [loading, setLoading] = useState(api.mode === 'supabase')
  useEffect(() => {
    if (api.mode !== 'supabase') return
    const load = () => api.admin.loadOrders().catch((e) => toast(messageOf(e), 'err')).finally(() => setLoading(false))
    void load()
    const t = window.setInterval(load, 30_000)
    return () => window.clearInterval(t)
  }, [])
  return { orders, loading }
}

const FILTER_LABEL: Record<OrderStatus, string> = {
  aguardando: 'Aguardando pgto',
  pago: 'Pago',
  producao: 'Em produção',
  enviado: 'Enviado',
  entregue: 'Entregue',
  cancelado: 'Cancelado',
}

export function AdminOrders() {
  const { orders, loading } = useAdminOrders()
  const [filter, setFilter] = useState<OrderStatus | 'todos'>('todos')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState('')

  const count = (s: OrderStatus) => orders.filter((o) => o.status === s).length
  const list = useMemo(() => {
    const term = normalize(q.trim())
    return orders.filter((o) => (filter === 'todos' || o.status === filter) && (!term || normalize(`${o.id} ${o.customer.name} ${o.customer.email} ${o.tracking ?? ''}`).includes(term)))
  }, [orders, filter, q])

  return (
    <div>
      <AdminTitle title="Pedidos" sub={`${orders.length} pedidos · ${count('pago') + count('producao')} para preparar/enviar`} />

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
          <button type="button" className="chip !rounded-lg" aria-pressed={filter === 'todos'} onClick={() => setFilter('todos')}>
            Todos · {orders.length}
          </button>
          {[...STATUS_FLOW, 'cancelado' as const].map((s) => (
            <button key={s} type="button" className="chip !rounded-lg" aria-pressed={filter === s} onClick={() => setFilter(s)}>
              {FILTER_LABEL[s]} · {count(s)}
            </button>
          ))}
        </div>
        <label className="relative md:w-72">
          <Search size={17} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-mute" />
          <input className="field !min-h-10 !pl-9 text-sm" placeholder="Nº do pedido, cliente ou e-mail" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar pedido" />
        </label>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-line bg-white">
        <div className="hidden grid-cols-[130px_1fr_150px_120px_150px_28px] gap-4 border-b border-line bg-paper px-4 py-2.5 text-xs font-semibold text-mute md:grid">
          <span>Pedido</span>
          <span>Cliente</span>
          <span>Data</span>
          <span className="text-right">Total</span>
          <span>Situação</span>
          <span />
        </div>
        {loading && !orders.length && <p className="p-10 text-center text-sm text-mute">Carregando pedidos…</p>}
        {!loading && list.length === 0 && <p className="p-10 text-center text-sm text-mute">{orders.length ? 'Nenhum pedido com esse filtro.' : 'Nenhum pedido ainda. Quando alguém comprar, ele aparece aqui.'}</p>}
        <div className="divide-y divide-line">
          {list.map((o) => (
            <OrderRow key={o.id} o={o} open={open === o.id} onToggle={() => setOpen(open === o.id ? '' : o.id)} />
          ))}
        </div>
      </div>
    </div>
  )
}

function PrintInfo({ item }: { item: OrderItem }) {
  const p = item.print as Record<string, any> | undefined
  const [busy, setBusy] = useState(false)
  if (!p) return null
  const open = async (path: string) => {
    setBusy(true)
    try {
      window.open(await api.admin.signedUrl(path), '_blank', 'noopener')
    } catch (e) {
      toast(messageOf(e), 'err')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="mt-1 rounded-lg bg-paper px-2 py-1.5 text-xs">
      <p>
        {p.origin === 'arquivo' ? 'Arquivo do cliente' : 'ESTIMATIVA por medidas — confirmar com o cliente'} · {String(p.material).toUpperCase()} {p.color} · {p.quality} · {p.infill}% · escala {p.scale}%
      </p>
      <p>
        ≈ {p.grams} g · ≈ {p.hours} h por peça · {Array.isArray(p.size) ? p.size.join(' × ') : ''} mm
      </p>
      {p.filePath && (
        <button type="button" className="mt-1 font-semibold text-navy-700 underline" disabled={busy} onClick={() => open(p.filePath)}>
          {busy ? 'Abrindo…' : 'Baixar arquivo STL'}
        </button>
      )}
    </div>
  )
}

function OrderRow({ o, open, onToggle }: { o: Order; open: boolean; onToggle: () => void }) {
  const i = STATUS_FLOW.indexOf(o.status)
  const next = i >= 0 && i < STATUS_FLOW.length - 1 ? STATUS_FLOW[i + 1] : null
  const [tracking, setTracking] = useState(o.tracking ?? '')
  const [busy, setBusy] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [refund, setRefund] = useState(true)
  const needsTracking = next === 'enviado' && !o.digitalOnly && o.shippingOption.id !== 'pickup'
  const canCancel = ['aguardando', 'pago', 'producao'].includes(o.status)
  const paidViaGateway = api.mode === 'supabase' && o.status !== 'aguardando'

  const run = async (status: OrderStatus, extra: { refund?: boolean; note?: string } = {}) => {
    setBusy(true)
    try {
      await api.admin.setStatus({ orderId: o.id, status, tracking: tracking || undefined, ...extra })
      toast(status === 'cancelado' ? 'Pedido cancelado' : 'Status atualizado e cliente avisado')
      setConfirmCancel(false)
    } catch (e) {
      toast(messageOf(e), 'err')
    } finally {
      setBusy(false)
    }
  }

  const copyAddress = () => {
    const a = o.address
    const text = a ? `${a.recipient}\n${a.street}, ${a.number} ${a.complement}\n${a.district} — ${a.city}/${a.uf}\nCEP ${maskCEP(a.cep)}\nTel. ${o.customer.phone}` : ''
    navigator.clipboard?.writeText(text).then(() => toast('Endereço copiado'), () => toast('Não foi possível copiar', 'err'))
  }

  return (
    <div className={open ? 'bg-paper/40' : ''}>
      <button type="button" onClick={onToggle} className="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-left hover:bg-paper/60 md:grid-cols-[130px_1fr_150px_120px_150px_28px]" aria-expanded={open}>
        <span className="font-bold text-navy-900">{o.id}</span>
        <span className="truncate text-sm md:order-none">{o.customer.name}</span>
        <span className="text-xs text-mute md:text-sm">{formatDate(o.createdAt, true)}</span>
        <span className="text-sm font-semibold tabular-nums md:text-right">{money(o.total)}</span>
        <span>
          <StatusPill order={o} />
        </span>
        <ChevronDown size={18} className={`hidden text-mute transition md:block ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="grid gap-6 border-t border-line bg-white p-4 md:grid-cols-2 md:p-6">
          <div className="space-y-4 text-sm">
            <div>
              <p className="mb-1 text-xs font-semibold text-mute uppercase">Itens</p>
              {o.items.map((it, k) => (
                <div key={k} className="flex gap-2 py-1.5">
                  {it.photo ? (
                    <a href={it.photo} target="_blank" rel="noreferrer" title="Abrir foto do cliente">
                      <img src={it.photo} alt="" className="h-12 w-12 rounded-lg object-cover" />
                    </a>
                  ) : (
                    <ProductImage productId={it.productId} color={it.color} fit="contain" className="h-12 w-12 rounded-lg bg-white ring-1 ring-line" />
                  )}
                  <div className="min-w-0">
                    <p className="font-medium">
                      {it.qty}× {it.name} <span className="text-mute">· {money(it.unitPrice)}</span>
                    </p>
                    <p className="text-xs text-mute">{it.variant.join(' · ')}</p>
                    {it.personalization && <p className="text-xs font-medium text-navy-700">Personalização: “{it.personalization}”</p>}
                    <PrintInfo item={it} />
                  </div>
                </div>
              ))}
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold text-mute uppercase">Cliente</p>
              <p>
                {o.customer.name} · CPF {o.customer.cpf}
                <br />
                {o.customer.email} · {o.customer.phone}
              </p>
            </div>
            <div>
              <p className="mb-1 flex items-center justify-between text-xs font-semibold text-mute uppercase">
                <span>Entrega · {o.shippingOption.label}</span>
                {o.address && (
                  <button type="button" onClick={copyAddress} className="flex items-center gap-1 normal-case text-navy-700 underline">
                    <Copy size={13} /> copiar
                  </button>
                )}
              </p>
              {o.address ? (
                <p>
                  {o.address.recipient} — {o.address.street}, {o.address.number} {o.address.complement}
                  <br />
                  {o.address.district} · {o.address.city}/{o.address.uf} · {maskCEP(o.address.cep)}
                </p>
              ) : (
                <p className="text-mute">{o.digitalOnly ? 'Entrega digital' : 'Retirada no ateliê'}</p>
              )}
              {o.notes && <p className="mt-2 rounded-lg bg-paper px-2 py-1 text-xs">Obs.: {o.notes}</p>}
            </div>
            <p className="text-xs text-mute">
              Pagamento: {o.payment.method}
              {o.payment.installments && o.payment.installments > 1 ? ` em ${o.payment.installments}x` : ''} · Total {money(o.total)} (frete {money(o.shipping)})
              {o.coupon ? ` · cupom ${o.coupon}` : ''}
            </p>
          </div>
          <div>
            <Timeline order={o} />
            <div className="mt-5 space-y-3">
              {needsTracking && (
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-mute uppercase">Código de rastreio (Correios)</span>
                  <input className="field !min-h-11 uppercase" value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="AA123456789BR" maxLength={30} />
                </label>
              )}
              <div className="flex flex-wrap gap-2">
                {next && (
                  <button type="button" className="btn btn-primary btn-sm" disabled={busy || (needsTracking && !tracking.trim())} onClick={() => run(next)}>
                    Marcar como “{statusLabel(o, next)}”
                  </button>
                )}
                {canCancel && !confirmCancel && (
                  <button type="button" className="btn btn-sm text-err hover:bg-err-50" onClick={() => setConfirmCancel(true)}>
                    Cancelar pedido
                  </button>
                )}
                <Link to={`/pedido/${o.id}`} className="btn btn-ghost btn-sm">
                  Ver como cliente
                </Link>
              </div>
              {confirmCancel && (
                <div className="rounded-xl bg-err-50 p-3 text-sm">
                  <p className="font-semibold text-err">Cancelar {o.id}? O estoque volta e o cliente é avisado.</p>
                  {paidViaGateway && (
                    <label className="mt-2 flex items-center gap-2">
                      <input type="checkbox" className="h-5 w-5 accent-err" checked={refund} onChange={(e) => setRefund(e.target.checked)} /> Devolver o dinheiro ao cliente (estorno no Mercado Pago)
                    </label>
                  )}
                  <div className="mt-3 flex gap-2">
                    <button type="button" className="btn btn-sm bg-err text-white" disabled={busy} onClick={() => run('cancelado', { refund: paidViaGateway && refund })}>
                      Sim, cancelar
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmCancel(false)}>
                      Voltar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
