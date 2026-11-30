-- Bodemania · equipe do painel (perfis de administrador)
--
-- Antes: para dar acesso ao painel era preciso rodar SQL à mão (update profiles set role = 'admin' …).
-- Agora um administrador libera outra pessoa pelo próprio painel (aba "Equipe"):
--   · se a pessoa já tem conta na loja, ela vira administradora na hora;
--   · se ainda não tem, o e-mail fica como CONVITE e a conta nasce administradora quando ela se cadastrar.
-- Ninguém consegue se promover sozinho: as funções exigem is_admin() e a coluna "role" continua fora do
-- alcance do cliente (grant de update só em name, cpf, phone, newsletter).

create table if not exists public.admin_invites (
  email       text primary key check (email = lower(email)),
  invited_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);
alter table public.admin_invites enable row level security;
-- sem policies e sem grants: só as funções abaixo (security definer) leem e escrevem
revoke all on public.admin_invites from public, anon, authenticated;
grant all on public.admin_invites to service_role;

-- ── Lista a equipe: administradores + convites pendentes ──
create or replace function public.admin_team()
returns table (id uuid, name text, email text, since timestamptz, pending boolean)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then
    raise exception 'Acesso restrito à equipe da loja.' using errcode = '42501';
  end if;
  return query
    select p.id, p.name, p.email, p.created_at, false
      from public.profiles p
     where p.role = 'admin'
    union all
    select null::uuid, ''::text, i.email, i.created_at, true
      from public.admin_invites i
     where not exists (select 1 from public.profiles p where lower(p.email) = i.email and p.role = 'admin')
    order by 5, 4;
end $$;

-- ── Dá ou tira o acesso de administrador por e-mail ──
-- Retorna 'promoted' (conta existente virou admin), 'invited' (convite guardado) ou 'removed'.
create or replace function public.admin_set_admin(p_email text, p_admin boolean)
returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_id    uuid;
begin
  if not public.is_admin() then
    raise exception 'Acesso restrito à equipe da loja.' using errcode = '42501';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Digite um e-mail válido.' using errcode = '22023';
  end if;

  select id into v_id from public.profiles where lower(email) = v_email limit 1;

  if p_admin then
    if v_id is not null then
      update public.profiles set role = 'admin' where id = v_id;
      delete from public.admin_invites where email = v_email;
      return 'promoted';
    end if;
    insert into public.admin_invites (email, invited_by) values (v_email, auth.uid())
      on conflict (email) do nothing;
    return 'invited';
  end if;

  delete from public.admin_invites where email = v_email;
  if v_id is not null then
    if v_id = auth.uid() then
      raise exception 'Você não pode remover o seu próprio acesso.' using errcode = '22023';
    end if;
    update public.profiles set role = 'customer' where id = v_id;
  end if;
  return 'removed';
end $$;

revoke all on function public.admin_team() from public, anon;
revoke all on function public.admin_set_admin(text, boolean) from public, anon;
grant execute on function public.admin_team() to authenticated, service_role;
grant execute on function public.admin_set_admin(text, boolean) to authenticated, service_role;

-- ── Convite vira acesso quando a pessoa cria a conta ──
create or replace function public.apply_admin_invite()
returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.email <> '' and exists (select 1 from public.admin_invites where email = lower(new.email)) then
    new.role := 'admin';
    delete from public.admin_invites where email = lower(new.email);
  end if;
  return new;
end $$;
revoke execute on function public.apply_admin_invite() from public, anon, authenticated;

drop trigger if exists profiles_admin_invite on public.profiles;
create trigger profiles_admin_invite before insert on public.profiles
for each row execute function public.apply_admin_invite();
