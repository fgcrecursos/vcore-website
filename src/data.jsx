/* Vcore website — catalog, discount tiers, shipping, promo codes.
   Fuente de datos: Supabase cuando está configurado (window.VcoreBackend.isOn()),
   con caché en memoria + espejo en localStorage (stale-while-revalidate).
   Sin backend → modo demo (localStorage + catálogo _base). */
function _readLS(key) {
  try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : null; } catch { return null; }
}

import './precios.js';   // window.VcorePrecios (reglas compartidas con el servidor)

window.VcoreData = {

  /* Escalones, envíos y la cuenta del pedido viven en precios.js (window.VcorePrecios),
     el mismo archivo que usa el servidor para cobrar por Mercado Pago. */
  tiers: window.VcorePrecios.TIERS,

  /* Envío. Los montos viven en config.envio (columna jsonb de la tabla `config`)
     y se editan desde el panel: Descuentos → Envíos. ENVIO_DEFAULT es solo el
     valor de fábrica mientras la config no traiga el dato. Los pisos de envío
     gratis se evalúan sobre el subtotal crudo, no sobre el monto post-descuento
     (ver getShippingCost), igual que en Somos Setas. La zona 'otra' no se puede
     borrar: es a la que cae cualquier zona que ya no exista, y su costo es el
     default de "A domicilio" en la remitera manual del admin. */
  ENVIO_DEFAULT: window.VcorePrecios.ENVIO_DEFAULT,

  /* Config de envío efectiva: lo guardado, completado con ENVIO_DEFAULT. */
  envioDe(cfg) { return window.VcorePrecios.envioDe(cfg); },
  get envio() { return this.envioDe(this.config); },

  /* Opciones de envío de la tienda, armadas con los montos de la config.
     `base` de 'home' es el default de la remitera manual (zona 'otra'). */
  get shipping() { return window.VcorePrecios.opcionesEnvio(this.envio); },

  get ZONAS_ENVIO() { return this.envio.zonas; },

  zonaEnvio(zonaId, zonas = this.ZONAS_ENVIO) { return window.VcorePrecios.zonaEnvio(zonaId, zonas); },

  zonasPorCP(cp, zonas = this.ZONAS_ENVIO) { return window.VcorePrecios.zonasPorCP(cp, zonas); },

  /* ── Datos para despachar con Andreani ─────────────────────────────────
     Andreani pide la dirección en partes (calle, número, piso/depto, localidad,
     provincia, CP), un teléfono del destinatario y el peso y las medidas del
     bulto. Las partes de la dirección viajan en customer_meta (calle, numero,
     pisoDepto, provincia) y `customer_address` sigue guardando la línea armada,
     que es lo que leen el remito y la ficha. El peso y las medidas viven en cada
     presentación (variants) del producto. Mismo criterio que Somos Setas. */
  PROVINCIAS_AR: [
    'Buenos Aires', 'Ciudad Autónoma de Buenos Aires', 'Catamarca', 'Chaco', 'Chubut',
    'Córdoba', 'Corrientes', 'Entre Ríos', 'Formosa', 'Jujuy', 'La Pampa', 'La Rioja',
    'Mendoza', 'Misiones', 'Neuquén', 'Río Negro', 'Salta', 'San Juan', 'San Luis',
    'Santa Cruz', 'Santa Fe', 'Santiago del Estero', 'Tierra del Fuego', 'Tucumán',
  ],
  CAMPOS_BULTO: ['pesoG', 'altoCm', 'anchoCm', 'largoCm'],
  armarDomicilio({ calle, numero, pisoDepto }) {
    const linea = [String(calle || '').trim(), String(numero || '').trim()].filter(Boolean).join(' ');
    const piso = String(pisoDepto || '').trim();
    return piso ? `${linea}, ${piso}` : linea;
  },
  /* CP de 4 dígitos (5500) o CPA completo (M5500ABC). */
  cpValido(cp) {
    const v = String(cp || '').trim();
    return /^\d{4}$/.test(v) || /^[a-z]\d{4}[a-z]{3}$/i.test(v);
  },
  /* 10 dígitos sin 0 ni 15; con prefijos (+54 9, 0, 15) llega a 13. */
  telefonoValido(t) {
    const d = String(t || '').replace(/\D/g, '');
    return d.length >= 8 && d.length <= 13;
  },
  /* Sucursal Andreani que eligió la clienta, en el formato del remito. */
  entregaSucursalTexto(order) {
    const s = order && order.entregaTipo === 'sucursal' && order.sucursalAndreani;
    if (!s) return '';
    return `Sucursal Andreani ${s.nombre} (N° ${s.numero}) — ${[s.calle, s.localidad, s.provincia].filter(Boolean).join(', ')}${s.cp ? ` (CP ${s.cp})` : ''}`;
  },
  /* Solo sucursal y domicilio salen por Andreani; el retiro en el local no. */
  seDespachaPorAndreani: (entregaTipo) => entregaTipo === 'sucursal' || entregaTipo === 'domicilio',
  /* Peso (g) y medidas (cm) de una presentación, tal como están en el catálogo. */
  bultoDe(productId, sizeLabel, products = this.allProducts) {
    const prod = (products || []).find(p => p.id === productId);
    const v = prod && (prod.variants || []).find(x => x.label === sizeLabel);
    const n = (x) => (Number(x) > 0 ? Number(x) : null);
    return { pesoG: n(v && v.pesoG), altoCm: n(v && v.altoCm), anchoCm: n(v && v.anchoCm), largoCm: n(v && v.largoCm) };
  },
  /* Qué le falta a un pedido para generar el envío en Andreani. Lista vacía =
     completo. El peso sale del ítem (se copia al comprar) o, en pedidos viejos
     o manuales, del catálogo actual. */
  faltantesEnvio(order, products = this.allProducts) {
    if (!order || !this.seDespachaPorAndreani(order.entregaTipo)) return [];
    const meta = order.customerMeta || {};
    const f = [];
    if (order.entregaTipo === 'domicilio') {
      if (!String(meta.calle || '').trim()) f.push('calle');
      if (!String(meta.numero || '').trim()) f.push('número');
    }
    if (!String(order.customerCity || '').trim()) f.push('localidad');
    if (!String(meta.provincia || '').trim()) f.push('provincia');
    if (!this.cpValido(order.customerPostalCode)) f.push('código postal');
    if (!this.telefonoValido(order.customerPhone)) f.push('teléfono');
    if (order.entregaTipo === 'sucursal' && !order.sucursalAndreani) f.push('sucursal');
    const sinPeso = (order.items || []).filter(i => !(Number(i.pesoG) > 0) && !this.bultoDe(i.productId, i.size, products).pesoG);
    if (sinPeso.length) f.push(`peso de ${sinPeso.length === 1 ? '1 producto' : sinPeso.length + ' productos'}`);
    return f;
  },

  /* caché en memoria, inicializada desde localStorage para mostrar al instante */
  _cache: {
    products: _readLS('vc-products'),
    codes:    _readLS('vc-codes'),
    config:   _readLS('vc-config'),
    banners:  _readLS('vc-banners'),
  },

  get _backendOn() { return !!(window.VcoreBackend && window.VcoreBackend.isOn()); },

  /* Más vendidos, en orden. `masVendidos` llega de la base (pedidos de los
     últimos 180 días). MAS_VENDIDOS_BASE es el ranking de los mismos
     suplementos en los pedidos de Somos Setas al 23-12-2026, donde se venían
     vendiendo: se usa mientras la base no responde y completa el ranking
     mientras Vcore tenga pocos pedidos propios. */
  masVendidos: [],
  MAS_VENDIDOS_BASE: ['creatina', 'triple-mag', 'colageno-plus', 'citrato-magnesio', 'glicinato-magnesio',
    'colageno', 'magnesio-potasio', 'espirulina', 'vitamina-c', 'citrato-potasio', 'citrato-magnesio-polvo', 'maca'],
  CUANTOS_MAS_VENDIDOS: 8,

  /* true cuando ya se intentó leer el catálogo real (ver App.jsx) */
  cargado: false,

  /* Carga inicial desde Supabase → refresca caché + localStorage y avisa a la app */
  async loadFromBackend() {
    if (!this._backendOn) { this.cargado = true; return; }
    window.VcoreBackend.fetchMasVendidos().then(ids => {
      if (ids && ids.length) { this.masVendidos = ids; window.dispatchEvent(new CustomEvent('vc:data-loaded')); }
    }).catch(() => {});
    try {
      const [products, codes, config, bannersRaw] = await Promise.all([
        window.VcoreBackend.fetchProducts(),
        window.VcoreBackend.fetchCodes(),
        window.VcoreBackend.fetchConfig(),
        window.VcoreBackend.fetchBanners(),
      ]);
      if (products) { this._cache.products = products; localStorage.setItem('vc-products', JSON.stringify(products)); }
      if (codes)    { this._cache.codes = codes;       localStorage.setItem('vc-codes', JSON.stringify(codes)); }
      if (config)   { this._cache.config = config;     localStorage.setItem('vc-config', JSON.stringify(config)); }
      if (bannersRaw) {
        const banners = bannersRaw.map(r => window.VcoreBackend._mapBanner(r));
        this._cache.banners = banners;
        localStorage.setItem('vc-banners', JSON.stringify(banners));
      }
    } catch (e) {
      console.error('[Vcore] loadFromBackend', e && e.message);
    }
    this.cargado = true;
    window.dispatchEvent(new CustomEvent('vc:data-loaded'));
  },

  /* Banners activos del hero (ordenados por sort) */
  get banners() {
    let arr = this._backendOn ? this._cache.banners : _readLS('vc-banners');
    if (!arr || !arr.length) return null;    // null → home usa los slides hardcoded
    return arr.filter(b => b.active !== false).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
  },

  /* Fuente cruda de productos: caché (backend) o localStorage/_base (demo) */
  _rawProducts() {
    if (this._backendOn) return this._cache.products || this._base;
    return _readLS('vc-products') || this._base;
  },

  /* Códigos activos como mapa { CODIGO: fracción } */
  get codes() {
    const arr = this._backendOn ? this._cache.codes : _readLS('vc-codes');
    if (!arr) return this._backendOn ? {} : { 'VCORE10': 0.10, 'BIENVENIDO': 0.15 };
    return window.VcorePrecios.mapaCodigos(arr);
  },

  /* Datos de contacto del negocio */
  get config() {
    if (this._backendOn && this._cache.config) return this._cache.config;
    return _readLS('vc-config') || { whatsapp: '5492615509004', address: '', instagram: '', email: '' };
  },

  categories: ['Todo', 'Rendimiento', 'Recuperación', 'Vitaminas', 'Bienestar', 'Colágeno', 'Articulaciones'],

  /* Normaliza un producto: garantiza variants [{label, price, priceMayorista}],
     sizes [labels] y price (precio "desde" = el menor). Compatible con productos
     legacy que traían sizes + un único price.
     `priceMayorista` es opcional y solo lo usa la remitera del panel (lista de
     precios mayorista); la tienda siempre cotiza con `price`. */
  _normalize(p) {
    let variants;
    if (Array.isArray(p.variants) && p.variants.length) {
      variants = p.variants
        .map(v => {
          const out = {
            label: String(v.label || '').trim(),
            price: Number(v.price) || 0,
            priceMayorista: Number(v.priceMayorista) || 0,
          };
          /* Peso y medidas para el envío: solo si están cargados. */
          ['pesoG', 'altoCm', 'anchoCm', 'largoCm'].forEach(k => { if (Number(v[k]) > 0) out[k] = Number(v[k]); });
          /* Promo con fecha de fin: se guarda aunque esté vencida (el panel la edita). */
          if (Number(v.pricePromo) > 0) out.pricePromo = Number(v.pricePromo);
          if (v.promoHasta) out.promoHasta = String(v.promoHasta);
          return out;
        })
        .filter(v => v.label);
    } else {
      const sizes = (p.sizes && p.sizes.length) ? p.sizes : ['Único'];
      variants = sizes.map(label => ({ label: String(label).trim(), price: Number(p.price) || 0, priceMayorista: 0 }));
    }
    if (!variants.length) variants = [{ label: 'Único', price: Number(p.price) || 0, priceMayorista: 0 }];
    /* `price` es el precio "desde" que se cobra hoy (con la promo vigente).
       `promo` solo existe mientras dure: { antes, hasta } de la presentación
       más barata, para tachar el precio normal y marcar la tarjeta. */
    const P = window.VcorePrecios;
    const vigentes = variants.map(v => P.precioDe(v));
    const minPrice = Math.min(...vigentes);
    const masBarata = variants[vigentes.indexOf(minPrice)];
    const promo = P.promoVigente(masBarata) ? { antes: masBarata.price, hasta: masBarata.promoHasta } : null;
    return { ...p, variants, sizes: variants.map(v => v.label), price: minPrice, promo };
  },

  /* "13/11" — el día en que termina una promo */
  promoHastaCorto(ymd) {
    const [, m, d] = String(ymd).split('-');
    return `${Number(d)}/${Number(m)}`;
  },

  /* Catálogo visible (tienda) y completo (admin), normalizados */
  get products() {
    return this._rawProducts().filter(p => p.visible !== false).map(p => this._normalize(p));
  },

  get allProducts() {
    return this._rawProducts().map(p => this._normalize(p));
  },

  _base: [
    {
      id: 'creatina', name: 'Creatina', sub: 'Monohidrato', price: 23000,
      category: 'Rendimiento',
      variants: [{ label: '300 gr', price: 23000, priceMayorista: 16100 }, { label: '500 gr', price: 32000, priceMayorista: 22400 }],
      rating: 4.9, reviews: 312, badge: 'Más vendido',
      photo: '/assets/vcore-pack-creatina-monohidrato.jpg', tone: 'green',
      blurb: 'Energía celular, claridad mental y rendimiento para tu rutina diaria. Sin vueltas.',
      stats: [
        { value: '0.0%', label: 'aditivos' }, { value: '99.5%', label: 'pureza' },
        { value: '60',   label: 'servicios' }, { value: 'Sin',  label: 'sabor'  },
      ],
      benefits: [
        ['Zap',      'Más energía',        'Potencia tus entrenamientos y tu día.'],
        ['Sparkles', 'Claridad mental',    'Apoya el foco y la función cognitiva.'],
        ['Shield',   'Pureza certificada', 'Monohidrato 99.5%, sin agregados.'],
      ],
      visible: true, featured: true,
    },
    {
      id: 'magnesio', name: 'Magnesio', sub: 'Bisglicinato', price: 14800,
      category: 'Recuperación',
      variants: [{ label: '120 caps', price: 14800, priceMayorista: 10360 }],
      rating: 4.9, reviews: 87, badge: null, tone: 'coral',
      blurb: 'Descanso, recuperación y función muscular para cerrar bien el día.',
      visible: true, featured: true,
    },
    {
      id: 'vitamina-c', name: 'Vitamina C', sub: 'Ascorbato puro — Cápsulas', price: 11400,
      category: 'Vitaminas',
      variants: [{ label: '60 caps', price: 11400, priceMayorista: 7980 }, { label: '120 caps', price: 11400, priceMayorista: 7980 }],
      rating: 4.8, reviews: 54, badge: null, tone: 'navy',
      blurb: 'Antioxidante esencial. Apoyo inmunológico y síntesis de colágeno sin excipientes.',
      visible: true, featured: false,
    },
    {
      id: 'vitamina-c-polvo', name: 'Vitamina C', sub: 'Ascorbato puro — Polvo', price: 7300,
      category: 'Vitaminas',
      sizes: ['100 gr', '250 gr'], rating: 4.8, reviews: 31, badge: null, tone: 'navy',
      blurb: 'Vitamina C en polvo de alta pureza. Dosificación flexible, sin excipientes.',
      visible: true, featured: false,
    },
    {
      id: 'triple-mag', name: 'Triple Magnesio', sub: 'Citrato · Glicinato · Malato — Cápsulas', price: 16500,
      category: 'Vitaminas',
      variants: [{ label: '90 caps', price: 16500, priceMayorista: 11550 }, { label: '180 caps', price: 16500, priceMayorista: 11550 }],
      rating: 4.9, reviews: 41, badge: null, tone: 'navy',
      photo: '/assets/vcore-pack-triple-magnesio.jpg',
      blurb: 'Tres formas de magnesio en una cápsula. Máxima absorción y biodisponibilidad.',
      visible: true, featured: false,
    },
    {
      id: 'triple-mag-polvo', name: 'Triple Magnesio', sub: 'Citrato · Glicinato · Malato — Polvo', price: 15000,
      category: 'Vitaminas',
      sizes: ['150 gr', '300 gr'], rating: 4.8, reviews: 19, badge: null, tone: 'navy',
      photo: '/assets/vcore-pack-triple-magnesio.jpg',
      blurb: 'Triple magnesio en polvo. Dosificación precisa, sin cápsulas.',
      visible: true, featured: false,
    },
    {
      id: 'citrato-magnesio', name: 'Citrato de Magnesio', sub: 'Cápsulas', price: 14000,
      category: 'Vitaminas',
      variants: [{ label: '60 caps', price: 14000, priceMayorista: 9800 }, { label: '120 caps', price: 14000, priceMayorista: 9800 }],
      rating: 4.8, reviews: 33, badge: null, tone: 'navy',
      photo: '/assets/vcore-pack-citrato-magnesio.jpg',
      blurb: 'Alta absorción y tolerancia digestiva. Forma clásica y bien estudiada.',
      visible: true, featured: false,
    },
    {
      id: 'citrato-magnesio-polvo', name: 'Citrato de Magnesio', sub: 'Polvo', price: 7000,
      category: 'Vitaminas',
      sizes: ['150 gr', '300 gr'], rating: 4.8, reviews: 22, badge: null, tone: 'navy',
      photo: '/assets/vcore-pack-citrato-magnesio.jpg',
      blurb: 'Citrato de magnesio en polvo. Disolvé en agua o jugo, sin sabor agregado.',
      visible: true, featured: false,
    },
    {
      id: 'glicinato-magnesio', name: 'Glicinato de Magnesio', sub: 'Cápsulas', price: 16800,
      category: 'Vitaminas',
      variants: [{ label: '60 caps', price: 16800, priceMayorista: 11760 }, { label: '120 caps', price: 16800, priceMayorista: 11760 }],
      rating: 4.9, reviews: 28, badge: null, tone: 'navy',
      photo: '/assets/vcore-pack-glicinato-magnesio.jpg',
      blurb: 'La forma más suave y biodisponible. Ideal para relajación y sueño.',
      visible: true, featured: false,
    },
    {
      id: 'glicinato-magnesio-polvo', name: 'Glicinato de Magnesio', sub: 'Polvo', price: 12700,
      category: 'Vitaminas',
      sizes: ['150 gr', '300 gr'], rating: 4.9, reviews: 14, badge: null, tone: 'navy',
      photo: '/assets/vcore-pack-glicinato-magnesio.jpg',
      blurb: 'Glicinato en polvo para mayor flexibilidad de dosis.',
      visible: true, featured: false,
    },
    {
      id: 'malato-magnesio', name: 'Malato de Magnesio', sub: 'Cápsulas', price: 15860,
      category: 'Vitaminas',
      variants: [{ label: '60 caps', price: 15860, priceMayorista: 11102 }, { label: '120 caps', price: 15860, priceMayorista: 11102 }],
      rating: 4.8, reviews: 17, badge: null, tone: 'navy',
      photo: '/assets/vcore-pack-malato-magnesio.jpg',
      blurb: 'Energía mitocondrial y función muscular. Ideal para rendimiento físico.',
      visible: true, featured: false,
    },
    {
      id: 'malato-magnesio-polvo', name: 'Malato de Magnesio', sub: 'Polvo', price: 12000,
      category: 'Vitaminas',
      sizes: ['150 gr', '300 gr'], rating: 4.7, reviews: 11, badge: null, tone: 'navy',
      photo: '/assets/vcore-pack-malato-magnesio.jpg',
      blurb: 'Malato de magnesio en polvo. Fácil de incorporar a bebidas deportivas.',
      visible: true, featured: false,
    },
    {
      id: 'citrato-potasio', name: 'Citrato de Potasio', sub: 'Cápsulas', price: 13500,
      category: 'Vitaminas',
      variants: [{ label: '60 caps', price: 13500, priceMayorista: 9450 }, { label: '120 caps', price: 13500, priceMayorista: 9450 }],
      rating: 4.7, reviews: 24, badge: null, tone: 'navy',
      photo: '/assets/vcore-pack-citrato-potasio.jpg',
      blurb: 'Equilibrio electrolítico, función muscular y cardiovascular. Alta absorción.',
      visible: true, featured: false,
    },
    {
      id: 'citrato-potasio-polvo', name: 'Citrato de Potasio', sub: 'Polvo', price: 6200,
      category: 'Vitaminas',
      sizes: ['150 gr', '300 gr'], rating: 4.7, reviews: 16, badge: null, tone: 'navy',
      photo: '/assets/vcore-pack-citrato-potasio.jpg',
      blurb: 'Potasio en polvo soluble. Ideal para combinar con magnesio en bebidas.',
      visible: true, featured: false,
    },
    {
      id: 'citrato-mg-k-polvo', name: 'Citrato Mg + K', sub: 'Magnesio + Potasio — Polvo', price: 7200,
      category: 'Vitaminas',
      sizes: ['150 gr', '300 gr'], rating: 4.8, reviews: 20, badge: null, tone: 'navy',
      photo: '/assets/vcore-pack-magnesio-potasio.jpg',
      blurb: 'Fórmula combinada de citrato de magnesio y potasio. Electrolitos completos.',
      visible: true, featured: false,
    },
    {
      id: 'magnesio-potasio', name: 'Magnesio + Potasio', sub: 'Cápsulas', price: 13000,
      category: 'Vitaminas',
      variants: [{ label: '60 caps', price: 13000, priceMayorista: 9100 }, { label: '120 caps', price: 13000, priceMayorista: 9100 }],
      rating: 4.8, reviews: 35, badge: null, tone: 'navy',
      photo: '/assets/vcore-pack-magnesio-potasio.jpg',
      blurb: 'Dupla electrolítica para rendimiento, recuperación y calambres.',
      visible: true, featured: false,
    },
    {
      id: 'colageno', name: 'Colágeno', sub: 'Hidrolizado Tipo I & III', price: 12700,
      category: 'Colágeno',
      sizes: ['300 gr', '500 gr'], rating: 4.7, reviews: 66, badge: null, tone: 'coral',
      blurb: 'Soporte para articulaciones, piel y tejido conectivo. Alta biodisponibilidad.',
      visible: true, featured: true,
    },
    {
      id: 'colageno-plus', name: 'Colágeno Plus', sub: 'Con Vitamina C y Ácido Hialurónico', price: 27000,
      category: 'Colágeno',
      sizes: ['300 gr', '500 gr'], rating: 4.8, reviews: 43, badge: 'Premium', tone: 'coral',
      blurb: 'Fórmula potenciada: colágeno hidrolizado + vitamina C + ácido hialurónico.',
      visible: true, featured: false,
    },
    {
      id: 'espirulina', name: 'Espirulina', sub: 'Spirulina platensis', price: 12700,
      category: 'Bienestar',
      variants: [{ label: '60 caps', price: 12700, priceMayorista: 8890 }, { label: '120 caps', price: 12700, priceMayorista: 8890 }],
      rating: 4.8, reviews: 29, badge: null, tone: 'sage',
      blurb: 'Superalimento completo. Proteína, hierro, clorofila y antioxidantes naturales.',
      visible: true, featured: false,
    },
    {
      id: 'curcuma', name: 'Cúrcuma', sub: 'Curcumina + Piperina', price: 10500,
      category: 'Bienestar',
      variants: [{ label: '60 caps', price: 10500, priceMayorista: 7350 }, { label: '120 caps', price: 10500, priceMayorista: 7350 }],
      rating: 4.8, reviews: 73, badge: null, tone: 'sage',
      blurb: 'Antiinflamatorio natural. La piperina potencia la absorción de curcumina hasta 20×.',
      visible: true, featured: false,
    },
    {
      id: 'maca', name: 'Maca', sub: 'Lepidium meyenii', price: 12900,
      category: 'Bienestar',
      variants: [{ label: '60 caps', price: 12900, priceMayorista: 9030 }, { label: '120 caps', price: 12900, priceMayorista: 9030 }],
      rating: 4.7, reviews: 38, badge: null, tone: 'sage',
      blurb: 'Adaptógeno andino. Vitalidad, energía sostenida y equilibrio hormonal natural.',
      visible: true, featured: false,
    },
    {
      id: 'ajo-vitamina-c', name: 'Ajo + Vitamina C', sub: 'Extracto de ajo + ascorbato', price: 9300,
      category: 'Bienestar',
      variants: [{ label: '60 caps', price: 9300, priceMayorista: 6510 }, { label: '120 caps', price: 9300, priceMayorista: 6510 }],
      rating: 4.7, reviews: 47, badge: null, tone: 'sage',
      blurb: 'Defensa inmunológica natural. Ajo deshidratado concentrado + vitamina C.',
      visible: true, featured: false,
    },
    {
      id: 'cardo-mariano', name: 'Cardo Mariano', sub: 'Silimarina 80%', price: 13000,
      category: 'Bienestar',
      variants: [{ label: '60 caps', price: 13000, priceMayorista: 9100 }, { label: '120 caps', price: 13000, priceMayorista: 9100 }],
      rating: 4.7, reviews: 52, badge: null, tone: 'sage',
      blurb: 'Protección y regeneración hepática. Extracto estandarizado en silimarina 80%.',
      visible: true, featured: false,
    },
    {
      id: 'cartilago-tiburon', name: 'Cartílago de Tiburón', sub: 'Condroitina natural', price: 15500,
      category: 'Articulaciones',
      variants: [{ label: '60 caps', price: 15500, priceMayorista: 10850 }, { label: '120 caps', price: 15500, priceMayorista: 10850 }],
      rating: 4.6, reviews: 61, badge: null, tone: 'coral',
      blurb: 'Soporte articular natural. Rico en condroitina para movilidad y flexibilidad.',
      visible: true, featured: false,
    },
    {
      id: 'zeolita', name: 'Zeolita', sub: 'Clinoptilolita activada', price: 13950,
      category: 'Bienestar',
      variants: [{ label: '60 caps', price: 13950, priceMayorista: 9765 }, { label: '120 caps', price: 13950, priceMayorista: 9765 }],
      rating: 4.7, reviews: 34, badge: null, tone: 'sage',
      blurb: 'Desintoxicación celular y equilibrio del pH. Zeolita clínica de alta pureza.',
      visible: true, featured: false,
    },
  ],

  fmt: (n) => '$' + Math.round(n).toLocaleString('es-CL'),

  /* Precio para una presentación específica. */
  priceFor(product, sizeLabel) { return window.VcorePrecios.priceFor(product, sizeLabel); },

  /* ¿Tiene presentaciones con precios distintos? */
  hasPriceRange(product) {
    if (!product.variants || product.variants.length < 2) return false;
    const prices = product.variants.map(v => window.VcorePrecios.precioDe(v));
    return Math.min(...prices) !== Math.max(...prices);
  },

  getTier(subtotal) { return window.VcorePrecios.getTier(subtotal); },

  getNextTier(subtotal) {
    return this.tiers.find(t => t.min > subtotal) || null;
  },

  /* `subtotal` es el subtotal crudo del carrito (antes de descuentos), igual que en
     Somos Setas: ahi los pisos de envio gratis se evaluan contra el subtotal, no
     contra el monto ya descontado. */
  getShippingCost(shippingId, subtotal, zonaId) {
    return window.VcorePrecios.costoEnvio(shippingId, subtotal, zonaId, this.envio);
  },
};
