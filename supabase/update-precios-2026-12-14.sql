-- =====================================================================
-- Vcore — Lista mayorista 14-12 (14-12-2026)
-- =====================================================================
-- Cruzada contra el catálogo vivo (30 productos). Todo coincidía salvo:
--   Proteína 450 g: mayorista 0 -> 45900 (minorista 54000 sin cambios)
--   Alta oculta: Colágeno Sport x 360 g (26000 / 18200), sin foto.
-- Guard: si la Proteína no tiene ni el mayorista viejo ni el nuevo, o ya
-- existe otro producto "Colágeno Sport", se corta sin cambiar nada.
-- Idempotente. Correr en el SQL Editor del proyecto de Vcore.
-- =====================================================================

begin;

do $$
begin
  if not exists (
    select 1 from products p, jsonb_array_elements(p.variants) v
    where p.id = 'protena' and v->>'label' = '450g'
      and coalesce((v->>'priceMayorista')::numeric, 0) in (0, 45900)
  ) then
    raise exception 'La Proteína cambió desde el 14/12: revisarla antes de correr';
  end if;
  if exists (select 1 from products where id <> 'colageno-sport' and lower(name) like '%col_geno sport%') then
    raise exception 'Ya hay un Colágeno Sport cargado con otro id: revisarlo antes de correr';
  end if;
end $$;

update products
set variants = (
  select jsonb_agg(
           case when v->>'label' = '450g' then v || '{"priceMayorista": 45900}'::jsonb else v end
           order by o)
  from jsonb_array_elements(variants) with ordinality x(v, o)
)
where id = 'protena';

insert into products (id, name, sub, category, badge, blurb, tone, photo, variants, price, visible, featured, sort)
values (
  'colageno-sport', 'Colágeno Sport', 'Hidrolizado en polvo', 'Colágeno', '', '', 'coral', '',
  '[{"label": "360 g", "pesoG": 400, "price": 26000, "priceMayorista": 18200}]'::jsonb,
  26000, false, false, 99
)
on conflict (id) do nothing;

commit;

-- Verificación:
--   select id, name, visible, variants from products where id in ('protena', 'colageno-sport');
