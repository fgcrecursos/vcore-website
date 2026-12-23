/* Vcore website — productos de Somos Setas (marca hermana de hongos adaptógenos).
   ----------------------------------------------------------------------------
   Lee el catálogo público de Somos Setas (ss_store.products de su Supabase) para
   la sección de la home y para los buscadores. Acá no se vende nada de Somos
   Setas: cada producto lleva a su ficha en somossetas.com.ar. Si no responde, la
   sección y los resultados no aparecen y el resto del sitio sigue igual.
   La clave es la publicable de Somos Setas, la misma que ya viaja en su sitio. */
const React = window.React;
const { useState, useEffect } = React;

const SS_WEB = 'https://somossetas.com.ar';
const SS_API = 'https://muuqqbocpumdvhvxsigz.supabase.co/rest/v1/ss_store?id=eq.1&select=products';
const SS_KEY = 'sb_publishable_9OnAKU_5FngXR2kn55spXw_JPhB1jjt';
const SS_CACHE = 'vc-somos-setas';
const SS_FUENTES = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,200..800&family=JetBrains+Mono:wght@400;600&display=swap';

const CATEGORIAS = { combos: 'Combos', hongos: 'Hongos adaptógenos', sinergicos: 'Sinérgicos', aceites: 'Aceites comestibles', raices: 'Raíces / Plantas' };
/* Los suplementos del catálogo de Somos Setas son de Vcore y allá tampoco se
   muestran (CATEGORIAS_VCORE y COMBOS_VCORE en su store.jsx). */
const SON_DE_VCORE = ['suplementos', 'capsulas', 'polvos'];
const COMBOS_DE_VCORE = ['combo-tricore', 'combo-bicore'];

const normalizar = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const fmt = (n) => window.VcoreData.fmt(n);

function normalizarSetas(products) {
  return (products || [])
    .filter(p => p && p.visible !== false && !SON_DE_VCORE.includes(p.category) && !COMBOS_DE_VCORE.includes(p.id))
    .map(p => {
      const pres = (p.presentations || [])
        .filter(x => x && x.visible !== false && String(x.label || '').trim() && Number(x.price) > 0)
        .sort((a, b) => a.price - b.price);
      if (!pres.length) return null;
      const foto = String(p.image || '');
      return {
        id: p.id, nombre: String(p.name || '').trim(), sub: p.subtitulo || p.tagline || '',
        categoria: CATEGORIAS[p.category] || '', combo: p.category === 'combos', destacado: !!p.featured,
        etiqueta: p.etiqueta || '', foto: foto && !/^https?:/.test(foto) ? `${SS_WEB}/${foto.replace(/^\//, '')}` : foto,
        precio: Number(pres[0].price), antes: Number(pres[0].priceWas) > Number(pres[0].price) ? Number(pres[0].priceWas) : 0,
        desde: pres.length > 1, presentaciones: pres.map(x => x.label).join(' '),
        href: `${SS_WEB}/#producto/${encodeURIComponent(p.id)}`,
      };
    }).filter(Boolean);
}

/* Un solo pedido por visita, compartido entre la home y los buscadores.
   Mientras llega se usa lo último guardado en este navegador. */
let pedido = null;
function pedirSetas() {
  if (!pedido) {
    pedido = fetch(SS_API, { headers: { apikey: SS_KEY } })
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(filas => {
        const lista = normalizarSetas(filas[0] && filas[0].products);
        try { localStorage.setItem(SS_CACHE, JSON.stringify(lista)); } catch (e) { /* sin lugar */ }
        return lista;
      })
      .catch(e => {
        console.warn('[Vcore] Sin catálogo de Somos Setas:', e && e.message);
        pedido = null;   // el próximo que lo necesite vuelve a intentar
        return null;
      });
  }
  return pedido;
}

function useSomosSetas(activo = true) {
  const [productos, setProductos] = useState(() => {
    try { return JSON.parse(localStorage.getItem(SS_CACHE) || '[]') || []; } catch (e) { return []; }
  });
  useEffect(() => {
    if (!activo) return undefined;
    let vivo = true;
    pedirSetas().then(lista => { if (vivo && lista) setProductos(lista); });
    return () => { vivo = false; };
  }, [activo]);
  return productos;
}

/* Todas las palabras, en cualquier orden y sin tildes. */
function buscarEnSomosSetas(productos, consulta) {
  const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
  if (!palabras.length) return [];
  /* Primero los que lo tienen en el nombre, después los que solo lo mencionan. */
  const enNombre = p => (palabras.every(w => normalizar(p.nombre).includes(w)) ? 1 : 0);
  return productos.filter(p => {
    const texto = normalizar([p.nombre, p.sub, p.categoria, p.presentaciones, 'somos setas'].join(' '));
    return palabras.every(w => texto.includes(w));
  }).sort((a, b) => enNombre(b) - enNombre(a));
}

const CSS = `
/* Sección con la estética de Somos Setas: crema, naranja y Bricolage Grotesque.
   Los :not(#_) le ganan a la regla general de pesos de título de base.css. */
.vc-setas { --ss-ink: #2E2D2C; --ss-ink-2: #55534F; --ss-naranja: #EF7911; --ss-naranja-osc: #B25206;
  --ss-letra: "Bricolage Grotesque", "Century Gothic", "Segoe UI", sans-serif;
  background: #F6F4E6; color: var(--ss-ink); font-family: var(--ss-letra); padding: 88px 0; }
.vc-setas a { color: inherit; text-decoration: none; }
.vc-setas__head { display: flex; align-items: flex-end; justify-content: space-between; gap: 32px; margin-bottom: 40px; }
.vc-setas__logo { display: block; height: 56px; width: auto; margin-bottom: 24px; }
body main .vc-setas h2:not(#_) { font-family: var(--ss-letra); font-weight: 700; font-size: clamp(28px, 4vw, 48px);
  line-height: .98; letter-spacing: -.005em; text-transform: uppercase; margin: 0; max-width: 640px; text-wrap: balance; }
.vc-setas__head p { margin: 16px 0 0; max-width: 520px; font-size: 15px; line-height: 1.6; color: var(--ss-ink-2); }
.vc-setas .vc-setas__cta { flex: none; font-size: 12px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase;
  color: var(--ss-naranja-osc); border-bottom: 1px solid currentColor; padding: 8px 0 4px; }
.vc-setas__grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 28px; }
.vc-setas__card { display: flex; flex-direction: column; }
.vc-setas a:focus-visible { outline: 3px solid var(--ss-naranja); outline-offset: 4px; }
.vc-setas__foto { position: relative; display: block; aspect-ratio: 4/5; border-radius: 4px; overflow: hidden; background: #EDEAD8; margin-bottom: 16px; }
.vc-setas__foto img { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform .4s ease; }
.vc-setas__card:hover img { transform: scale(1.03); }
.vc-setas__tag { position: absolute; top: 12px; left: 12px; background: #C93C12; color: #fff; font-size: 10.5px; font-weight: 700;
  letter-spacing: .12em; text-transform: uppercase; padding: 6px 10px; border-radius: 999px; }
body main .vc-setas h3:not(#_) { font-family: var(--ss-letra); font-weight: 500; font-size: 20px; line-height: 1.1;
  letter-spacing: .01em; text-transform: uppercase; margin: 0 0 6px; }
.vc-setas__sub { font-size: 13px; line-height: 1.45; color: #6E6C66; }
.vc-setas__precio { font-family: "JetBrains Mono", ui-monospace, monospace; font-weight: 600; font-size: 14px; margin-top: auto; padding-top: 14px; }
.vc-setas__precio small { font-weight: 400; color: #6E6C66; }
.vc-setas__precio s { font-weight: 400; color: #6E6C66; margin-right: 8px; }
.vc-setas .vc-setas__btn { margin-top: 14px; display: block; text-align: center; background: var(--ss-ink); color: #fff; border-radius: 999px;
  padding: 13px 14px; font-size: 11.5px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; transition: background .2s; }
.vc-setas__card:hover .vc-setas__btn { background: var(--ss-naranja-osc); }
@media (max-width: 860px) {
  .vc-setas { padding: 60px 0; }
  .vc-setas__head { flex-direction: column; align-items: flex-start; gap: 20px; margin-bottom: 28px; }
  .vc-setas__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px 12px; }
  body main .vc-setas h3:not(#_) { font-size: 17px; }
  .vc-setas .vc-setas__btn { letter-spacing: .04em; padding: 12px 8px; }
}
@media (prefers-reduced-motion: reduce) { .vc-setas__foto img { transition: none; } .vc-setas__card:hover img { transform: none; } }

/* En la tienda va como panel, con esquinas y sin ocupar todo el ancho */
.vc-setas--panel { border-radius: 20px; padding: 36px; margin-bottom: 56px; }
.vc-setas--panel .vc-setas__head { margin-bottom: 28px; align-items: center; }
.vc-setas--panel .vc-setas__logo { margin: 0 0 16px; height: 44px; }
body main .vc-setas--panel h2:not(#_) { font-size: clamp(22px, 2.6vw, 30px); }
@media (max-width: 860px) { .vc-setas--panel { padding: 24px 16px; border-radius: 14px; } .vc-setas--panel .vc-setas__head { align-items: flex-start; } }

/* Buscador del header */
.vc-sres-ss { margin-top: 8px; border-radius: 10px; overflow: hidden; background: #F6F4E6; color: #2E2D2C;
  font-family: "Bricolage Grotesque", "Segoe UI", sans-serif; }
.vc-sres-ss__head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px;
  font-size: 12.5px; color: #55534F; border-bottom: 1px solid rgba(46,45,44,.14); }
.vc-sres-ss__head img { height: 30px; width: auto; display: block; }
.vc-sres-ss a { display: flex; align-items: center; gap: 14px; padding: 10px 14px; color: inherit; text-decoration: none; }
.vc-sres-ss a:hover, .vc-sres-ss a:focus-visible { background: #EDEAD8; outline: none; }
.vc-sres-ss__img { width: 48px; height: 58px; flex: none; border-radius: 4px; object-fit: cover; background: #DFDBC3; }
.vc-sres-ss__t { min-width: 0; flex: 1; display: grid; gap: 2px; }
.vc-sres-ss__t b { font-weight: 600; font-size: 15px; }
.vc-sres-ss__t span { font-size: 12.5px; color: #6E6C66; }
.vc-sres-ss__p { font-weight: 600; font-size: 14px; white-space: nowrap; }
.vc-sres-ss .vc-sres-ss__mas { justify-content: center; font-size: 13px; font-weight: 600; color: #B25206; padding: 14px; }
.vc-sres-salto { width: 100%; text-align: left; cursor: pointer; border: 0; border-radius: 10px; background: #F6F4E6; color: #8A3F04;
  font-family: "Bricolage Grotesque", "Segoe UI", sans-serif; font-weight: 600; font-size: 13.5px; padding: 11px 14px; margin-bottom: 6px; }
`;

function injectSetas() {
  if (typeof document === 'undefined' || document.getElementById('vc-setas-css')) return;
  const el = document.createElement('style'); el.id = 'vc-setas-css'; el.textContent = CSS;
  document.head.appendChild(el);
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = SS_FUENTES;
  document.head.appendChild(l);
}

const Logo = ({ className }) => <img className={className} src="/assets/somos-setas-logo.png" alt="Somos Setas" />;

const Precio = ({ p }) => (
  <>
    {p.desde && <small>Desde </small>}
    {p.antes > 0 && <s aria-label="Precio sin promoción">{fmt(p.antes)}</s>}
    {fmt(p.precio)}
  </>
);

function Tarjeta({ p }) {
  return (
    <a className="vc-setas__card" href={p.href} target="_blank" rel="noopener"
      aria-label={`${p.nombre}, ver en Somos Setas (abre en otra pestaña)`}>
      <span className="vc-setas__foto">
        {p.foto && <img src={p.foto} alt="" loading="lazy" />}
        {p.etiqueta && <span className="vc-setas__tag">{p.etiqueta}</span>}
      </span>
      <h3>{p.nombre}</h3>
      <span className="vc-setas__sub">{p.sub}</span>
      <span className="vc-setas__precio"><Precio p={p} /></span>
      <span className="vc-setas__btn">Ver en Somos Setas</span>
    </a>
  );
}

/* Home: combos primero y se completa con los destacados, hasta cuatro. */
function SomosSetasDestacados() {
  injectSetas();
  const todos = useSomosSetas();
  const lista = [...todos.filter(p => p.combo), ...todos.filter(p => !p.combo && p.destacado)].slice(0, 4);
  if (!lista.length) return null;
  return (
    <section className="vc-setas" aria-label="Combos y destacados de Somos Setas">
      <div className="vc-wrap">
        <div className="vc-setas__head">
          <div>
            <Logo className="vc-setas__logo" />
            <h2>El bosque en una gota</h2>
            <p>Hongos adaptógenos en gotas, cápsulas y polvo. Somos Setas es nuestra marca de extractos naturales y tiene su propia tienda.</p>
          </div>
          <a className="vc-setas__cta" href={`${SS_WEB}/#catalogo`} target="_blank" rel="noopener">Ver catálogo de Somos Setas</a>
        </div>
        <div className="vc-setas__grid">{lista.map(p => <Tarjeta key={p.id} p={p} />)}</div>
      </div>
    </section>
  );
}

/* Tienda: lo que coincide con la búsqueda, debajo de los productos propios. */
function SomosSetasEnTienda({ resultados }) {
  injectSetas();
  if (!resultados.length) return null;
  return (
    <section className="vc-setas vc-setas--panel" aria-label="Resultados en Somos Setas">
      <div className="vc-setas__head">
        <div>
          <Logo className="vc-setas__logo" />
          <h2>{resultados.length === 1 ? '1 producto' : `${resultados.length} productos`} en Somos Setas</h2>
        </div>
        {resultados.length > 8 && (
          <a className="vc-setas__cta" href={`${SS_WEB}/#catalogo`} target="_blank" rel="noopener">Ver todos</a>
        )}
      </div>
      <div className="vc-setas__grid">{resultados.slice(0, 8).map(p => <Tarjeta key={p.id} p={p} />)}</div>
    </section>
  );
}

/* Buscador del header: filas debajo de las propias. */
const TOPE = 12;
function SomosSetasResultados({ resultados, onClose }) {
  injectSetas();
  if (!resultados.length) return null;
  return (
    <div className="vc-sres-ss" id="resultados-somos-setas">
      <div className="vc-sres-ss__head"><Logo /><span>Se compran en somossetas.com.ar</span></div>
      {resultados.slice(0, TOPE).map(p => (
        <a key={p.id} href={p.href} target="_blank" rel="noopener" onClick={onClose}>
          <img className="vc-sres-ss__img" src={p.foto} alt="" />
          <span className="vc-sres-ss__t"><b>{p.nombre}</b><span>{[p.categoria, p.sub].filter(Boolean).join(' · ')}</span></span>
          <span className="vc-sres-ss__p">{fmt(p.precio)}</span>
        </a>
      ))}
      {resultados.length > TOPE && (
        <a className="vc-sres-ss__mas" href={`${SS_WEB}/#catalogo`} target="_blank" rel="noopener" onClick={onClose}>
          Ver {resultados.length - TOPE} más en Somos Setas
        </a>
      )}
    </div>
  );
}

window.VcoreSomosSetas = {
  useSomosSetas, buscarEnSomosSetas,
  Destacados: SomosSetasDestacados, EnTienda: SomosSetasEnTienda, Resultados: SomosSetasResultados,
};
