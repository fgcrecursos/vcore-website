-- =====================================================================
-- Vcore — Lo que faltaba en la base (18-12-2026)
-- =====================================================================
-- Junta en un solo archivo tres SQL que nunca se corrieron en el proyecto
-- de Vcore (tojwsfhjvfglutyudspj):
--   1. Banners del inicio      (tabla public.banners, de schema-v2.sql)
--   2. Envíos editables        (config.envio, de envio-config-2026-09.sql)
--   3. Mercado Pago            (orders.pago_metodo, orders.mp, config.cbu,
--                               config.mercado_pago_activo, de mercadopago-2026-09.sql)
-- Solo agrega cosas: no modifica ni borra datos. Se puede correr más de una vez.
--
-- Diferencia con schema-v2: los banners los puede editar solo un usuario
-- ACTIVO del panel (tabla vc_users), no cualquier cuenta logueada. Desde el
-- 28/10 cualquiera puede crearse una cuenta con "Solicitar acceso", así que
-- "estar logueado" ya no alcanza como permiso.
-- =====================================================================

begin;

-- ¿El que consulta es un usuario activo del panel? SECURITY DEFINER por la
-- misma razón que vc_can_manage_users(): leer vc_users desde una política sin
-- reevaluar su RLS.
create or replace function public.vc_es_staff()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.vc_users u
    where u.email = lower(auth.jwt() ->> 'email')
      and u.activo
  );
$$;

revoke all on function public.vc_es_staff() from public;
grant execute on function public.vc_es_staff() to authenticated;

-- 1. Banners -----------------------------------------------------------
create table if not exists public.banners (
  id         text primary key,
  eyebrow    text default '',
  title      text default '',
  subtitle   text default '',
  cta_label  text default '',
  cta_href   text default '',
  photo      text default '',                    -- URL Cloudinary (opcional)
  bg         text default 'var(--gradient-ink-bloom)',
  active     boolean default true,
  sort       integer default 0,
  created_at timestamptz default now()
);

alter table public.banners enable row level security;
drop policy if exists banners_read_public on public.banners;
drop policy if exists banners_admin       on public.banners;
drop policy if exists banners_staff_read  on public.banners;
drop policy if exists banners_insert      on public.banners;
drop policy if exists banners_update      on public.banners;
drop policy if exists banners_delete      on public.banners;

-- El público ve los activos; el panel ve todos (también los pausados).
create policy banners_read_public on public.banners for select using (active = true);
create policy banners_staff_read  on public.banners for select to authenticated
  using (public.vc_es_staff());
-- Escritura una política por comando (una FOR ALL también se evalúa en los SELECT).
create policy banners_insert on public.banners for insert to authenticated
  with check (public.vc_es_staff());
create policy banners_update on public.banners for update to authenticated
  using (public.vc_es_staff()) with check (public.vc_es_staff());
create policy banners_delete on public.banners for delete to authenticated
  using (public.vc_es_staff());

-- 2. Envíos editables ---------------------------------------------------
-- Mientras quede vacía, la tienda sigue usando los valores de fábrica de
-- src/precios.js (los actuales), así que agregarla no cambia ningún precio.
alter table public.config add column if not exists envio jsonb;

-- 3. Mercado Pago -------------------------------------------------------
-- El interruptor nace apagado: la tienda sigue cobrando por transferencia.
alter table public.orders add column if not exists pago_metodo text;
alter table public.orders add column if not exists mp jsonb;
alter table public.config add column if not exists cbu text;
alter table public.config add column if not exists mercado_pago_activo boolean not null default false;

commit;

-- Que la API vea la tabla y las columnas nuevas sin esperar.
notify pgrst, 'reload schema';

-- Verificación (tiene que devolver 7 filas):
--   select table_name, column_name from information_schema.columns
--   where table_schema = 'public' and (
--     (table_name = 'banners' and column_name in ('id', 'active'))
--     or (table_name = 'config' and column_name in ('envio', 'cbu', 'mercado_pago_activo'))
--     or (table_name = 'orders' and column_name in ('pago_metodo', 'mp')));
