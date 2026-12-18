/* Vcore — Páginas legales (#/legales/<slug>) y botón de arrepentimiento.
   Los textos viven en src/legales.js (copia exacta del de Somos Setas). */
import './legales.js';

const React = window.React;
const { useState } = React;

const LEGAL_CSS = `
.vc-legal { padding: 0 0 96px; }
.vc-legal__head { padding: 72px 0 40px; border-bottom: 1px solid var(--border-subtle); }
.vc-legal__head h1 { font-family: var(--font-display); font-weight: 800; font-size: clamp(36px, 4.6vw, 62px);
  letter-spacing: -.03em; line-height: 1; margin: 0 0 18px; color: var(--text-primary); }
.vc-legal__bajada { max-width: 44em; font-size: 17px; line-height: 1.6; color: var(--text-secondary); margin: 0; }
.vc-legal__fecha { margin: 14px 0 0; font-size: 13px; color: var(--text-muted); }
.vc-legal__body { display: grid; grid-template-columns: 250px minmax(0, 1fr); gap: 56px; padding-top: 44px; align-items: start; }
.vc-legal__nav { position: sticky; top: 96px; display: flex; flex-direction: column; border-left: 1px solid var(--border-default); }
.vc-legal__nav a { padding: 9px 0 9px 16px; margin-left: -1px; border-left: 2px solid transparent; font-size: 14.5px;
  color: var(--text-secondary); text-decoration: none; line-height: 1.35; }
.vc-legal__nav a:hover { color: var(--text-primary); }
.vc-legal__nav a.is-active { border-left-color: var(--green-400); color: var(--text-primary); font-weight: 700; }
.vc-legal__txt { max-width: 46em; font-size: 16px; line-height: 1.7; color: var(--text-secondary); }
.vc-legal__txt section + section, .vc-legal__box + section { margin-top: 40px; }
.vc-legal__txt h2 { font-family: var(--font-display); font-size: 23px; font-weight: 700; color: var(--text-primary);
  margin: 0 0 12px; letter-spacing: -.01em; }
.vc-legal__txt p { margin: 0 0 12px; }
.vc-legal__txt ul { margin: 0 0 12px; padding-left: 20px; }
.vc-legal__txt li { margin-bottom: 6px; }
.vc-legal__txt strong { color: var(--text-primary); }
.vc-legal__txt a { color: var(--text-link); text-decoration: underline; text-underline-offset: 2px; }
.vc-legal__box { background: var(--surface-card); border: 1px solid var(--border-default); border-radius: 14px; padding: 28px; }
.vc-legal__box > p:first-child { margin-top: 0; }
.vc-legal__grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 16px; }
.vc-legal__field { display: block; margin-bottom: 16px; }
.vc-legal__field span { display: block; font-size: 12px; letter-spacing: .08em; text-transform: uppercase; font-weight: 700;
  color: var(--text-muted); margin-bottom: 7px; }
.vc-legal__field input, .vc-legal__field textarea { width: 100%; box-sizing: border-box; background: var(--surface-sunken);
  border: 1px solid var(--border-default); border-radius: 10px; padding: 12px 14px; font: inherit; font-size: 15px;
  color: var(--text-primary); resize: vertical; }
.vc-legal__field input:focus, .vc-legal__field textarea:focus { outline: none; border-color: var(--green-400); }
.vc-legal__field.is-error input { border-color: #E5735F; }
.vc-legal__field em { display: block; font-style: normal; font-size: 12.5px; color: #E5735F; margin-top: 6px; }
.vc-legal__btn { display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 0 24px;
  border-radius: 999px; border: 0; background: var(--green-500, #37A769); color: #fff; font: inherit; font-weight: 700;
  font-size: 15px; cursor: pointer; }
.vc-legal__btn:hover { filter: brightness(1.08); }
.vc-legal__btn--sec { background: transparent; border: 1px solid var(--border-default); color: var(--text-primary); }
.vc-legal__cod { border-left: 4px solid var(--green-400); }
.vc-legal__cod > span { display: block; font-size: 12px; letter-spacing: .1em; text-transform: uppercase; font-weight: 700; color: var(--text-muted); }
.vc-legal__cod > strong { display: block; font-family: var(--font-mono); font-weight: 600; font-size: clamp(24px, 3vw, 32px);
  margin: 6px 0 14px; letter-spacing: .04em; }
@media (max-width: 860px) {
  .vc-legal__head { padding: 48px 0 28px; }
  .vc-legal__body { grid-template-columns: 1fr; gap: 28px; padding-top: 28px; }
  .vc-legal__nav { position: static; flex-direction: row; flex-wrap: wrap; gap: 8px; border-left: 0; }
  .vc-legal__nav a { border: 1px solid var(--border-default); border-radius: 999px; padding: 6px 12px; margin: 0; font-size: 13px; }
  .vc-legal__nav a.is-active { border-color: var(--green-400); }
  .vc-legal__grid { grid-template-columns: 1fr; }
  .vc-legal__box { padding: 20px; }
}`;

function injectLegal() {
  if (document.getElementById('vc-legal-css')) return;
  const el = document.createElement('style');
  el.id = 'vc-legal-css';
  el.textContent = LEGAL_CSS;
  document.head.appendChild(el);
}

function marcaLegal() {
  const cfg = (window.VcoreData && window.VcoreData.config) || {};
  const wa = cfg.whatsapp || '5492615509004';
  const waDisplay = wa === '5492615509004' ? '+54 9 2615 50-9004' : '+' + wa;
  return {
    marca: 'Vcore',
    sitio: 'www.vcore.com.ar',
    titular: 'Juan Carlos Santi',
    cuit: '20-32122426-2',
    domicilio: 'Marcos Sastre 985, Godoy Cruz, Mendoza, Argentina',
    email: cfg.email || '',
    whatsapp: wa,
    whatsappDisplay: waDisplay,
    ruta: (slug) => `#/legales/${slug}`,
    productos: 'suplementos dietarios: creatina, magnesios, vitaminas, colágeno y otros productos de nutrición funcional',
    perfiles: 'Los precios bajan solos según el monto de tu compra: hay un escalón **mayorista** y otro **distribuidor**, que se ven en el carrito con el monto desde el que aplican. Esos escalones están pensados para compras por volumen o para revender.',
    mediosPago: 'Los medios disponibles se muestran en el carrito al finalizar la compra. Hoy los pedidos se pagan por **transferencia bancaria** (te mostramos los datos al confirmar) o se coordinan por WhatsApp. Si habilitamos otros medios, como Mercado Pago, los vas a ver en ese mismo paso.',
    mercadoPago: false,
    mailsEstado: false,
    perfilElegido: false,
    entregas: [
      '**Retiro en sucursal Andreani**, en todo el país. Elegís la sucursal al finalizar la compra.',
      '**Envío a domicilio con Andreani.** El costo depende de la zona: en el Gran Mendoza hay tarifas por localidad y para el resto del país, una tarifa general.',
      '**Retiro en el local** de Marcos Sastre 985, Godoy Cruz, sin costo. Coordinamos día y horario por WhatsApp.',
    ],
    almacenamiento: [
      '**Tus datos de compra** (vc-customer): nombre, teléfono y dirección que cargaste, para no tener que escribirlos de nuevo. Se guardan solo en tu navegador; podés borrarlos limpiando los datos del sitio.',
      '**Tus pedidos** (vc-orders): una copia de los pedidos que hiciste desde ese navegador.',
      '**Catálogo y configuración** (vc-products, vc-config, vc-codes, vc-banners): una copia de la tienda para que cargue más rápido.',
      '**Sesión del panel**: solo para el equipo de Vcore que entra al panel de administración.',
    ],
    servicios: [
      { nombre: 'Supabase', para: 'base de datos donde se guardan los pedidos y el catálogo.' },
      { nombre: 'Vercel', para: 'aloja el sitio web.' },
      { nombre: 'Cloudinary', para: 'aloja las fotos de los productos.' },
      { nombre: 'Andreani', para: 'recibe tu nombre, DNI, teléfono y domicilio o sucursal para hacer la entrega.' },
      { nombre: 'Meta (Facebook e Instagram)', para: 'mide visitas y compras para nuestros anuncios (ver la Política de cookies).' },
      { nombre: 'WhatsApp', para: 'el canal por el que coordinamos pedidos y respondemos consultas.' },
    ],
  };
}

function TextoLegal({ texto }) {
  return window.LEGALES.piezas(texto).map((p, i) => {
    if (p.b) return <strong key={i}>{p.t}</strong>;
    if (p.href) {
      const externo = /^https?:/.test(p.href);
      return <a key={i} href={p.href} {...(externo ? { target: '_blank', rel: 'noopener' } : {})}>{p.t}</a>;
    }
    return <React.Fragment key={i}>{p.t}</React.Fragment>;
  });
}

function Indice({ actual, m }) {
  const L = window.LEGALES;
  return (
    <nav className="vc-legal__nav" aria-label="Páginas legales">
      {L.ORDEN.map(slug => (
        <a key={slug} href={m.ruta(slug)} className={slug === actual ? 'is-active' : ''}
          aria-current={slug === actual ? 'page' : undefined}>{L.TITULOS[slug]}</a>
      ))}
    </nav>
  );
}

function Cabecera({ titulo, bajada, nota }) {
  return (
    <div className="vc-legal__head">
      <div className="vc-wrap">
        <h1>{titulo}</h1>
        <p className="vc-legal__bajada">{bajada}</p>
        <p className="vc-legal__fecha">{nota}</p>
      </div>
    </div>
  );
}

function LegalPage({ slug }) {
  injectLegal();
  const L = window.LEGALES;
  const m = marcaLegal();
  if (slug === 'arrepentimiento') return <Arrepentimiento m={m} />;
  const docs = L.docs(m);
  const actual = docs[slug] ? slug : 'terminos';
  const doc = docs[actual];
  return (
    <main className="vc-legal">
      <Cabecera titulo={doc.titulo} bajada={doc.bajada} nota={`Última actualización: ${L.ACTUALIZADO}`} />
      <div className="vc-wrap vc-legal__body">
        <Indice actual={actual} m={m} />
        <article className="vc-legal__txt">
          {doc.secciones.map(s => (
            <section key={s.h}>
              <h2>{s.h}</h2>
              {s.p.filter(Boolean).map((p, i) => Array.isArray(p)
                ? <ul key={i}>{p.filter(Boolean).map((li, j) => <li key={j}><TextoLegal texto={li} /></li>)}</ul>
                : <p key={i}><TextoLegal texto={p} /></p>)}
            </section>
          ))}
        </article>
      </div>
    </main>
  );
}

/* Botón de arrepentimiento (Res. SCI 424/2020): sin login, da un código al
   instante y manda la solicitud por WhatsApp. */
function Arrepentimiento({ m }) {
  const L = window.LEGALES;
  const [f, setF] = useState({ nombre: '', dni: '', contacto: '', pedido: '', recibido: '', productos: '' });
  const [faltan, setFaltan] = useState([]);
  const [codigo, setCodigo] = useState('');
  const requeridos = ['nombre', 'dni', 'contacto'];
  const upd = k => e => { setF({ ...f, [k]: e.target.value }); setFaltan(faltan.filter(x => x !== k)); };

  const texto = cod => [
    `Solicitud de arrepentimiento ${cod}`,
    `Nombre: ${f.nombre}`,
    `DNI/CUIT: ${f.dni}`,
    `Contacto: ${f.contacto}`,
    f.pedido.trim() ? `N° de pedido: ${f.pedido}` : null,
    f.recibido.trim() ? `Fecha de recepción: ${f.recibido}` : null,
    f.productos.trim() ? `Productos: ${f.productos}` : null,
    '',
    'Quiero revocar mi compra (art. 34 de la Ley 24.240).',
  ].filter(x => x !== null).join('\n');
  const abrirWA = cod => window.open(`https://wa.me/${m.whatsapp}?text=${encodeURIComponent(texto(cod))}`, '_blank', 'noopener');

  function enviar(e) {
    e.preventDefault();
    const vacios = requeridos.filter(k => !f[k].trim());
    setFaltan(vacios);
    if (vacios.length) return;
    const cod = codigo || L.codigoArrepentimiento();
    setCodigo(cod);
    abrirWA(cod);
  }

  const campo = (k, label, props = {}) => (
    <label className={'vc-legal__field' + (faltan.includes(k) ? ' is-error' : '')}>
      <span>{label}{requeridos.includes(k) ? ' *' : ''}</span>
      <input value={f[k]} onChange={upd(k)} {...props} />
      {faltan.includes(k) && <em>Completá este dato.</em>}
    </label>
  );

  return (
    <main className="vc-legal">
      <Cabecera titulo="Botón de arrepentimiento"
        bajada="Tenés 10 días corridos desde que recibiste tu compra para arrepentirte, sin dar explicaciones y sin costo."
        nota="Ley 24.240, art. 34 · Resolución SCI 424/2020" />
      <div className="vc-wrap vc-legal__body">
        <Indice actual="arrepentimiento" m={m} />
        <article className="vc-legal__txt">
          {codigo ? (
            <div className="vc-legal__box vc-legal__cod" role="status">
              <span>Tu código de solicitud</span>
              <strong>{codigo}</strong>
              <p>Guardalo. Si no se abrió WhatsApp, tocá el botón de abajo o escribinos al {m.whatsappDisplay} con este código. Te confirmamos la recepción dentro de las 24 horas y coordinamos el retiro del producto, sin costo para vos.</p>
              <button type="button" className="vc-legal__btn vc-legal__btn--sec" onClick={() => abrirWA(codigo)}>Abrir WhatsApp de nuevo</button>
            </div>
          ) : (
            <form className="vc-legal__box" onSubmit={enviar} noValidate>
              <p>Completá tus datos y te damos un código de solicitud. Se abre WhatsApp con el pedido listo para enviar.</p>
              <div className="vc-legal__grid">
                {campo('nombre', 'Nombre y apellido', { autoComplete: 'name' })}
                {campo('dni', 'DNI o CUIT', { inputMode: 'numeric' })}
                {campo('contacto', 'Teléfono o correo', { autoComplete: 'tel' })}
                {campo('pedido', 'Número de pedido', { placeholder: 'Si lo tenés a mano' })}
                {campo('recibido', 'Fecha en que lo recibiste', { placeholder: 'dd/mm/aaaa' })}
              </div>
              <label className="vc-legal__field">
                <span>Productos que querés devolver</span>
                <textarea rows="3" value={f.productos} onChange={upd('productos')} placeholder="Si es todo el pedido, dejalo vacío" />
              </label>
              <button type="submit" className="vc-legal__btn">Enviar solicitud</button>
            </form>
          )}
          <section>
            <h2>Cómo sigue</h2>
            <ul>
              <li>Dentro de las 24 horas te confirmamos la recepción por el mismo medio.</li>
              <li>Coordinamos el retiro o envío del producto. Ese costo lo pagamos nosotros.</li>
              <li>El producto tiene que volver como lo recibiste: cerrado y con el precinto intacto.</li>
              <li>Cuando lo recibimos, te devolvemos el total, incluido el envío original, por el mismo medio de pago.</li>
            </ul>
            <p><TextoLegal texto={`Más detalle en [Cambios, devoluciones y garantía](${m.ruta('devoluciones')}).`} /></p>
          </section>
        </article>
      </div>
    </main>
  );
}

Object.assign(window, { VcoreLegalPage: LegalPage });
