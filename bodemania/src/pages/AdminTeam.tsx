import { useEffect, useState } from 'react'
import { api, type TeamMember } from '../api'
import { formatDate } from '../lib/format'
import { maskPhone } from '../lib/masks'
import { isEmail, isFullName, isPhone } from '../lib/validate'
import { messageOf, toast, updateProfile, useUser } from '../state/shop'
import { Lock, Mail, Shield, Trash, User } from '../components/Icons'
import { Field } from '../components/ui'
import { AdminTitle, Panel } from './AdminShared'

/** Equipe do painel: quem pode administrar a loja. */
export function AdminTeam() {
  const me = useUser()
  const [list, setList] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState('')

  const reload = () => api.admin.loadTeam().then(setList).catch((e) => toast(messageOf(e), 'err')).finally(() => setLoading(false))
  useEffect(() => void reload(), [])

  const grant = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isEmail(email)) return toast('Digite um e-mail válido.', 'err')
    setBusy(true)
    try {
      const r = await api.admin.setAdmin(email, true)
      toast(r === 'promoted' ? 'Pronto! Essa conta já pode entrar no painel.' : 'Convite salvo. Quando a pessoa criar a conta com esse e-mail, ela já entra no painel.')
      setEmail('')
      await reload()
    } catch (err) {
      toast(messageOf(err), 'err')
    } finally {
      setBusy(false)
    }
  }

  const revoke = async (m: TeamMember) => {
    try {
      await api.admin.setAdmin(m.email, false)
      toast(m.pending ? 'Convite cancelado' : 'Acesso removido', 'info')
      setConfirm('')
      await reload()
    } catch (err) {
      toast(messageOf(err), 'err')
    }
  }

  return (
    <div className="max-w-3xl">
      <AdminTitle title="Equipe do painel" sub="Quem pode ver pedidos, cadastrar produtos e mudar preços da loja." />

      <Panel title="Dar acesso ao painel">
        <form onSubmit={grant} className="p-4 md:p-5">
          <p className="mb-3 text-sm text-mute">
            Digite o e-mail da pessoa (por exemplo, o dono da loja). <b className="text-ink">Se ela já tem conta</b>, o acesso é liberado na hora. <b className="text-ink">Se ainda não tem</b>, peça para ela se cadastrar em{' '}
            <span className="font-mono text-xs">/entrar</span> com esse mesmo e-mail — a conta já nasce com acesso ao painel.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input type="email" className="field flex-1" placeholder="email@dacliente.com.br" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="E-mail da pessoa" required />
            <button className="btn btn-primary" disabled={busy}>
              <Shield size={17} /> {busy ? 'Salvando…' : 'Dar acesso'}
            </button>
          </div>
        </form>
      </Panel>

      <Panel title={`Com acesso · ${list.filter((m) => !m.pending).length}`} className="mt-4">
        {loading ? (
          <p className="p-8 text-center text-sm text-mute">Carregando…</p>
        ) : (
          <ul className="divide-y divide-line">
            {list.map((m) => {
              const isMe = !!me && m.id === me.id
              return (
                <li key={m.email} className="flex flex-wrap items-center gap-3 px-4 py-3 md:px-5">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold ${m.pending ? 'bg-paper-2 text-mute' : 'bg-navy-900 text-gold-300'}`}>
                    {m.pending ? <Mail size={17} /> : (m.name || m.email).charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {m.pending ? m.email : m.name || m.email} {isMe && <span className="ml-1 rounded bg-gold-100 px-1.5 py-0.5 text-[10px] font-bold text-gold-700">VOCÊ</span>}
                    </span>
                    <span className="block truncate text-xs text-mute">{m.pending ? `Convite de ${formatDate(m.since)} · ainda não criou a conta` : `${m.email} · desde ${formatDate(m.since)}`}</span>
                  </span>
                  {!isMe &&
                    (confirm === m.email ? (
                      <span className="flex items-center gap-2">
                        <button type="button" className="btn btn-sm bg-err text-white" onClick={() => revoke(m)}>
                          {m.pending ? 'Cancelar convite' : 'Remover acesso'}
                        </button>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirm('')}>
                          Voltar
                        </button>
                      </span>
                    ) : (
                      <button type="button" className="btn btn-sm text-err hover:bg-err-50" onClick={() => setConfirm(m.email)} aria-label={`Remover acesso de ${m.email}`}>
                        <Trash size={15} /> {m.pending ? 'Cancelar' : 'Remover'}
                      </button>
                    ))}
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
      <p className="mt-3 text-xs text-mute">Remover o acesso não apaga a conta: a pessoa continua podendo comprar na loja normalmente.</p>
    </div>
  )
}

/** Perfil de quem está usando o painel: dados e senha. */
export function AdminProfile() {
  const user = useUser()!
  const [f, setF] = useState({ name: user.name, phone: user.phone })
  const [pass, setPass] = useState({ a: '', b: '' })
  const [busy, setBusy] = useState('')

  const saveData = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isFullName(f.name)) return toast('Informe nome e sobrenome.', 'err')
    if (f.phone && !isPhone(f.phone)) return toast('Celular com DDD.', 'err')
    setBusy('dados')
    try {
      await updateProfile({ name: f.name.trim(), phone: f.phone, cpf: user.cpf, newsletter: user.newsletter })
      toast('Dados atualizados')
    } catch (err) {
      toast(messageOf(err), 'err')
    } finally {
      setBusy('')
    }
  }

  const savePass = async (e: React.FormEvent) => {
    e.preventDefault()
    if (pass.a.length < 8 || !/\d/.test(pass.a) || !/[a-z]/i.test(pass.a)) return toast('Use pelo menos 8 caracteres, com letras e números.', 'err')
    if (pass.a !== pass.b) return toast('As senhas não conferem.', 'err')
    setBusy('senha')
    try {
      await api.auth.updatePassword(pass.a)
      setPass({ a: '', b: '' })
      toast('Senha alterada')
    } catch (err) {
      toast(messageOf(err), 'err')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="max-w-2xl">
      <AdminTitle title="Meu perfil" sub="Seus dados de acesso ao painel da loja." />
      <div className="mb-4 flex items-center gap-4 rounded-xl border border-line bg-white p-4 md:p-5">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-navy-900 text-xl font-extrabold text-gold-300">{(user.name || user.email).charAt(0).toUpperCase()}</span>
        <div>
          <p className="font-bold">{user.name || 'Sem nome'}</p>
          <p className="text-sm text-mute">{user.email}</p>
          <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-gold-100 px-2 py-0.5 text-[11px] font-bold text-gold-700">
            <Shield size={12} /> Administrador da loja
          </span>
        </div>
      </div>

      <Panel title={<span className="flex items-center gap-2"><User size={16} /> Dados</span>}>
        <form onSubmit={saveData} className="grid gap-4 p-4 sm:grid-cols-2 md:p-5">
          <Field label="Nome completo" value={f.name} onChange={(e) => setF((s) => ({ ...s, name: e.target.value }))} className="sm:col-span-2" />
          <Field label="E-mail de acesso" value={user.email} disabled hint="Para trocar o e-mail, crie a nova conta e dê acesso a ela na aba Equipe." />
          <Field label="Celular" inputMode="tel" value={f.phone} onChange={(e) => setF((s) => ({ ...s, phone: maskPhone(e.target.value) }))} />
          <div className="sm:col-span-2">
            <button className="btn btn-primary" disabled={busy === 'dados'}>
              Salvar dados
            </button>
          </div>
        </form>
      </Panel>

      <Panel title={<span className="flex items-center gap-2"><Lock size={16} /> Trocar senha</span>} className="mt-4">
        <form onSubmit={savePass} className="grid gap-4 p-4 sm:grid-cols-2 md:p-5">
          <Field label="Nova senha" type="password" autoComplete="new-password" value={pass.a} onChange={(e) => setPass((s) => ({ ...s, a: e.target.value }))} hint="Mínimo 8 caracteres, com letras e números." />
          <Field label="Repita a nova senha" type="password" autoComplete="new-password" value={pass.b} onChange={(e) => setPass((s) => ({ ...s, b: e.target.value }))} />
          <div className="sm:col-span-2">
            <button className="btn btn-primary" disabled={busy === 'senha'}>
              Alterar senha
            </button>
          </div>
        </form>
      </Panel>
    </div>
  )
}
