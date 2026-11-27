-- ============================================================================
-- VCore: revisión de pedidos y pagos (SOLO LECTURA, no cambia nada)
-- Pegá TODO en Supabase (VCore) → SQL Editor → Run, y pasale el resultado a Claude
-- (botón "Export" → CSV, o copiar la grilla).
--
-- Hasta el 27/11/2026 a la tabla orders le faltaban las columnas de schema-v2
-- (payments, payment_status, origen, notes, customer_dni, customer_postal_code).
-- Este listado muestra qué pedidos llegaron a la base en los últimos 90 días y
-- con qué estado de cobro quedaron.
-- ============================================================================
select o.id,
       to_char(o.created_at at time zone 'America/Argentina/Mendoza', 'YYYY-MM-DD HH24:MI') as fecha,
       o.customer_name                                  as cliente,
       o.total,
       o.status                                         as estado,
       o.payment_status                                 as cobro,
       coalesce(jsonb_array_length(case when jsonb_typeof(o.payments) = 'array' then o.payments end), 0) as pagos_cargados,
       o.origen,
       (o.remito is not null)                           as tiene_remito
  from public.orders o
 where o.created_at > now() - interval '90 days'
 order by o.created_at desc;
