-- Vcore · ranking público de más vendidos (23-12-2026)
-- Proyecto: tojwsfhjvfglutyudspj
--
-- El catálogo ordena: destacados → combos y promociones → más vendidos → resto.
-- Los pedidos no se pueden leer desde la tienda (tienen datos de clientes), así
-- que esta función devuelve SOLO los ids de producto en orden: ni cantidades ni
-- datos de pedidos. Cuenta en cuántos pedidos distintos aparece cada producto en
-- los últimos 180 días, sin anulados ni líneas en $ 0.
-- No modifica datos y se puede correr más de una vez.

create or replace function public.vc_mas_vendidos()
returns table (producto_id text)
language sql
stable
security definer
set search_path = ''
as $$
  with lineas as (
    select o.id as pedido,
           -- Los pedidos viejos no guardaban productId: se busca por nombre.
           coalesce(nullif(it->>'productId', ''),
                    (select p.id from public.products p
                     where lower(trim(p.name)) = lower(trim(it->>'name'))
                     order by p.sort, p.id
                     limit 1)) as pid
    from public.orders o,
         jsonb_array_elements(case when jsonb_typeof(o.items) = 'array' then o.items else '[]'::jsonb end) it
    where o.status is distinct from 'anulado'
      and coalesce(it->>'price', '0') not in ('0', '')
      and o.created_at > now() - interval '180 days'
  )
  select pid
  from lineas
  where pid in (select id from public.products)
  group by pid
  order by count(distinct pedido) desc, pid
  limit 60;
$$;

revoke all on function public.vc_mas_vendidos() from public;
grant execute on function public.vc_mas_vendidos() to anon, authenticated;

-- Control: lista los productos con más pedidos (vacío si todavía no hay).
select * from public.vc_mas_vendidos() limit 10;
