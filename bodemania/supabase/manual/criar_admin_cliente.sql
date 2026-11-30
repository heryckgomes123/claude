-- Bodemania · dar acesso ao painel para o dono da loja (rodar no SQL Editor do Supabase)
--
-- Jeito recomendado (sem SQL): entre no painel /admin com uma conta de administrador → aba "Equipe" →
-- digite o e-mail do cliente → "Dar acesso". Funciona mesmo que ele ainda não tenha conta:
-- quando ele se cadastrar em /entrar com esse e-mail, a conta já nasce com acesso ao painel.
--
-- Este arquivo é o plano B, para quando ninguém consegue entrar no painel.
-- 1) Troque o e-mail abaixo pelo e-mail do cliente.
-- 2) Rode. Se ele já tem conta, vira administrador na hora; se não, fica o convite.

with alvo as (select lower(trim('cliente@exemplo.com.br')) as email)
, promovido as (
  update public.profiles p set role = 'admin'
    from alvo where lower(p.email) = alvo.email
  returning p.email
)
insert into public.admin_invites (email)
select email from alvo where not exists (select 1 from promovido)
on conflict (email) do nothing;

-- Conferir quem tem acesso:
select email, name, role, created_at from public.profiles where role = 'admin'
union all
select email, '(convite: ainda não criou a conta)', 'admin', created_at from public.admin_invites;
