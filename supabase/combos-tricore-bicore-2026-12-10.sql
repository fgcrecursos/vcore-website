-- ============================================================================
-- Vcore — Combos TriCore y BiCore de fin de año (10-12-2026)
-- ----------------------------------------------------------------------------
-- El 09-12 se cargaron por error en la tienda de Somos Setas; son de Vcore.
--   TriCore  Proteína 450 g + Creatina 150 g + Pre-Entreno 200 g
--            $94.800 → $85.320 (10% OFF) hasta el 31-01-2027
--   BiCore   Proteína 450 g + Creatina 150 g
--            $69.800 → $62.820 (10% OFF) hasta el 31-01-2027
-- Mayorista: el mismo precio del combo (como en Somos Setas, el combo no
-- tiene otra lista). La fecha y los precios se editan desde el panel:
-- Productos -> TriCore / BiCore -> Promoción.
--
-- Correrlo DESPUÉS de publicar el código (fotos en public/assets/combos/).
-- Solo suma los que todavía no están (por id). No toca otros productos.
-- Correr en el proyecto tojwsfhjvfglutyudspj (el de public/config.js).
-- ============================================================================

insert into public.products
  (id, name, sub, category, badge, blurb, tone, photo, variants, price, visible, featured, sort)
values
  ('tricore', 'TriCore', 'Proteína 450 g + Creatina 150 g + Pre-Entreno 200 g', 'Rendimiento', '',
   'La rutina completa en un solo pedido: pre-entreno para antes, proteína y creatina para después. 10% OFF por fin de año.',
   'green', '/assets/combos/combo-tricore.jpg',
   '[{"label": "Proteína 450 g + Creatina 150 g + Pre-Entreno 200 g", "pesoG": 880, "price": 94800, "pricePromo": 85320, "promoHasta": "2027-01-31", "priceMayorista": 85320}]'::jsonb,
   94800, true, false, 33),
  ('bicore', 'BiCore', 'Proteína 450 g + Creatina 150 g', 'Rendimiento', '',
   'La base de cualquier rutina: proteína y creatina en un solo pedido. 10% OFF por fin de año.',
   'green', '/assets/combos/combo-bicore.jpg',
   '[{"label": "Proteína 450 g + Creatina 150 g", "pesoG": 630, "price": 69800, "pricePromo": 62820, "promoHasta": "2027-01-31", "priceMayorista": 62820}]'::jsonb,
   69800, true, false, 34)
on conflict (id) do nothing;

-- Verificación:
--   select id, name, price, variants, photo, visible from public.products
--    where id in ('tricore', 'bicore');
