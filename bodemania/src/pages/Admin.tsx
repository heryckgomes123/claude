/**
 * Painel da loja (back-office). Só entra quem tem papel "admin":
 *  · produção: contas do Supabase; o acesso é dado pela aba Equipe (ou supabase/manual/criar_admin_cliente.sql);
 *  · demonstração: conta admin@bodemania.com.br / bodemania (criada no navegador por api/local.ts).
 */
import { useState, type ReactNode } from 'react'
import { api } from '../api'
import { DEMO_ADMIN } from '../api/local'
import { STORE } from '../config/store'
import { Link, navigate } from '../router'
import { dbStore, logout, useSessionReady, useUser } from '../state/shop'
import { Box, Chart, External, Grid, Lock, Logout, Menu, Shield, Tag, User, Users, X } from '../components/Icons'
import Logo from '../components/Logo'
import { AuthForms } from './Auth'
import { AdminCoupons, AdminCustomers } from './AdminExtras'
import { AdminDashboard } from './AdminDashboard'
import { AdminOrders } from './AdminOrders'
import { AdminProducts } from './AdminProducts'
import { AdminProfile, AdminTeam } from './AdminTeam'

type Section = '' | 'pedidos' | 'produtos' | 'clientes' | 'cupons' | 'equipe' | 'perfil'

const NAV: { id: Section; label: string; icon: typeof Box }[] = [
  { id: '', label: 'Visão geral', icon: Chart },
  { id: 'pedidos', label: 'Pedidos', icon: Box },
  { id: 'produtos', label: 'Produtos', icon: Grid },
  { id: 'clientes', label: 'Clientes', icon: Users },
  { id: 'cupons', label: 'Cupons', icon: Tag },
  { id: 'equipe', label: 'Equipe', icon: Shield },
  { id: 'perfil', label: 'Meu perfil', icon: User },
]

export default function Admin({ section = '' }: { section?: string }) {
  const user = useUser()
  const ready = useSessionReady()

  if (!ready) return <Gate>Carregando…</Gate>
  if (!user)
    return (
      <Gate>
        <h1 className="mb-1 flex items-center gap-2 text-xl font-bold">
          <Lock size={20} /> Painel da loja
        </h1>
        <p className="mb-5 text-sm text-mute">Entre com a sua conta de administrador.</p>
        <AuthForms onDone={() => undefined} />
        {api.mode === 'local' && (
          <p className="mt-4 rounded-lg bg-gold-50 px-3 py-2 text-center text-xs text-gold-700">
            Demonstração — e-mail <b>{DEMO_ADMIN.email}</b> · senha <b>{DEMO_ADMIN.password}</b>
          </p>
        )}
      </Gate>
    )
  if (user.role !== 'admin')
    return (
      <Gate>
        <h1 className="text-xl font-bold">Acesso restrito</h1>
        <p className="mt-2 text-sm text-mute">
          A conta <b>{user.email}</b> não tem acesso ao painel. Peça para um administrador liberar o seu e-mail em <b>Painel → Equipe</b>.
        </p>
        <button
          type="button"
          className="btn btn-ghost mt-5 w-full"
          onClick={async () => {
            await logout()
          }}
        >
          Entrar com outra conta
        </button>
      </Gate>
    )
  const current = (NAV.some((n) => n.id === section) ? section : '') as Section
  return <Layout section={current} />
}

function Gate({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-navy-950 px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
        <Logo compact />
        <div className="mt-6">{children}</div>
        <Link to="/" className="mt-4 block text-center text-sm text-navy-700 underline">
          Voltar para a loja
        </Link>
      </div>
    </div>
  )
}

function Layout({ section }: { section: Section }) {
  const user = useUser()!
  const [menu, setMenu] = useState(false)
  const toShip = dbStore.use((s) => s.orders.filter((o) => o.status === 'pago' || o.status === 'producao').length)

  const nav = (
    <nav className="flex flex-col gap-0.5 p-3" aria-label="Painel">
      {NAV.map(({ id, label, icon: Icon }) => (
        <Link
          key={id}
          to={id ? `/admin/${id}` : '/admin'}
          onClick={() => setMenu(false)}
          className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${section === id ? 'bg-white/10 text-white' : 'text-white/65 hover:bg-white/5 hover:text-white'}`}
          aria-current={section === id ? 'page' : undefined}
        >
          <Icon size={18} className={section === id ? 'text-gold-300' : ''} />
          <span className="flex-1">{label}</span>
          {id === 'pedidos' && toShip > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-filament px-1.5 text-[11px] font-bold text-white">{toShip}</span>}
        </Link>
      ))}
    </nav>
  )

  const profile = (
    <div className="border-t border-white/10 p-3">
      <Link to="/admin/perfil" onClick={() => setMenu(false)} className="flex items-center gap-3 rounded-lg p-2 hover:bg-white/5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold text-sm font-extrabold text-navy-950">{(user.name || user.email).charAt(0).toUpperCase()}</span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-white">{user.name || 'Administrador'}</span>
          <span className="block truncate text-xs text-white/50">{user.email}</span>
        </span>
      </Link>
      <button
        type="button"
        onClick={async () => {
          await logout()
          navigate('/admin')
        }}
        className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/60 hover:bg-white/5 hover:text-white"
      >
        <Logout size={17} /> Sair do painel
      </button>
    </div>
  )

  return (
    <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[250px_1fr]">
      {/* Barra lateral (desktop) */}
      <aside className="sticky top-0 hidden h-dvh flex-col bg-navy-950 lg:flex">
        <div className="flex h-16 items-center gap-2 border-b border-white/10 px-5">
          <Logo compact dark />
        </div>
        <p className="px-6 pt-4 text-[0.65rem] font-bold tracking-widest text-white/35 uppercase">Painel da loja</p>
        <div className="flex-1 overflow-y-auto">{nav}</div>
        {profile}
      </aside>

      {/* Menu (celular) */}
      {menu && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-navy-950/60" onClick={() => setMenu(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 flex-col bg-navy-950">
            <div className="flex h-14 items-center justify-between border-b border-white/10 px-4">
              <Logo compact dark />
              <button type="button" onClick={() => setMenu(false)} className="grid h-10 w-10 place-items-center rounded-lg text-white hover:bg-white/10" aria-label="Fechar menu">
                <X />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{nav}</div>
            {profile}
          </div>
        </div>
      )}

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-white px-4 md:h-16 md:px-8">
          <button type="button" onClick={() => setMenu(true)} className="-ml-2 grid h-10 w-10 place-items-center rounded-lg hover:bg-paper-2 lg:hidden" aria-label="Abrir menu do painel">
            <Menu size={22} />
          </button>
          <span className="text-sm font-semibold text-mute">
            {NAV.find((n) => n.id === section)?.label}
          </span>
          <div className="ml-auto flex items-center gap-2">
            {STORE.demo && <span className="hidden rounded-md bg-gold-100 px-2.5 py-1 text-xs font-semibold text-gold-700 sm:inline">Demonstração</span>}
            <Link to="/" className="btn btn-ghost btn-sm !min-h-9">
              <External size={15} /> Ver loja
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">
          {section === '' && <AdminDashboard />}
          {section === 'pedidos' && <AdminOrders />}
          {section === 'produtos' && <AdminProducts />}
          {section === 'clientes' && <AdminCustomers />}
          {section === 'cupons' && <AdminCoupons />}
          {section === 'equipe' && <AdminTeam />}
          {section === 'perfil' && <AdminProfile />}
        </main>
      </div>
    </div>
  )
}
