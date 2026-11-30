import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type pg from 'pg'
import { as, createTestDb, hasDb, newUser } from './helpers.ts'

/** Migração 20261130000007_admin_team.sql: equipe do painel e convites de administrador. */
describe.skipIf(!hasDb)('equipe do painel (Postgres real)', () => {
  let db: pg.Client
  let drop: () => Promise<void>
  let dono: string, cliente: string

  beforeAll(async () => {
    const t = await createTestDb()
    db = t.db
    drop = t.drop
    dono = await newUser(db, 'dev@bodemania.com.br', { name: 'Dev' }, 'admin')
    cliente = await newUser(db, 'cliente@exemplo.com', { name: 'Cliente' })
  })
  afterAll(async () => drop?.())

  const role = async (id: string) => (await db.query('select role from profiles where id = $1', [id])).rows[0].role as string
  const setAdmin = (uid: string, email: string, admin: boolean, commit = true) =>
    as(db, 'authenticated', uid, async () => (await db.query('select public.admin_set_admin($1, $2) as r', [email, admin])).rows[0].r as string, commit)

  it('cliente comum não lista a equipe nem se promove', async () => {
    await expect(as(db, 'authenticated', cliente, () => db.query('select * from public.admin_team()'))).rejects.toThrow(/restrito/)
    await expect(setAdmin(cliente, 'cliente@exemplo.com', true, false)).rejects.toThrow(/restrito/)
    expect(await role(cliente)).toBe('customer')
  })

  it('anônimo não executa as funções', async () => {
    await expect(as(db, 'anon', null, () => db.query('select * from public.admin_team()'))).rejects.toThrow(/permission denied/)
  })

  it('admin promove uma conta existente (e-mail sem diferenciar maiúsculas)', async () => {
    expect(await setAdmin(dono, '  Cliente@Exemplo.com ', true)).toBe('promoted')
    expect(await role(cliente)).toBe('admin')
    const team = await as(db, 'authenticated', dono, async () => (await db.query('select email, pending from public.admin_team()')).rows)
    expect(team.map((r) => r.email).sort()).toEqual(['cliente@exemplo.com', 'dev@bodemania.com.br'])
  })

  it('e-mail sem conta vira convite e a conta nasce admin ao se cadastrar', async () => {
    expect(await setAdmin(dono, 'novo.dono@exemplo.com', true)).toBe('invited')
    const team = await as(db, 'authenticated', dono, async () => (await db.query('select email, pending from public.admin_team() where pending')).rows)
    expect(team).toEqual([{ email: 'novo.dono@exemplo.com', pending: true }])
    const id = await newUser(db, 'Novo.Dono@exemplo.com', { name: 'Novo Dono' })
    expect(await role(id)).toBe('admin')
    const left = (await db.query('select count(*)::int n from admin_invites')).rows[0].n
    expect(left).toBe(0)
  })

  it('admin remove o acesso de outro, mas não o próprio', async () => {
    expect(await setAdmin(dono, 'cliente@exemplo.com', false)).toBe('removed')
    expect(await role(cliente)).toBe('customer')
    await expect(setAdmin(dono, 'dev@bodemania.com.br', false, false)).rejects.toThrow(/próprio acesso/)
    expect(await role(dono)).toBe('admin')
  })

  it('recusa e-mail inválido', async () => {
    await expect(setAdmin(dono, 'nao-e-email', true, false)).rejects.toThrow(/e-mail válido/)
  })

  it('tabela de convites não é acessível direto pela API', async () => {
    await expect(as(db, 'authenticated', dono, () => db.query('select * from admin_invites'))).rejects.toThrow(/permission denied/)
  })
})
