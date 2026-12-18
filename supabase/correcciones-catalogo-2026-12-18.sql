-- =====================================================================
-- Vcore — Correcciones de catálogo (18-12-2026)
-- =====================================================================
-- Cambio de sección (la sección sale de la categoría):
--   Proteína Complex 80   Recuperación -> Rendimiento (Rendimiento y Fuerza)
--   Bicarbonato de Sodio  Rendimiento  -> Bienestar   (Bienestar diario);
--                         con eso también sale del bloque "Rendimiento y
--                         Fuerza" de la home, que arma sus fotos por categoría.
-- Se deja de vender:
--   Magnesio Bisglicinato -> oculto (visible = false). No se borra para que
--                         los pedidos y remitos viejos lo sigan nombrando.
-- Nuevo, visible:
--   Colágeno Sport (Rendimiento) "Hidrolizado | Polvo", 360 g,
--   $26.000 minorista / $18.200 mayorista, sin foto por ahora.
-- Nombres:
--   Creatina -> Creatina Monohidrato   (subtítulo "Polvo")
--   Proteína -> Proteína Complex 80    (subtítulo "Polvo")
--   Colágeno -> Colágeno Hidrolizado
--   Maca     -> Maca Peruana
--   Zeolita  -> Zeolita Micronizada
-- Además incluye lo de la lista 14-12 que seguía sin correr: mayorista de
-- la Proteína 450 g = $45.900. No hace falta correr update-precios-2026-12-14.sql.
--
-- Guard: si falta alguno de los productos o ya hay otro "Colágeno Sport"
-- con otro id, se corta sin cambiar nada. Idempotente.
-- Correr en el SQL Editor del proyecto de Vcore (tojwsfhjvfglutyudspj).
-- =====================================================================

begin;

do $$
declare faltan int;
begin
  select 9 - count(*) into faltan from products
  where id in ('protena', 'bicarbonato-sodio', 'magnesio', 'creatina', 'colageno',
               'maca', 'zeolita', 'tricore', 'bicore');
  if faltan > 0 then
    raise exception 'Faltan % productos esperados: ¿es el proyecto de Vcore?', faltan;
  end if;
  if exists (select 1 from products where id <> 'colageno-sport' and lower(name) like '%col_geno sport%') then
    raise exception 'Ya hay un Colágeno Sport cargado con otro id: revisarlo antes de correr';
  end if;
end $$;

-- 1 y 6. Proteína: sección, nombre y mayorista de la lista 14-12
update products
set category = 'Rendimiento',
    name = 'Proteína Complex 80',
    sub = 'Polvo',
    variants = (
      select jsonb_agg(
               case when v->>'label' = '450g' then v || '{"priceMayorista": 45900}'::jsonb else v end
               order by o)
      from jsonb_array_elements(variants) with ordinality x(v, o)
    )
where id = 'protena';

-- 2. Bicarbonato a Bienestar diario
update products set category = 'Bienestar' where id = 'bicarbonato-sodio';

-- 3. Magnesio Bisglicinato: no se vende más
update products set visible = false, featured = false where id = 'magnesio';

-- 4. Colágeno Sport
insert into products (id, name, sub, category, badge, blurb, tone, photo, variants, price, visible, featured, sort)
values (
  'colageno-sport', 'Colágeno Sport', 'Hidrolizado | Polvo', 'Rendimiento', '', '', 'green', '',
  '[{"label": "360 g", "pesoG": 400, "price": 26000, "priceMayorista": 18200}]'::jsonb,
  26000, true, false, 1
)
on conflict (id) do update set
  name = excluded.name, sub = excluded.sub, category = excluded.category,
  variants = excluded.variants, price = excluded.price, visible = true;

-- 5, 7, 8 y 9. Nombres
update products set name = 'Creatina Monohidrato', sub = 'Polvo' where id = 'creatina';
update products set name = 'Colágeno Hidrolizado' where id = 'colageno';
update products set name = 'Maca Peruana'         where id = 'maca';
update products set name = 'Zeolita Micronizada'  where id = 'zeolita';

commit;

-- Verificación:
--   select id, name, sub, category, visible, variants from products
--   where id in ('protena','bicarbonato-sodio','magnesio','colageno-sport',
--                'creatina','colageno','maca','zeolita') order by id;
