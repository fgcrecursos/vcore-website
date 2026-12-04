/* ============================================================================
   Páginas legales de las tiendas (Somos Setas y Vcore).
   ----------------------------------------------------------------------------
   El MISMO archivo vive en las dos tiendas (Somos Setas: raíz; Vcore: src/).
   Si cambiás un texto en una, copialo a la otra. Lo que cambia entre marcas
   va en el objeto `m` que arma cada tienda (marca, contacto, medios, servicios).

   Marcado mínimo dentro de los textos:
     **negrita**   [texto](https://link)   [texto](#ruta-interna)
   Un párrafo que es un array se dibuja como lista con viñetas.
   ========================================================================== */
(function () {
  const ACTUALIZADO = "4 de diciembre de 2026";
  const VENTANILLA_FEDERAL = "https://www.argentina.gob.ar/produccion/defensadelconsumidor/formulario";
  const DEFENSA_MENDOZA = "https://www.mendoza.gov.ar/consumidores/";
  const AAIP = "https://www.argentina.gob.ar/aaip";

  // Orden en que se listan en el índice y en el pie.
  const ORDEN = ["terminos", "privacidad", "cookies", "envios", "devoluciones", "arrepentimiento"];
  const TITULOS = {
    terminos: "Términos y condiciones",
    privacidad: "Política de privacidad",
    cookies: "Política de cookies",
    envios: "Envíos y entregas",
    devoluciones: "Cambios, devoluciones y garantía",
    arrepentimiento: "Botón de arrepentimiento",
  };

  function docs(m) {
    const r = m.ruta;
    const contacto = [
      m.whatsapp && `WhatsApp: [${m.whatsappDisplay}](https://wa.me/${m.whatsapp})`,
      m.email && `Correo: [${m.email}](mailto:${m.email})`,
      m.domicilio && `Domicilio: ${m.domicilio}`,
    ].filter(Boolean);

    const titular = `**${m.titular}**, CUIT ${m.cuit}, con domicilio en ${m.domicilio}`;

    return {
      // =====================================================================
      terminos: {
        titulo: TITULOS.terminos,
        bajada: `Las reglas para comprar en ${m.sitio}. Las escribimos en simple; si algo no queda claro, preguntanos.`,
        secciones: [
          { h: "1. Quiénes somos", p: [
            `${m.marca} es una marca comercializada por ${titular} (en adelante, “${m.marca}” o “nosotros”).`,
            "Podés escribirnos por estos canales:",
            contacto,
          ]},
          { h: "2. Aceptación", p: [
            `Al navegar ${m.sitio} o hacer un pedido aceptás estos términos, la [Política de privacidad](${r("privacidad")}) y las políticas de [envíos](${r("envios")}) y de [cambios y devoluciones](${r("devoluciones")}). Si no estás de acuerdo, no uses el sitio.`,
            "Estos términos no limitan los derechos que te dan la Ley 24.240 de Defensa del Consumidor, el Código Civil y Comercial y las demás normas vigentes. Si alguna cláusula se contradice con la ley, vale la ley.",
          ]},
          { h: "3. Los productos", p: [
            `Vendemos ${m.productos}. La información de cada ficha (presentación, contenido, modo de uso, ingredientes y advertencias) sale del rótulo del producto. Las fotos son ilustrativas: el envase puede variar entre lotes.`,
            "**Aviso de salud.** Los suplementos dietarios no son medicamentos: no previenen, tratan ni curan enfermedades, y no reemplazan una alimentación variada ni un tratamiento médico. Leé siempre el rótulo. Si estás embarazada o amamantando, sos menor de edad, tomás medicación o tenés una condición de salud, consultá con un profesional antes de consumirlos. Mantenelos fuera del alcance de los niños.",
          ]},
          { h: "4. Precios, perfiles y promociones", p: [
            "Los precios están en pesos argentinos y son precios finales. Pueden cambiar sin aviso, pero el precio que vale es el que figura al confirmar tu pedido.",
            m.perfiles,
            "Las promociones, cupones y descuentos indican su vigencia y condiciones. Salvo que digan lo contrario, no se acumulan entre sí, valen hasta agotar stock y no se canjean por dinero.",
            "Si por un error evidente un producto aparece con un precio que no es real (por ejemplo, un cero de menos), te avisamos antes de cobrar y podés elegir seguir con el precio correcto o cancelar sin costo. Si ya pagaste, te devolvemos todo.",
          ]},
          { h: "5. Cómo se hace un pedido", p: [
            [
              "Elegís los productos y los sumás al carrito.",
              "En el checkout cargás tus datos, la forma de entrega y el medio de pago.",
              "Al confirmar, el pedido queda registrado con un número y te contactamos para coordinar lo que haga falta.",
              "Preparamos el pedido cuando el pago está acreditado (o cuando acordamos otra cosa con vos, por ejemplo en retiros coordinados).",
            ],
            "Si un producto se quedó sin stock después de tu compra, te avisamos y elegís: esperar la reposición, cambiarlo por otro o que te devolvamos lo que pagaste por ese producto.",
            "Para comprar tenés que ser mayor de 18 años o hacerlo con la autorización de un adulto responsable.",
          ]},
          { h: "6. Medios de pago", p: [
            m.mediosPago,
            "Nunca te vamos a pedir datos de tarjeta por WhatsApp, correo ni teléfono. Si alguien lo hace en nombre de " + m.marca + ", no es de nosotros.",
          ]},
          { h: "7. Envíos", p: [
            `Las modalidades, costos y plazos están en [Envíos y entregas](${r("envios")}).`,
          ]},
          { h: "8. Arrepentimiento, cambios y garantía", p: [
            `Tenés 10 días corridos desde que recibís tu compra para arrepentirte, sin dar explicaciones y sin costo (artículo 34 de la Ley 24.240 y artículo 1110 del Código Civil y Comercial). Lo podés pedir desde el [Botón de arrepentimiento](${r("arrepentimiento")}). Todo el detalle, incluidos productos con fallas, está en [Cambios, devoluciones y garantía](${r("devoluciones")}).`,
          ]},
          { h: "9. Uso del sitio", p: [
            "Te pedimos que uses el sitio para lo que está hecho: conocer los productos y comprar. No está permitido intentar acceder a áreas restringidas, interferir con su funcionamiento ni cargar datos de otra persona sin su permiso.",
            "Hacemos lo posible para que el sitio esté siempre disponible y sin errores, pero puede haber interrupciones por mantenimiento o por fallas de terceros (hosting, pasarela de pago, transporte).",
          ]},
          { h: "10. Propiedad intelectual", p: [
            `La marca ${m.marca}, los logos, los textos, las fotos y el diseño del sitio son nuestros o los usamos con permiso. No podés copiarlos ni usarlos con fines comerciales sin autorización escrita.`,
          ]},
          { h: "11. Datos personales", p: [
            `Cómo tratamos tus datos está en la [Política de privacidad](${r("privacidad")}) y en la [Política de cookies](${r("cookies")}).`,
          ]},
          { h: "12. Cambios en estos términos", p: [
            "Podemos actualizar estos términos. La versión vigente es la publicada en esta página, con su fecha de actualización. Un pedido ya confirmado se rige por los términos vigentes al momento de hacerlo.",
          ]},
          { h: "13. Ley aplicable y reclamos", p: [
            "Estos términos se rigen por las leyes de la República Argentina. Si sos consumidor, podés reclamar ante la autoridad de aplicación o los tribunales de tu domicilio (artículo 36 de la Ley 24.240). En los demás casos son competentes los tribunales ordinarios de la Primera Circunscripción Judicial de Mendoza.",
            "Antes de cualquier reclamo formal, escribinos: la mayoría de los problemas se resuelven en una conversación.",
            `**Defensa de las y los Consumidores.** Para reclamos ingresá [aquí](${VENTANILLA_FEDERAL}). En Mendoza también podés acudir a la [Dirección de Defensa del Consumidor](${DEFENSA_MENDOZA}).`,
          ]},
        ],
      },

      // =====================================================================
      privacidad: {
        titulo: TITULOS.privacidad,
        bajada: "Qué datos tuyos usamos, para qué y cómo podés pedirnos que los corrijamos o borremos. Cumplimos la Ley 25.326 de Protección de Datos Personales.",
        secciones: [
          { h: "1. Responsable", p: [
            `El responsable de la base de datos es ${titular}, que comercializa la marca ${m.marca}. Para cualquier tema de privacidad escribinos:`,
            contacto,
          ]},
          { h: "2. Qué datos juntamos", p: [
            "**Los que nos das al comprar:** nombre y apellido, DNI o CUIT, teléfono, correo electrónico, domicilio de entrega o sucursal elegida, código postal, notas del pedido" + (m.perfilElegido ? ", el perfil de cliente que elegís (minorista, mayorista o distribuidor)" : "") + " y los productos que comprás.",
            "**Los del pago:** el medio elegido, el monto y el estado del cobro. " + (m.mercadoPago
              ? "Si pagás con Mercado Pago, los datos de tu tarjeta o cuenta los carga y procesa Mercado Pago en su propio sitio: nosotros nunca los vemos ni los guardamos."
              : "No pedimos ni guardamos datos de tarjetas."),
            "**Los de tus conversaciones:** lo que nos escribís por WhatsApp, correo o redes para consultar o coordinar un pedido.",
            `**Los de navegación:** el contenido de tu carrito y tus preferencias, guardados en tu propio navegador, y los datos que recogen las herramientas de medición que se describen en la [Política de cookies](${r("cookies")}).`,
            "No pedimos datos sensibles (como datos de salud). Si al consultar nos contás algo de tu salud, lo usamos solo para responderte.",
          ]},
          { h: "3. Para qué los usamos", p: [
            [
              "Registrar, cobrar, preparar y entregar tus pedidos.",
              "Contactarte por el pedido: confirmaciones, avisos de estado, coordinación de la entrega" + (m.mailsEstado ? " y correos automáticos cuando tu pedido cambia de estado" : "") + ".",
              "Darte el precio y las condiciones que corresponden a tu " + (m.perfilElegido ? "perfil de cliente" : "volumen de compra") + ".",
              "Atender consultas, cambios, devoluciones y reclamos.",
              "Cumplir obligaciones legales, contables e impositivas.",
              "Medir cómo se usa el sitio y cuánto rinden nuestros anuncios, para mejorarlos.",
            ],
            "No vendemos ni alquilamos tus datos. Si alguna vez queremos mandarte novedades o promociones por correo, te lo vamos a pedir antes y vas a poder darte de baja cuando quieras.",
          ]},
          { h: "4. Con quién los compartimos", p: [
            "Solo con los proveedores que necesitamos para que la tienda funcione, y solo los datos que cada uno necesita:",
            m.servicios.map((s) => `**${s.nombre}:** ${s.para}`),
            "Algunos de estos proveedores guardan la información en servidores fuera de la Argentina (por ejemplo, en Estados Unidos). Trabajamos con empresas que aplican medidas de seguridad reconocidas internacionalmente, en los términos del artículo 12 de la Ley 25.326.",
            "También podemos entregar datos cuando una autoridad competente nos lo exija por ley.",
          ]},
          { h: "5. Cuánto tiempo los guardamos", p: [
            "Mientras seas cliente y, después, durante los plazos que exigen las normas contables, impositivas y comerciales (hasta diez años para los registros de ventas). Pasado ese tiempo, los borramos o los anonimizamos.",
          ]},
          { h: "6. Cómo los cuidamos", p: [
            "La base de pedidos solo es accesible para el equipo autorizado, con usuario y contraseña y permisos por rol. Las conexiones del sitio están cifradas (HTTPS). Ningún sistema es invulnerable: si detectamos un incidente que afecte tus datos, te vamos a avisar.",
          ]},
          { h: "7. Tus derechos", p: [
            "Podés pedirnos en cualquier momento que te digamos qué datos tuyos tenemos (acceso), que los corrijamos o actualicemos (rectificación) o que los borremos (supresión), salvo los que la ley nos obligue a conservar. También podés retirar tu consentimiento para usos que no sean necesarios para tu compra.",
            "Escribinos por cualquiera de los canales del punto 1, con tu nombre y DNI. Respondemos los pedidos de acceso dentro de los 10 días corridos y los de rectificación o supresión dentro de los 5 días hábiles, como marca la ley.",
            "El titular de los datos personales tiene la facultad de ejercer el derecho de acceso a los mismos en forma gratuita a intervalos no inferiores a seis meses, salvo que se acredite un interés legítimo al efecto conforme lo establecido en el artículo 14, inciso 3 de la Ley Nº 25.326.",
            `La [Agencia de Acceso a la Información Pública](${AAIP}), en su carácter de Órgano de Control de la Ley Nº 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales.`,
          ]},
          { h: "8. Menores de edad", p: [
            "El sitio no está dirigido a menores de 18 años y no juntamos sus datos a sabiendas. Si sos madre, padre o tutor y creés que un menor nos dio datos, escribinos y los borramos.",
          ]},
          { h: "9. Cambios en esta política", p: [
            "Si cambiamos algo importante, lo vas a ver en esta página con una nueva fecha de actualización.",
          ]},
        ],
      },

      // =====================================================================
      cookies: {
        titulo: TITULOS.cookies,
        bajada: "Qué guarda el sitio en tu navegador y qué herramientas de terceros usamos para medir.",
        secciones: [
          { h: "1. Qué son", p: [
            "Las cookies y el almacenamiento local son pequeños archivos o registros que un sitio guarda en tu navegador para recordar cosas entre una visita y otra.",
          ]},
          { h: "2. Las que son necesarias", p: [
            "Sin estas, la tienda no funciona. Se guardan solo en tu navegador:",
            m.almacenamiento,
          ]},
          { h: "3. Las de medición y publicidad", p: [
            "Usamos el **píxel de Meta** (Facebook e Instagram). Registra qué páginas y productos mirás, qué agregás al carrito y si completás una compra, para saber qué anuncios funcionan y mostrarlos a quien le puedan interesar. Meta usa sus propias cookies (por ejemplo, _fbp) y trata esa información según su [política de datos](https://www.facebook.com/privacy/policy/).",
            "El píxel no se carga en el panel de administración.",
          ]},
          { h: "4. Las de otros servicios", p: [
            [
              "**Google Fonts** sirve las tipografías del sitio: recibe tu dirección IP para entregarlas, pero no guarda cookies.",
              m.mercadoPago && "**Mercado Pago** usa sus propias cookies cuando pagás en su sitio, para procesar el pago y prevenir fraudes.",
              "**WhatsApp** aplica sus propias políticas cuando abrís una conversación con nosotros.",
            ].filter(Boolean),
          ]},
          { h: "5. Cómo controlarlas", p: [
            "Podés borrar o bloquear las cookies y el almacenamiento local desde la configuración de tu navegador. Si bloqueás las necesarias, el carrito y el checkout pueden dejar de funcionar.",
            "Para limitar los anuncios personalizados, podés ajustar tus [preferencias de anuncios en Meta](https://accountscenter.facebook.com/ad_preferences) o usar el modo de navegación privada.",
          ]},
        ],
      },

      // =====================================================================
      envios: {
        titulo: TITULOS.envios,
        bajada: "Cómo te llega tu pedido, cuánto cuesta y qué hacer si algo sale mal en el camino.",
        secciones: [
          { h: "1. Formas de entrega", p: [
            m.entregas,
          ]},
          { h: "2. Costos y envío gratis", p: [
            "El costo del envío se calcula en el carrito y en el checkout según la modalidad y la zona, y lo ves antes de confirmar. Los montos a partir de los cuales el envío es gratis también se muestran ahí; pueden cambiar, y vale lo que figura al momento de tu compra.",
          ]},
          { h: "3. Plazos", p: [
            "Preparamos y despachamos el pedido una vez acreditado el pago. Te avisamos cuando sale y te pasamos el número de seguimiento.",
            "Los plazos de Andreani dependen del destino y son estimados: no los controlamos nosotros, pero si se demora te ayudamos a reclamar.",
          ]},
          { h: "4. Datos de entrega", p: [
            "Revisá bien la dirección, la sucursal y el teléfono antes de confirmar. Si un envío vuelve por un dato mal cargado o porque nadie lo recibió, coordinamos un nuevo envío; ese segundo envío puede tener costo.",
            "Si elegiste retiro en sucursal Andreani, el paquete queda a tu disposición el tiempo que fija Andreani. Pasado ese plazo vuelve a nosotros.",
          ]},
          { h: "5. Si llega dañado o incompleto", p: [
            "Revisá el paquete al recibirlo. Si está abierto, golpeado o falta algo, escribinos dentro de las 48 horas con fotos del paquete y del contenido, así lo reclamamos a tiempo. Lo resolvemos sin costo para vos: reenvío del producto o devolución de lo que pagaste.",
            "Avisar en ese plazo nos ayuda a reclamarle al transporte; no limita los derechos que te da la ley.",
          ]},
        ],
      },

      // =====================================================================
      devoluciones: {
        titulo: TITULOS.devoluciones,
        bajada: "Qué podés hacer si te arrepentiste, si algo llegó mal o si te mandamos otra cosa.",
        secciones: [
          { h: "1. Derecho de arrepentimiento", p: [
            "Si compraste a distancia (por la web o por WhatsApp), tenés **10 días corridos** desde que recibís el producto para arrepentirte, sin explicar por qué y sin ningún costo (artículo 34 de la Ley 24.240 y artículos 1110 a 1116 del Código Civil y Comercial).",
            [
              `Pedilo desde el [Botón de arrepentimiento](${r("arrepentimiento")}) o por cualquiera de nuestros canales de contacto.`,
              "Dentro de las 24 horas te confirmamos la recepción con un código de identificación.",
              "Coordinamos el retiro o la devolución del producto. El costo de ese envío lo pagamos nosotros.",
              "Cuando lo recibimos, te devolvemos el total que pagaste, incluido el envío original, por el mismo medio de pago.",
            ],
            "Como se trata de productos para consumo, para que podamos recibirlos tienen que volver como los recibiste: cerrados y con el precinto de seguridad intacto (artículo 1113 del Código Civil y Comercial).",
          ]},
          { h: "2. Productos con fallas, vencidos o equivocados", p: [
            "Si un producto llegó dañado, con el precinto roto, vencido, con algún defecto o no es el que pediste, escribinos con fotos del producto y del rótulo (lote y vencimiento). Elegís entre:",
            [
              "Que te lo cambiemos por el mismo producto en buen estado.",
              "Que te lo cambiemos por otro producto, pagando o recibiendo la diferencia.",
              "Que te devolvamos lo que pagaste por ese producto.",
            ],
            "En todos los casos, los envíos necesarios corren por nuestra cuenta. Esto no limita la garantía ni los demás derechos que te da la Ley 24.240.",
          ]},
          { h: "3. Otros cambios", p: [
            "Si querés cambiar un producto cerrado por otro y ya pasó el plazo de arrepentimiento, consultanos por WhatsApp: lo vemos caso por caso.",
          ]},
          { h: "4. Compras para reventa", p: [
            "El derecho de arrepentimiento protege a quien compra como consumidor final. Las compras de mayoristas y distribuidores para revender se rigen por las condiciones comerciales que acordemos; los productos con fallas o errores en el pedido se resuelven igual, con cambio o nota de crédito.",
          ]},
          { h: "5. Cómo devolvemos el dinero", p: [
            m.mercadoPago
              ? "Por el mismo medio con que pagaste. En pagos con Mercado Pago el reintegro lo procesa Mercado Pago, y el tiempo en que se ve reflejado depende de tu banco o tarjeta. En transferencias, te transferimos a la cuenta que nos indiques a tu nombre."
              : "Por el mismo medio con que pagaste. En transferencias, te transferimos a la cuenta que nos indiques a tu nombre.",
          ]},
        ],
      },
    };
  }

  // Código para identificar un pedido de arrepentimiento: ARR-AAMMDD-XXXX.
  function codigoArrepentimiento(fecha) {
    const d = fecha || new Date();
    const p2 = (n) => String(n).padStart(2, "0");
    const al = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, "X");
    return `ARR-${String(d.getFullYear()).slice(2)}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${al}`;
  }

  // Corta un texto con **negrita** y [links](url) en piezas para dibujar.
  function piezas(texto) {
    const out = [];
    const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)]+)\)/g;
    let ultimo = 0, mm;
    while ((mm = re.exec(texto))) {
      if (mm.index > ultimo) out.push({ t: texto.slice(ultimo, mm.index) });
      if (mm[1] != null) out.push({ t: mm[1], b: true });
      else out.push({ t: mm[2], href: mm[3] });
      ultimo = re.lastIndex;
    }
    if (ultimo < texto.length) out.push({ t: texto.slice(ultimo) });
    return out;
  }

  const api = {
    ACTUALIZADO, ORDEN, TITULOS, VENTANILLA_FEDERAL, DEFENSA_MENDOZA,
    docs, codigoArrepentimiento, piezas,
  };
  if (typeof window !== "undefined") window.LEGALES = api;
})();
