/**
 * Backend de demonstração: tudo no navegador (localStorage). É o que roda no arquivo único de testes
 * e sempre que VITE_SUPABASE_URL não está definida. Nada aqui é seguro nem compartilhado entre aparelhos.
 */
import { COUPONS, PIX_KEY, STORE } from '../config/store'
import { BACKEND } from '../config/env'
import { DEMO_PRODUCTS, catalogStore, productById, type Product } from '../data/catalog'
import { demoHash, uid, onlyDigits } from '../lib/format'
import { resizeImage } from '../lib/image'
import { pixPayload } from '../lib/pix'
import { universeOfCategory } from '../../supabase/functions/_shared/categories'
import { lookupCep, quoteShipping } from '../lib/shipping'
import { cardBrand } from '../lib/validate'
import { itemColor, unitPrice, variantLabels } from '../state/cart'
import { createStore } from '../state/createStore'
import { dbStore, sessionStore, toast, type Order, type OrderItem, type OrderStatus, type SavedAddress, type User } from '../state/stores'
import { slugify } from './mapping'
import { UserFacingError, type AdminCoupon, type Backend } from './types'

/** Conta de administrador da demonstração (o painel exige login com papel "admin", como em produção). */
export const DEMO_ADMIN = { email: 'admin@bodemania.com.br', password: 'bodemania', name: 'Equipe Bodemania' } as const

const NOTES: Record<OrderStatus, string> = {
  aguardando: 'Pedido recebido. Aguardando a confirmação do pagamento.',
  pago: 'Pagamento confirmado! Seu pedido já entrou na fila.',
  producao: 'Seu pedido está sendo produzido e conferido peça a peça.',
  enviado: 'Pedido despachado.',
  entregue: 'Pedido entregue. Obrigado por comprar na Bodemania!',
  cancelado: 'Pedido cancelado.',
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const me = () => dbStore.get().users.find((u) => u.id === sessionStore.get().userId)
const patchUser = (id: string, patch: Partial<User>) => dbStore.set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) }))
const normEmail = (e: string) => e.trim().toLowerCase()

// ───────────────────────── Dados extras da demonstração ─────────────────────────

/** Convites para o painel (e-mails que ainda não criaram conta). */
const teamStore = createStore({ invites: [] as { email: string; at: string }[] }, 'bm.team')

/** Cupons editáveis no painel; começam com os de config/store.ts. */
const couponStore = createStore(
  {
    list: Object.entries(COUPONS).map(
      ([code, c]): AdminCoupon => ({
        code, label: c.label, percent: c.percent ?? null, amount: c.amount ?? null, freeShipping: !!c.freeShipping, minSubtotal: c.min ?? null,
        maxUses: null, uses: 0, expiresAt: null, active: true,
      }),
    ),
  },
  'bm.coupons',
)

/** Edições de produtos feitas no painel da demonstração (por cima do catálogo de exemplo). */
const catalogEdits = createStore({ edits: {} as Record<string, Partial<Product>>, created: [] as Product[] }, 'bm.catalogEdits')

const allProducts = (): Product[] => {
  const { edits, created } = catalogEdits.get()
  return [...DEMO_PRODUCTS, ...created].map((p) => (edits[p.id] ? { ...p, ...edits[p.id] } : p))
}
const publishCatalog = () => catalogStore.set({ products: allProducts().filter((p) => p.active !== false), status: 'ready' })

function saveEdits(next: ReturnType<typeof catalogEdits.get>) {
  if (JSON.stringify(next).length > 4_500_000)
    throw new UserFacingError('Limite de armazenamento do navegador atingido (fotos demais na demonstração). Remova algumas fotos.')
  catalogEdits.set(next)
  publishCatalog()
}

/** Garante a conta de administrador da demonstração. */
function ensureDemoAdmin() {
  const { users } = dbStore.get()
  if (users.some((u) => u.email === DEMO_ADMIN.email)) return
  const admin: User = {
    id: uid('u'), name: DEMO_ADMIN.name, email: DEMO_ADMIN.email, cpf: '', phone: STORE.phone, passHash: demoHash(`${DEMO_ADMIN.email}:${DEMO_ADMIN.password}`),
    createdAt: new Date().toISOString(), addresses: [], newsletter: false, role: 'admin',
  }
  dbStore.set({ users: [...users, admin] })
}

if (BACKEND === 'local') {
  ensureDemoAdmin()
  if (Object.keys(catalogEdits.get().edits).length || catalogEdits.get().created.length) publishCatalog()
}

// ───────────────────────── Pedidos ─────────────────────────

function setOrderStatus(id: string, status: OrderStatus, note?: string) {
  const at = new Date().toISOString()
  dbStore.set((s) => ({
    orders: s.orders.map((o) => {
      if (o.id !== id) return o
      const patch: Partial<Order> = { status, history: [...o.history, { status, at, note: note ?? NOTES[status] }] }
      if (status === 'pago') patch.payment = { ...o.payment, paidAt: at }
      if (status === 'enviado' && !o.digitalOnly && o.shippingOption.id !== 'pickup' && !o.tracking)
        patch.tracking = `${o.shippingOption.id === 'sedex' ? 'SX' : 'PC'}${Math.floor(100000000 + Math.random() * 899999999)}BR`
      return { ...o, ...patch }
    }),
  }))
}

export const localBackend: Backend = {
  mode: 'local',
  async init() {},
  async reloadCatalog() {
    publishCatalog()
  },

  auth: {
    async register(data) {
      const email = normEmail(data.email)
      if (dbStore.get().users.some((u) => u.email === email)) throw new UserFacingError('Já existe uma conta com este e-mail. Que tal entrar?')
      const invited = teamStore.get().invites.some((i) => i.email === email)
      const user: User = {
        id: uid('u'), name: data.name.trim(), email, cpf: data.cpf, phone: data.phone, passHash: demoHash(email + ':' + data.password),
        createdAt: new Date().toISOString(), addresses: [], newsletter: data.newsletter, role: invited ? 'admin' : 'customer',
      }
      if (invited) teamStore.set((s) => ({ invites: s.invites.filter((i) => i.email !== email) }))
      dbStore.set((s) => ({ users: [...s.users, user] }))
      sessionStore.set({ userId: user.id })
      return { needsConfirmation: false }
    },
    async login(emailRaw, password) {
      const email = normEmail(emailRaw)
      const user = dbStore.get().users.find((u) => u.email === email)
      if (!user || user.passHash !== demoHash(email + ':' + password)) throw new UserFacingError('E-mail ou senha incorretos.')
      sessionStore.set({ userId: user.id })
    },
    async logout() {
      sessionStore.set({ userId: '' })
    },
    async resetPassword() {
      toast('Na versão final, enviaremos um link de redefinição para o seu e-mail.', 'info')
    },
    async updatePassword(password) {
      const u = me()
      if (u) patchUser(u.id, { passHash: demoHash(u.email + ':' + password) })
    },
    async updateProfile(patch) {
      const u = me()
      if (u) patchUser(u.id, patch)
    },
    async saveAddress(address) {
      const u = me()
      if (!u) throw new UserFacingError('Entre na sua conta.')
      const exists = u.addresses.some((a) => a.id === address.id)
      patchUser(u.id, { addresses: exists ? u.addresses.map((a) => (a.id === address.id ? address : a)) : [...u.addresses, address] })
      return address
    },
    async removeAddress(id) {
      const u = me()
      if (u) patchUser(u.id, { addresses: u.addresses.filter((a) => a.id !== id) })
    },
  },

  coupons: {
    async check(codeRaw, subtotal) {
      const code = codeRaw.trim().toUpperCase()
      const c = couponStore.get().list.find((x) => x.code === code)
      if (!c || !c.active || (c.expiresAt && new Date(c.expiresAt) < new Date()) || (c.maxUses && c.uses >= c.maxUses)) return { ok: false, error: 'Cupom inválido ou expirado.' }
      if (c.minSubtotal && subtotal < c.minSubtotal) return { ok: false, error: `Válido para pedidos a partir de R$ ${c.minSubtotal}.` }
      return { ok: true, coupon: { code, label: c.label, percent: c.percent, amount: c.amount, freeShipping: c.freeShipping, min: c.minSubtotal } }
    },
  },

  shipping: {
    async quote({ cep, uf, goods, weight, coupon }) {
      const dest = uf ?? (await lookupCep(cep))?.uf
      if (!dest) throw new UserFacingError('CEP não encontrado. Confira os números.')
      return { options: quoteShipping(dest, weight, goods, !!coupon?.freeShipping), source: 'tabela' }
    },
  },

  orders: {
    async create(input) {
      const { method, totals } = input
      await sleep(method === 'card' ? 1600 : 700)
      if (method === 'card' && onlyDigits(input.card?.number ?? '').endsWith('0002')) {
        throw new UserFacingError('Pagamento recusado pela operadora. Confira os dados ou tente outro cartão / Pix.', 'card_rejected')
      }
      const now = new Date().toISOString()
      const n = dbStore.get().orders.length + 1
      const id = `BM-${(1040 + n).toString()}${Math.floor(Math.random() * 9)}`
      const items: OrderItem[] = input.items.map((i) => {
        const p = productById(i.productId)
        return {
          productId: i.productId, name: i.custom?.title ?? p?.name ?? 'Produto', art: p?.art ?? 'servico', color: itemColor(i), universe: p ? universeOfCategory(p.category) : '3d',
          kind: i.custom ? 'physical' : (p?.kind ?? 'physical'), unitPrice: unitPrice(i), qty: i.qty, variant: variantLabels(i), personalization: i.personalization, photo: i.photo,
        }
      })
      const paid = method === 'card'
      const estimate = new Date(Date.now() + (input.leadDays + input.shipping.days + (method === 'boleto' ? 2 : 0)) * 1.4 * 86_400_000).toISOString()
      const order: Order = {
        id, userId: input.user.id, createdAt: now, items, subtotal: totals.subtotal, discount: totals.discount, pixDiscount: totals.pixDiscount, shipping: totals.shipping, total: totals.total,
        coupon: input.coupon?.code,
        payment:
          method === 'pix' ? { method, pixCode: pixPayload({ key: PIX_KEY, name: STORE.name, city: 'DOURADOS', amount: totals.total, txid: id.replace('-', '') }) }
          : method === 'card' ? { method, installments: input.card?.installments, brand: cardBrand(input.card?.number ?? ''), last4: onlyDigits(input.card?.number ?? '').slice(-4), paidAt: now }
          : { method, boletoLine: `34191.${uid().slice(0, 5)} 12345.678901 12345.678901 1 ${String(Math.round(totals.total * 100)).padStart(14, '0')}` },
        customer: { name: input.user.name, email: input.user.email, cpf: input.user.cpf, phone: input.user.phone },
        address: input.address, shippingOption: input.shipping, leadDays: input.leadDays, estimate, status: paid ? 'pago' : 'aguardando',
        history: [{ status: 'aguardando', at: now, note: NOTES.aguardando }, ...(paid ? [{ status: 'pago' as const, at: now, note: NOTES.pago }] : [])],
        notes: input.notes, digitalOnly: input.digitalOnly,
      }
      dbStore.set((s) => ({ orders: [order, ...s.orders] }))
      if (input.coupon?.code) couponStore.set((s) => ({ list: s.list.map((c) => (c.code === input.coupon?.code ? { ...c, uses: c.uses + 1 } : c)) }))
      return { orderId: id }
    },
    async refresh() {},
    async loadMine() {},
  },

  admin: {
    async loadOrders() {},
    async setStatus({ orderId, status, note }) {
      setOrderStatus(orderId, status, note)
    },
    async loadProducts() {
      return allProducts()
    },
    async saveProduct({ id, ...patch }) {
      const s = catalogEdits.get()
      if (patch.slug && allProducts().some((p) => p.slug === patch.slug && p.id !== id)) throw new UserFacingError('Já existe um produto com este endereço (slug).')
      if (s.created.some((p) => p.id === id)) saveEdits({ ...s, created: s.created.map((p) => (p.id === id ? { ...p, ...patch } : p)) })
      else saveEdits({ ...s, edits: { ...s.edits, [id]: { ...s.edits[id], ...patch } } })
    },
    async createProduct(p) {
      const id = `p${Date.now().toString(36)}`
      const product: Product = {
        id, slug: p.slug || `${slugify(p.name)}-${id.slice(-4)}`, short: '', description: [], highlights: [], specs: [], tags: [],
        art: 'servico', kind: 'physical', weight: 0.3, leadDays: 3, ...p, active: false,
      }
      const s = catalogEdits.get()
      saveEdits({ ...s, created: [...s.created, product] })
      return product
    },
    async uploadProductImages(_productId, files) {
      const urls: string[] = []
      for (const f of files) urls.push(await resizeImage(f, 900))
      return urls
    },
    async loadCoupons() {
      return couponStore.get().list
    },
    async saveCoupon(c) {
      const code = c.code.trim().toUpperCase()
      if (!code) throw new UserFacingError('Informe o código do cupom.')
      if (!c.percent && !c.amount && !c.freeShipping) throw new UserFacingError('Informe desconto % ou valor, ou frete grátis.')
      couponStore.set((s) => ({ list: s.list.some((x) => x.code === code) ? s.list.map((x) => (x.code === code ? { ...c, code } : x)) : [{ ...c, code }, ...s.list] }))
    },
    async signedUrl() {
      throw new UserFacingError('Arquivos de clientes só existem com o banco de dados ligado.')
    },
    async loadCustomers() {
      return dbStore.get().users.map((u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, createdAt: u.createdAt }))
    },
    async loadTeam() {
      const admins = dbStore.get().users.filter((u) => u.role === 'admin').map((u) => ({ id: u.id, name: u.name, email: u.email, since: u.createdAt, pending: false }))
      const invites = teamStore.get().invites.map((i) => ({ id: null, name: '', email: i.email, since: i.at, pending: true }))
      return [...admins, ...invites]
    },
    async setAdmin(emailRaw, admin) {
      const email = normEmail(emailRaw)
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new UserFacingError('Digite um e-mail válido.')
      const user = dbStore.get().users.find((u) => u.email === email)
      if (admin) {
        if (user) {
          patchUser(user.id, { role: 'admin' })
          teamStore.set((s) => ({ invites: s.invites.filter((i) => i.email !== email) }))
          return 'promoted'
        }
        teamStore.set((s) => ({ invites: s.invites.some((i) => i.email === email) ? s.invites : [...s.invites, { email, at: new Date().toISOString() }] }))
        return 'invited'
      }
      teamStore.set((s) => ({ invites: s.invites.filter((i) => i.email !== email) }))
      if (user) {
        if (user.id === sessionStore.get().userId) throw new UserFacingError('Você não pode remover o seu próprio acesso.')
        patchUser(user.id, { role: 'customer' })
      }
      return 'removed'
    },
  },
}

export type { SavedAddress }
