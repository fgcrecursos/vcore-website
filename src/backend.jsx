/* Vcore — Backend integration (Supabase data/auth + Cloudinary images).
   Real ES module: imported by main.jsx. Assigns window.VcoreBackend.
   When config is empty, isOn() === false and the app stays in demo mode. */
import { createClient } from '@supabase/supabase-js';
import './precios.js';   // window.VcorePrecios (promoDeItems al leer pedidos)

const CFG = (typeof window !== 'undefined' && window.__VCORE_CONFIG__) || {};

/* Traduce los errores del alta de usuarios a algo accionable. Los mensajes crudos
   de Supabase ("email rate limit exceeded", "42P17") no le dicen nada a quien está
   cargando un usuario, y sin el detalle no se sabe si hay que esperar, revisar
   permisos o correr una migración. Siempre se conserva el texto original al final. */
function explicarErrorAlta(err, contexto) {
  const msg    = String((err && (err.message || err.msg)) || err || '').trim();
  const codigo = String((err && (err.code || err.status)) || '');
  const t      = msg.toLowerCase();

  let ayuda = '';
  if (/rate limit|too many requests/.test(t) || codigo === '429') {
    ayuda = 'Supabase limita los mails de confirmación por hora y ya se alcanzó el tope. ' +
            'Esperá un rato y reintentá, o desactivá "Confirm email" en Authentication → Providers → Email ' +
            '(o configurá un SMTP propio) para que las altas no dependan del envío de mails.';
  } else if (/infinite recursion/.test(t) || codigo === '42P17') {
    ayuda = 'La política RLS de vc_users se consulta a sí misma. Corré supabase/fix-vc-users-rls.sql en el SQL Editor.';
  } else if (/row-level security|violates/.test(t) || codigo === '42501') {
    ayuda = 'Tu usuario no figura como superadmin ACTIVO en vc_users, así que la base rechaza la escritura ' +
            'aunque el panel te deje entrar por el fallback de VC_SUPERADMINS. Corré supabase/fix-vc-users-rls.sql, ' +
            'que además deja tu fila cargada.';
  } else if (/schema cache|does not exist|relation .* does not exist/.test(t) || codigo === '42P01') {
    ayuda = 'Falta la tabla en la base: corré supabase/schema-v3.sql en el SQL Editor.';
  } else if (/password/.test(t)) {
    ayuda = 'Supabase rechazó la contraseña: revisá el largo mínimo configurado en Authentication → Policies.';
  } else if (/invalid|email/.test(t) && /format|valid/.test(t)) {
    ayuda = 'El email no tiene un formato válido para Supabase.';
  }

  const detalle = [msg, codigo && `(código ${codigo})`].filter(Boolean).join(' ');
  return [contexto + '.', ayuda, detalle && 'Detalle: ' + detalle].filter(Boolean).join(' ');
}

let _sb = null;
function sb() {
  if (_sb) return _sb;
  if (!CFG.supabaseUrl || !CFG.supabaseAnonKey) return null;
  _sb = createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true },
  });
  return _sb;
}

const Backend = {
  /* ── status ─────────────────────────────────────────── */
  isOn() { return !!(CFG.supabaseUrl && CFG.supabaseAnonKey); },
  cloudinaryOn() { return !!(CFG.cloudinaryCloudName && CFG.cloudinaryUploadPreset); },

  /* ── auth ───────────────────────────────────────────── */
  async login(email, password) {
    const c = sb(); if (!c) throw new Error('Backend no configurado');
    const { data, error } = await c.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data.user;
  },
  async logout() { const c = sb(); if (c) await c.auth.signOut(); },
  async currentUser() {
    const c = sb(); if (!c) return null;
    const { data } = await c.auth.getUser();
    return data ? data.user : null;
  },
  onAuthChange(cb) {
    const c = sb(); if (!c) return () => {};
    const { data } = c.auth.onAuthStateChange((_e, session) => cb(session ? session.user : null));
    return () => data.subscription.unsubscribe();
  },

  /* ── products ───────────────────────────────────────── */
  async fetchProducts() {
    const c = sb(); if (!c) return null;
    const { data, error } = await c.from('products').select('*').order('sort', { ascending: true });
    if (error) { console.error('[Vcore] fetchProducts', error.message); return null; }
    return data;
  },
  /* Ids de los más vendidos, en orden (supabase/mas-vendidos-2026-12-23.sql).
     null = la función no está o falló: la tienda usa MAS_VENDIDOS_BASE. */
  async fetchMasVendidos() {
    const c = sb(); if (!c) return null;
    const { data, error } = await c.rpc('vc_mas_vendidos', {}, { get: true });
    if (error) { console.warn('[Vcore] Sin ranking de más vendidos:', error.message); return null; }
    return (data || []).map(f => f.producto_id);
  },
  async saveProduct(p) {
    const c = sb(); if (!c) throw new Error('Backend no configurado');
    const row = {
      id: p.id, name: p.name, sub: p.sub || '', category: p.category || 'Bienestar',
      badge: p.badge || '', blurb: p.blurb || '', tone: p.tone || 'green', photo: p.photo || '',
      variants: p.variants || [], price: p.price || 0,
      visible: p.visible !== false, featured: !!p.featured, sort: p.sort ?? 0,
    };
    const { error } = await c.from('products').upsert(row, { onConflict: 'id' });
    if (error) throw error;
  },
  async deleteProduct(id) {
    const c = sb(); if (!c) throw new Error('Backend no configurado');
    const { error } = await c.from('products').delete().eq('id', id);
    if (error) throw error;
  },
  async importProducts(list) {
    const c = sb(); if (!c) throw new Error('Backend no configurado');
    const rows = list.map((p, i) => ({
      id: p.id, name: p.name, sub: p.sub || '', category: p.category || 'Bienestar',
      badge: p.badge || '', blurb: p.blurb || '', tone: p.tone || 'green', photo: p.photo || '',
      variants: p.variants || (p.sizes || []).map(s => ({ label: s, price: p.price || 0 })),
      price: p.price || 0,
      visible: p.visible !== false, featured: !!p.featured, sort: p.sort ?? i,
    }));
    const { error } = await c.from('products').upsert(rows, { onConflict: 'id' });
    if (error) throw error;
  },

  /* ── codes ──────────────────────────────────────────── */
  async fetchCodes() {
    const c = sb(); if (!c) return null;
    const { data, error } = await c.from('codes').select('*');
    if (error) { console.error('[Vcore] fetchCodes', error.message); return null; }
    return data;
  },
  async saveCode(code) {
    const c = sb(); if (!c) throw new Error('Backend no configurado');
    const row = { id: code.id, code: code.code, value: code.value, active: !!code.active, note: code.note || '' };
    const { error } = await c.from('codes').upsert(row, { onConflict: 'id' });
    if (error) throw error;
  },
  async deleteCode(id) {
    const c = sb(); if (!c) throw new Error('Backend no configurado');
    const { error } = await c.from('codes').delete().eq('id', id);
    if (error) throw error;
  },

  /* ── config ─────────────────────────────────────────── */
  async fetchConfig() {
    const c = sb(); if (!c) return null;
    const { data, error } = await c.from('config').select('*').eq('id', 1).single();
    if (error) { console.error('[Vcore] fetchConfig', error.message); return null; }
    return data;
  },
  async saveConfig(cfg) {
    const c = sb(); if (!c) throw new Error('Backend no configurado');
    const row = { id: 1, whatsapp: cfg.whatsapp || '', address: cfg.address || '',
      instagram: cfg.instagram || '', email: cfg.email || '',
      /* datos que imprime el remito */
      banco: cfg.banco || '', alias: cfg.alias || '', cuit: cfg.cuit || '',
      titular: cfg.titular || '', remito_leyenda: cfg.remito_leyenda || '',
      remito_despacho: cfg.remito_despacho || '', retiro: cfg.retiro || '',
      /* transferencias y cobro con Mercado Pago (supabase/mercadopago-2026-09.sql) */
      cbu: cfg.cbu || '', mercado_pago_activo: !!cfg.mercado_pago_activo };
    const { error } = await this._conSucursal(r => c.from('config').upsert(r, { onConflict: 'id' }), row);
    if (error) throw error;
  },
  /* Montos de envío (Descuentos → Envíos). Va aparte de saveConfig para que
     guardar los datos del negocio nunca pise los envíos, ni al revés. */
  async saveEnvio(envio) {
    const c = sb(); if (!c) throw new Error('Backend no configurado');
    const { error } = await c.from('config').update({ envio }).eq('id', 1);
    if (error) {
      if (error.code === 'PGRST204' || error.code === '42703' || /envio/.test(error.message || ''))
        throw new Error('Falta correr supabase/envio-config-2026-09.sql en Supabase (la columna "envio" todavía no existe).');
      throw error;
    }
  },

  /* ── orders ─────────────────────────────────────────── */
  /* Fila de la tabla `orders` a partir de un pedido del dominio.
     Se usa tanto para el alta desde la tienda como para los pedidos manuales
     que nacen de la remitera del panel. */
  _orderRow(o) {
    const row = {
      id: o.id,
      customer_name: o.customerName ?? o.customer_name ?? '',
      customer_phone: o.customerPhone ?? o.customer_phone ?? '',
      customer_email: o.customerEmail ?? o.customer_email ?? '',
      customer_dni: o.customerDni ?? o.customer_dni ?? '',
      customer_address: o.customerAddress ?? o.customer_address ?? '',
      customer_city: o.customerCity ?? o.customer_city ?? '',
      customer_postal_code: o.customerPostalCode ?? o.customer_postal_code ?? '',
      summary: o.summary || '', items: o.items || [], subtotal: o.subtotal || 0,
      tier_name: o.tierName || '', tier_disc: o.tierDiscAmt || 0,
      coupon_code: o.couponCode || '', coupon_disc: o.couponDiscAmt || 0,
      shipping_label: o.shippingLabel || '', shipping_cost: o.shippingCost || 0,
      total: o.total || 0, status: o.status || 'nuevo',
      payments: o.payments || [], payment_status: o.paymentStatus || 'pendiente',
      origen: o.origen || 'web', notes: o.notes || '',
      remito: o.remito ?? null, credit_notes: o.creditNotes || [],
      credit_applied: o.creditApplied || 0, admin_notes: o.adminNotes || '',
      entrega_tipo: o.entregaTipo || 'sucursal', notas_cliente: o.notasCliente || '',
      /* Ficha ampliada del cliente (CRM). Se replica en cada pedido suyo. */
      customer_meta: o.customerMeta || {},
    };
    /* Sucursal Andreani elegida (supabase/sucursal-andreani-2026-09.sql). Solo
       se manda si hay una, así los pedidos sin sucursal no dependen de la columna. */
    if (o.sucursalAndreani) row.sucursal_andreani = o.sucursalAndreani;
    /* Medio de pago elegido y estado del cobro por Mercado Pago
       (supabase/mercadopago-2026-09.sql). Igual criterio: solo si hay dato. */
    if (o.pagoMetodo) row.pago_metodo = o.pagoMetodo;
    if (o.mp) row.mp = o.mp;
    /* Un remito manual puede fecharse en el pasado: respetamos su ts. */
    if (o.ts) row.created_at = new Date(o.ts).toISOString();
    return row;
  },
  /* Columnas que agregan los SQL de septiembre. Si alguna todavía no existe en
     la base, se reintenta sin ella para no perder el pedido (la sucursal igual
     queda escrita en shipping_label). */
  _COLUMNAS_NUEVAS: {
    sucursal_andreani: 'supabase/sucursal-andreani-2026-09.sql',
    pago_metodo: 'supabase/mercadopago-2026-09.sql',
    mp: 'supabase/mercadopago-2026-09.sql',
    cbu: 'supabase/mercadopago-2026-09.sql',
    mercado_pago_activo: 'supabase/mercadopago-2026-09.sql',
  },
  async _conSucursal(escribir, row) {
    let fila = row;
    for (let i = 0; i < 5; i++) {
      const r = await escribir(fila);
      const msg = (r.error && r.error.message) || '';
      const falta = Object.keys(this._COLUMNAS_NUEVAS).find(col => fila[col] !== undefined && new RegExp(`'${col}'|\\b${col}\\b`).test(msg));
      if (!falta) return r;
      console.warn(`[Vcore] falta la columna ${falta}: correr ${this._COLUMNAS_NUEVAS[falta]}`);
      const { [falta]: _omitida, ...resto } = fila;
      fila = resto;
    }
    return escribir(fila);
  },
  /* Pide a la función mp-crear-pago la URL de cobro de un pedido ya guardado.
     → { url } o { error } con el motivo que devuelve el servidor. */
  async crearPagoMP(orderId) {
    const c = sb(); if (!c) return { error: 'Backend no configurado.' };
    const { data, error } = await c.functions.invoke('mp-crear-pago', { body: { orderId } });
    if (!error && data && data.url) return { url: data.url };
    let msg = '';
    try { const j = await error.context.json(); msg = j && j.error; } catch (e) { /* sin cuerpo */ }
    return { error: msg || '' };
  },
  async createOrder(o) {
    const c = sb(); if (!c) return false;
    const { error } = await this._conSucursal(row => c.from('orders').insert(row), this._orderRow(o));
    if (error) { console.error('[Vcore] createOrder', error.message); return false; }
    return true;
  },
  /* Alta o actualización completa del pedido. La remitera escribe la fila entera
     desde el estado local: así no hay race SELECT→UPDATE entre guardados. */
  async upsertOrder(o) {
    const c = sb(); if (!c) throw new Error('Backend no configurado');
    const { error } = await this._conSucursal(row => c.from('orders').upsert(row, { onConflict: 'id' }), this._orderRow(o));
    if (error) throw error;
  },
  _mapOrder(r) {
    /* La promo por cantidad (3x2, 5+2) viaja marcada en los ítems. */
    const promo = window.VcorePrecios.promoDeItems(r.items);
    return {
      id: r.id, date: r.created_at, ts: new Date(r.created_at).getTime(),
      summary: r.summary, items: r.items || [], subtotal: r.subtotal,
      promoDescAmt: promo.descAmt, promoLineas: promo.lineas,
      tierName: r.tier_name, tierDiscAmt: r.tier_disc,
      couponCode: r.coupon_code, couponDiscAmt: r.coupon_disc,
      shippingLabel: r.shipping_label, shippingCost: r.shipping_cost,
      total: r.total, status: r.status,
      customerName: r.customer_name, customerPhone: r.customer_phone,
      customerEmail: r.customer_email, customerDni: r.customer_dni,
      customerAddress: r.customer_address, customerCity: r.customer_city,
      customerPostalCode: r.customer_postal_code,
      payments: r.payments || [], paymentStatus: r.payment_status || 'pendiente',
      origen: r.origen || 'web', notes: r.notes || '',
      remito: r.remito || null, creditNotes: r.credit_notes || [],
      creditApplied: Number(r.credit_applied) || 0, adminNotes: r.admin_notes || '',
      entregaTipo: r.entrega_tipo || 'sucursal', notasCliente: r.notas_cliente || '',
      customerMeta: r.customer_meta || {},
      sucursalAndreani: r.sucursal_andreani || null,
      pagoMetodo: r.pago_metodo || '', mp: r.mp || null,
    };
  },
  async listOrders() {
    const c = sb(); if (!c) return [];
    const { data, error } = await c.from('orders').select('*').order('created_at', { ascending: false });
    if (error) { console.error('[Vcore] listOrders', error.message); return []; }
    return (data || []).map(r => this._mapOrder(r));
  },
  async updateOrderStatus(id, status) {
    const c = sb(); if (!c) throw new Error('Backend no configurado');
    const { error } = await c.from('orders').update({ status }).eq('id', id);
    if (error) throw error;
  },
  /* Actualización parcial (pagos, remito, notas, datos del cliente, etc.) */
  async updateOrder(id, patch) {
    const c = sb(); if (!c) throw new Error('Backend no configurado');
    const MAP = {
      status: 'status', paymentStatus: 'payment_status', payments: 'payments',
      notes: 'notes', summary: 'summary', items: 'items', subtotal: 'subtotal',
      total: 'total', tierName: 'tier_name', tierDiscAmt: 'tier_disc',
      couponCode: 'coupon_code', couponDiscAmt: 'coupon_disc',
      shippingLabel: 'shipping_label', shippingCost: 'shipping_cost',
      customerName: 'customer_name', customerPhone: 'customer_phone',
      customerEmail: 'customer_email', customerDni: 'customer_dni',
      customerAddress: 'customer_address', customerCity: 'customer_city',
      customerPostalCode: 'customer_postal_code',
      remito: 'remito', creditNotes: 'credit_notes', creditApplied: 'credit_applied',
      adminNotes: 'admin_notes', entregaTipo: 'entrega_tipo', notasCliente: 'notas_cliente',
      customerMeta: 'customer_meta',
    };
    const row = {};
    Object.keys(MAP).forEach(k => { if (patch[k] != null) row[MAP[k]] = patch[k]; });
    if (!Object.keys(row).length) return;
    const { error } = await c.from('orders').update(row).eq('id', id);
    if (error) throw error;
  },
  async deleteOrder(id) {
    const c = sb(); if (!c) throw new Error('Backend no configurado');
    const { error } = await c.from('orders').delete().eq('id', id);
    if (error) throw error;
  },

  /* ── banners ────────────────────────────────────────── */
  async fetchBanners() {
    const c = sb(); if (!c) return null;
    const { data, error } = await c.from('banners').select('*').order('sort', { ascending: true });
    if (error) { console.error('[Vcore] fetchBanners', error.message); return null; }
    return data;
  },
  async saveBanner(b) {
    const c = sb(); if (!c) throw new Error('Backend no configurado');
    const row = {
      id: b.id, eyebrow: b.eyebrow || '', title: b.title || '',
      subtitle: b.subtitle || '', cta_label: b.ctaLabel || '', cta_href: b.ctaHref || '',
      photo: b.photo || '', bg: b.bg || 'var(--gradient-ink-bloom)',
      active: b.active !== false, sort: b.sort ?? 0,
    };
    const { error } = await c.from('banners').upsert(row, { onConflict: 'id' });
    if (error) throw error;
  },
  async deleteBanner(id) {
    const c = sb(); if (!c) throw new Error('Backend no configurado');
    const { error } = await c.from('banners').delete().eq('id', id);
    if (error) throw error;
  },
  _mapBanner(r) {
    return {
      id: r.id, eyebrow: r.eyebrow, title: r.title, subtitle: r.subtitle,
      ctaLabel: r.cta_label, ctaHref: r.cta_href, photo: r.photo,
      bg: r.bg, active: r.active, sort: r.sort,
    };
  },

  /* ── usuarios del panel (roles y permisos) ──────────── */
  /* Fila de vc_users del email logueado. Define qué puede hacer en el panel.
     Si la tabla todavía no existe o la consulta falla, el panel cae al fallback
     de VC_SUPERADMINS (ver src/permissions.jsx): un error de base no puede dejar
     a los dueños afuera de su propio panel. */
  async fetchMe(email) {
    const c = sb(); if (!c) return null;
    const mail = (email || '').trim().toLowerCase();
    if (!mail) return null;
    const { data, error } = await c.from('vc_users').select('*').eq('email', mail).maybeSingle();
    if (error) { console.warn('[Vcore] vc_users:', error.message); return undefined; } // undefined = no se pudo leer
    return data || null;
  },
  async fetchUsers() {
    const c = sb(); if (!c) return [];
    const { data, error } = await c.from('vc_users').select('*').order('created_at', { ascending: true });
    if (error) { console.error('[Vcore] fetchUsers', error.message); return []; }
    return data || [];
  },
  /* Alta: crea la cuenta en Supabase Auth y su fila de permisos.
     El signUp usa un cliente APARTE (persistSession:false) porque supabase-js
     reemplaza la sesión activa al registrar a alguien: sin ese aislamiento, el
     admin que crea el usuario quedaría logueado como el nuevo. */
  async createUser({ email, password, nombre, rol, permisos }) {
    const c = sb(); if (!c) return { error: 'Backend no configurado' };
    const mail = (email || '').trim().toLowerCase();
    if (!mail) return { error: 'Falta el email.' };
    if (!password || password.length < 6) return { error: 'La contraseña debe tener al menos 6 caracteres.' };

    let warning = '';
    try {
      const tmp = createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      });
      const { error } = await tmp.auth.signUp({ email: mail, password });
      if (error) {
        /* "already registered" no es un problema: la persona ya tiene cuenta y
           solo le estamos dando permisos en el panel. */
        if (/already|registered|exists/i.test(error.message)) {
          warning = 'Ya existía una cuenta con ese email: se mantuvo su contraseña actual y solo se asignaron los permisos.';
        } else {
          console.error('[Vcore] createUser signUp', error);
          return { error: explicarErrorAlta(error, 'No se pudo crear la cuenta de acceso') };
        }
      }
    } catch (e) {
      console.error('[Vcore] createUser signUp', e);
      return { error: explicarErrorAlta(e, 'No se pudo crear la cuenta de acceso') };
    }

    const { error: rowErr } = await c.from('vc_users').upsert({
      email: mail, nombre: nombre || '', rol: rol || 'lectura',
      permisos: permisos || [], activo: true,
    }, { onConflict: 'email' });
    if (rowErr) {
      console.error('[Vcore] createUser vc_users', rowErr);
      return { error: explicarErrorAlta(rowErr, 'La cuenta de acceso se creó, pero no se pudieron guardar los permisos') };
    }
    return { ok: true, warning };
  },
  async updateUser(email, fields) {
    const c = sb(); if (!c) return { error: 'Backend no configurado' };
    const mail = (email || '').trim().toLowerCase();
    const { error } = await c.from('vc_users').update(fields).eq('email', mail);
    if (error) return { error: 'No se pudo guardar: ' + error.message };
    return { ok: true };
  },
  async deleteUser(email) {
    const c = sb(); if (!c) return { error: 'Backend no configurado' };
    const mail = (email || '').trim().toLowerCase();
    const { error } = await c.from('vc_users').delete().eq('email', mail);
    if (error) return { error: 'No se pudo eliminar: ' + error.message };
    return { ok: true };
  },

  /* ── solicitudes de acceso (registro propio) ────────── */
  /* La persona crea su cuenta desde la pantalla de ingreso. No recibe permisos:
     el trigger vc_on_auth_signup (supabase/solicitudes-acceso-2026-10-28.sql)
     deja la solicitud en vc_user_requests a partir de la metadata, y un
     superadmin la aprueba o rechaza desde Usuarios.
     Devuelve { needsConfirm } cuando Supabase exige confirmar el email (el alta
     no trae sesión hasta que la persona hace clic en el mail). */
  async requestAccess({ email, password, nombre, mensaje }) {
    const c = sb(); if (!c) return { error: 'Backend no configurado' };
    const mail = (email || '').trim().toLowerCase();
    if (!(nombre || '').trim()) return { error: 'Completá tu nombre.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return { error: 'El email no tiene un formato válido.' };
    if (!password || password.length < 6) return { error: 'La contraseña debe tener al menos 6 caracteres.' };

    let data;
    try {
      const res = await c.auth.signUp({
        email: mail, password,
        options: {
          data: { solicita_panel: true, nombre: nombre.trim().slice(0, 120), mensaje: (mensaje || '').trim().slice(0, 500) },
          emailRedirectTo: window.location.origin + window.location.pathname + '#/admin',
        },
      });
      if (res.error) {
        if (/already|registered|exists/i.test(res.error.message)) {
          return { error: 'Ya hay una cuenta con ese email. Ingresá con tu contraseña: si todavía no tenés acceso, desde ahí podés pedirlo.' };
        }
        return { error: explicarErrorAlta(res.error, 'No se pudo crear la cuenta') };
      }
      data = res.data;
    } catch (e) {
      return { error: explicarErrorAlta(e, 'No se pudo crear la cuenta') };
    }
    /* Con "Confirm email" activo, Supabase no revela si el email ya existía:
       devuelve un usuario sin identidades y no manda nada. */
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return { error: 'Ya hay una cuenta con ese email. Ingresá con tu contraseña: si todavía no tenés acceso, desde ahí podés pedirlo.' };
    }
    return { ok: true, needsConfirm: !data.session };
  },
  /* Solicitud propia (o null). undefined = la tabla no se pudo leer. */
  async fetchMyRequest(email) {
    const c = sb(); if (!c) return null;
    const mail = (email || '').trim().toLowerCase();
    const { data, error } = await c.from('vc_user_requests').select('*').eq('email', mail).maybeSingle();
    if (error) { console.warn('[Vcore] vc_user_requests:', error.message); return undefined; }
    return data || null;
  },
  /* Para quien ya tenía cuenta (o se registró antes de que existiera la tabla) y
     entra sin permisos: pide acceso desde la pantalla de "Acceso no habilitado". */
  async submitMyRequest(email, { nombre, mensaje }) {
    const c = sb(); if (!c) return { error: 'Backend no configurado' };
    const mail = (email || '').trim().toLowerCase();
    const { error } = await c.from('vc_user_requests').upsert({
      email: mail, nombre: (nombre || '').trim().slice(0, 120), mensaje: (mensaje || '').trim().slice(0, 500),
    }, { onConflict: 'email', ignoreDuplicates: true });
    if (error) {
      console.error('[Vcore] submitMyRequest', error);
      return { error: explicarErrorAlta(error, 'No se pudo enviar la solicitud') };
    }
    return { ok: true };
  },
  async fetchRequests() {
    const c = sb(); if (!c) return [];
    const { data, error } = await c.from('vc_user_requests').select('*').order('created_at', { ascending: true });
    if (error) { console.warn('[Vcore] fetchRequests', error.message); return []; }
    return data || [];
  },
  /* Aprobar = cargar la fila de permisos y recién después borrar la solicitud:
     si lo segundo falla, la persona ya tiene acceso y la solicitud queda a la vista. */
  async approveRequest(email, { nombre, rol, permisos, notas }) {
    const c = sb(); if (!c) return { error: 'Backend no configurado' };
    const mail = (email || '').trim().toLowerCase();
    const { error: rowErr } = await c.from('vc_users').upsert({
      email: mail, nombre: nombre || '', rol: rol || 'lectura',
      permisos: permisos || [], notas: notas || '', activo: true,
    }, { onConflict: 'email' });
    if (rowErr) return { error: explicarErrorAlta(rowErr, 'No se pudo dar el acceso') };
    const { error } = await c.from('vc_user_requests').delete().eq('email', mail);
    if (error) return { ok: true, warning: 'El acceso quedó dado, pero la solicitud no se pudo quitar de la lista: ' + error.message };
    return { ok: true };
  },
  async deleteRequest(email) {
    const c = sb(); if (!c) return { error: 'Backend no configurado' };
    const mail = (email || '').trim().toLowerCase();
    const { error } = await c.from('vc_user_requests').delete().eq('email', mail);
    if (error) return { error: 'No se pudo rechazar: ' + error.message };
    return { ok: true };
  },

  /* ── Cloudinary image upload (unsigned) ─────────────── */
  async uploadImage(file) {
    if (!this.cloudinaryOn()) throw new Error('Cloudinary no configurado');
    const url = `https://api.cloudinary.com/v1_1/${CFG.cloudinaryCloudName}/image/upload`;
    const form = new FormData();
    form.append('file', file);
    form.append('upload_preset', CFG.cloudinaryUploadPreset);
    const res = await fetch(url, { method: 'POST', body: form });
    if (!res.ok) {
      let msg = 'Error al subir la imagen';
      try { const j = await res.json(); msg = (j.error && j.error.message) || msg; } catch {}
      throw new Error(msg);
    }
    const data = await res.json();
    return data.secure_url;
  },
};

window.VcoreBackend = Backend;
export default Backend;
