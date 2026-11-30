/* ============================================================
   PULSO · núcleo del cliente
   ------------------------------------------------------------
   Todo lo que ocurre en el sitio pasa por aquí:
     · almacenamiento local (favoritos, suscripciones, progreso)
     · un adaptador de datos con dos modos:
         modo "estatico"  -> lee los JSON de /datos (Neocities gratis)
         modo "supabase"  -> lee/escribe en Postgres vía la API REST
     · pintado de componentes (tarjetas, filas, cabecera…)
   Sin frameworks. Sin dependencias. Sin CDN.
   ============================================================ */
(function (raiz) {
  "use strict";

  var P = {};
  raiz.PULSO = P;

  /* prefijo de rutas: las páginas dentro de /docs lo fijan a "../" */
  P.pref = raiz.PULSO_PREFIJO || "";

  /* ---------- atajos ---------- */
  var d = document;
  P.qs = function (sel, ctx) { return (ctx || d).querySelector(sel); };
  P.qsa = function (sel, ctx) { return Array.prototype.slice.call((ctx || d).querySelectorAll(sel)); };
  P.ce = function (tag, attrs, hijos) {
    var el = d.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === "clase") el.className = attrs[k];
      else if (k === "html") el.innerHTML = attrs[k];
      else if (k === "texto") el.textContent = attrs[k];
      else if (k === "datos") Object.keys(attrs[k]).forEach(function (kk) { el.dataset[kk] = attrs[k][kk]; });
      else el.setAttribute(k, attrs[k]);
    }
    (hijos || []).forEach(function (h) { if (h) el.appendChild(typeof h === "string" ? d.createTextNode(h) : h); });
    return el;
  };
  P.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  P.slug = function (s) {
    return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  };
  P.suave = function (s) {
    return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  };

  /* ---------- parámetros de la URL ---------- */
  P.params = function () {
    var cadena = raiz.__PULSO_PARAMS__ != null ? raiz.__PULSO_PARAMS__ : raiz.location.search;
    return new URLSearchParams(cadena || "");
  };

  /* ---------- números y fechas ---------- */
  P.fmt = function (n) {
    n = Number(n) || 0;
    if (n >= 1000000) return (n / 1000000).toFixed(n >= 10000000 ? 0 : 1).replace(".", ",") + " M";
    if (n >= 1000) return (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(".", ",") + " mil";
    return String(n);
  };
  P.fechaISO = function (ms) { return new Date(ms).toISOString(); };
  P.hace = function (ms) {
    var s = Math.round((Date.now() - ms) / 1000);
    if (s < 45) return "ahora mismo";
    if (s < 90) return "hace 1 min";
    var m = Math.round(s / 60);
    if (m < 60) return "hace " + m + " min";
    var h = Math.round(m / 60);
    if (h < 24) return "hace " + h + (h === 1 ? " hora" : " horas");
    var dd = Math.round(h / 24);
    if (dd < 30) return "hace " + dd + (dd === 1 ? " día" : " días");
    var mm = Math.round(dd / 30);
    if (mm < 12) return "hace " + mm + (mm === 1 ? " mes" : " meses");
    var aa = Math.round(mm / 12);
    return "hace " + aa + (aa === 1 ? " año" : " años");
  };
  P.duracion = function (seg) {
    seg = Math.max(0, Math.round(Number(seg) || 0));
    var h = Math.floor(seg / 3600), m = Math.floor((seg % 3600) / 60), s = seg % 60;
    return (h ? h + ":" + String(m).padStart(2, "0") : String(m)) + ":" + String(s).padStart(2, "0");
  };
  P.fechaLarga = function (ms) {
    return new Date(ms).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
  };

  /* ---------- iconos (SVG en línea, 0 peticiones) ---------- */
  var CAMINOS = {
    inicio: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/>',
    brujula: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.4 5.1-5.1 2.4 2.4-5.1z"/>',
    suscripciones: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h10"/>',
    historial: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 8v4.5l3 1.8"/>',
    reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3.2 2"/>',
    lista: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3.5 6h.01"/><path d="M3.5 12h.01"/><path d="M3.5 18h.01"/>',
    corazon: '<path d="M12 20s-7.5-4.6-7.5-9.6A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.5 3.1C19.5 15.4 12 20 12 20z"/>',
    buscar: '<circle cx="11" cy="11" r="7"/><path d="m16.2 16.2 4.3 4.3"/>',
    estudio: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 9 5 3-5 3z"/>',
    mas: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    ajustes: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M4.6 7.4l2 1.2M17.4 15.4l2 1.2M4.6 16.6l2-1.2M17.4 8.6l2-1.2"/>',
    cuenta: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4"/>',
    menu: '<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>',
    pausa: '<path d="M8 5.5v13"/><path d="M15.5 5.5v13"/>',
    compartir: '<path d="M4 12v7.5h16V12"/><path d="M12 3.5v12"/><path d="m8 7.5 4-4 4 4"/>',
    descargar: '<path d="M12 4v11"/><path d="m7.5 11 4.5 4.5 4.5-4.5"/><path d="M4.5 20h15"/>',
    campana: '<path d="M18 15.5V11a6 6 0 0 0-12 0v4.5L4.5 18h15z"/><path d="M10 21h4"/>',
    x: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
    check: '<path d="m4.5 12.5 5 5 10-11"/>',
    filtro: '<path d="M4 6h16"/><path d="M7 12h10"/><path d="M10 18h4"/>',
    video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10.5 9.5 4 2.5-4 2.5z"/>',
    usuarios: '<circle cx="9" cy="9" r="3.4"/><path d="M2.8 19.5c.9-3.1 3.3-4.7 6.2-4.7s5.3 1.6 6.2 4.7"/><path d="M16 6.2a3.2 3.2 0 0 1 0 6.1"/><path d="M17.5 15.2c2.1.5 3.5 1.9 4 4.3"/>',
    grafico: '<path d="M4 20V9"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
    comentario: '<path d="M20 12a7.5 7.5 0 0 1-11 6.6L4 20l1.4-4.4A7.5 7.5 0 1 1 20 12z"/>',
    carpeta: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.6l2 2.5h7.4A2.5 2.5 0 0 1 21 10v7a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17z"/>',
    globo: '<circle cx="12" cy="12" r="9"/><path d="M3.5 9.5h17M3.5 14.5h17"/><path d="M12 3c-2.6 3-2.6 15 0 18 2.6-3 2.6-15 0-18z"/>',
    enlace: '<path d="M10 13.5a4 4 0 0 0 5.7 0l2.6-2.6a4 4 0 0 0-5.7-5.7L11.3 6.5"/><path d="M14 10.5a4 4 0 0 0-5.7 0l-2.6 2.6a4 4 0 0 0 5.7 5.7l1.3-1.3"/>',
    flecha: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    rayo: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
    escudo: '<path d="M12 3l7 3v6c0 4.2-3 7.4-7 9-4-1.6-7-4.8-7-9V6z"/><path d="m9 12 2 2 4-4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
    basura: '<path d="M4.5 7.5h15"/><path d="M9.5 7.5V5h5v2.5"/><path d="M6.5 7.5 8 20h8l1.5-12.5"/>',
    lapiz: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/>',
    ojo: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    subir: '<path d="M12 20V5"/><path d="m6.5 10.5 5.5-5.5 5.5 5.5"/>',
    nota: '<path d="M6 3.5h9l4 4V20H6z"/><path d="M14.5 3.5V8H19"/><path d="M9 12.5h6M9 16h4"/>'
  };
  P.ico = function (nombre, clase) {
    var c = CAMINOS[nombre] || "";
    return '<svg class="icono ' + (clase || "") + '" viewBox="0 0 24 24" aria-hidden="true">' + c + "</svg>";
  };

  /* ---------- almacenamiento ---------- */
  var NS = "pulso:";
  var memoria = {};
  function leer(clave, porDefecto) {
    try {
      var raw = raiz.localStorage.getItem(NS + clave);
      if (raw == null) return porDefecto;
      return JSON.parse(raw);
    } catch (e) { return clave in memoria ? memoria[clave] : porDefecto; }
  }
  function escribir(clave, valor) {
    memoria[clave] = valor;
    try { raiz.localStorage.setItem(NS + clave, JSON.stringify(valor)); return true; }
    catch (e) { P.aviso("Tu navegador no deja guardar más datos. Puedes seguir viendo, pero no se recordará nada."); return false; }
  }
  P.leer = leer; P.escribir = escribir;

  var AJUSTES_BASE = {
    feedSoloSuscripciones: false,
    ordenFeed: "recientes",
    tema: "oscuro",
    tamanoTexto: "normal",
    reducirMovimiento: false,
    mostrarDuracion: true,
    autoplay: false,
    buffetInfinito: false,
    recordatorioCada: 0,
    comentariosAbiertos: true,
    canalPublico: true,
    avisarSuscripciones: true,
    categoriasOcultas: [],
    categoriasFavoritas: ["ciencia-tecnologia", "arte-hacer", "musica", "juegos"],
    ocultos: []
  };
  P.ajustes = function () {
    var guardado = leer("ajustes", null) || {};
    var out = {};
    for (var k in AJUSTES_BASE) out[k] = (k in guardado) ? guardado[k] : AJUSTES_BASE[k];
    return out;
  };
  P.guardarAjustes = function (cambios) {
    var a = P.ajustes();
    for (var k in cambios) a[k] = cambios[k];
    escribir("ajustes", a);
    P.aplicarAjustes();
    return a;
  };

  var USUARIO_BASE = {
    nombre: "Vane",
    handle: "vane",
    correo: "vane@ejemplo.org",
    bio: "Aquí para ver cosas hechas con cuidado. Nada de anuncios, nada de gritos.",
    color: "lima",
    avatar: "medios/avatares/vane.svg",
    creada: "2026-02-14"
  };
  P.usuario = function () {
    var u = leer("usuario", null);
    if (!u) { u = JSON.parse(JSON.stringify(USUARIO_BASE)); escribir("usuario", u); }
    return u;
  };
  P.guardarUsuario = function (cambios) {
    var u = P.usuario();
    for (var k in cambios) u[k] = cambios[k];
    escribir("usuario", u);
    return u;
  };

  /* la semilla de suscripciones: lo que trae la demo de fábrica */
  var SEMILLA = {
    suscripciones: ["taller-norte", "salar-de-cobre", "ruido-de-fondo", "pantano-estudio", "mapa-de-los-dias"],
    vistos: {},
    meGusta: [],
    guardados: [],
    historial: [],
    noMeInteresa: [],
    busquedas: []
  };
  function semilla(clave, porDefecto) {
    var v = leer(clave, null);
    if (v == null) { v = JSON.parse(JSON.stringify(SEMILLA[clave] !== undefined ? SEMILLA[clave] : porDefecto)); escribir(clave, v); }
    return v;
  }
  P.suscripciones = function () { return semilla("suscripciones", []); };
  P.suscrito = function (handle) { return P.suscripciones().indexOf(handle) > -1; };
  P.suscribir = function (handle, si) {
    var s = P.suscripciones();
    if (si === undefined) si = !P.suscrito(handle);
    s = s.filter(function (h) { return h !== handle; });
    if (si) s.unshift(handle);
    escribir("suscripciones", s);
    return si;
  };
  P.historial = function () { return semilla("historial", []); };
  P.registrarVisto = function (video, progreso, segundos) {
    var h = P.historial().filter(function (x) { return x.id !== video.id; });
    h.unshift({ id: video.id, canal: video.canal, titulo: video.titulo, ms: Date.now(), segundos: Math.round(segundos || 0), progreso: Math.round(progreso || 0), duracion: video.duracion });
    if (h.length > 300) h.length = 300;
    escribir("historial", h);
  };
  P.progresoDe = function (id) {
    var h = P.historial().filter(function (x) { return x.id === id; })[0];
    return h ? h.progreso : 0;
  };
  P.borrarHistorial = function () { escribir("historial", []); escribir("vistos", {}); };
  P.meGusta = function () { return semilla("meGusta", []); };
  P.alternarMeGusta = function (id) {
    var m = P.meGusta(), i = m.indexOf(id);
    if (i > -1) m.splice(i, 1); else m.push(id);
    escribir("meGusta", m); return i === -1;
  };
  P.guardados = function () { return leer("guardados", []); };
  P.alternarGuardado = function (id) {
    var g = P.guardados(), i = g.indexOf(id);
    if (i > -1) g.splice(i, 1); else g.unshift(id);
    escribir("guardados", g); return i === -1;
  };
  P.vistos = function () { return leer("vistos", {}); };
  P.marcarVisto = function (id, segundos) {
    var v = P.vistos(); v[id] = Math.round(segundos || Date.now());
    escribir("vistos", v);
  };
  P.ocultarVideo = function (id) {
    var o = leer("ocultos", []); if (o.indexOf(id) < 0) o.push(id); escribir("ocultos", o);
  };
  P.noGustar = function (id) {
    var n = leer("noMeInteresa", []); if (n.indexOf(id) < 0) n.push(id); escribir("noMeInteresa", n);
  };

  
  
  /* ---------- canales por alias (sin login) ---------- */
  P.misCanales = function () { return leer("misCanales", []); };
  P.crearCanal = function (datos) {
    var canales = P.misCanales();
    var handle = datos.handle || "";
    // Validar handle: @nombre, solo letras, números, guiones y guiones bajos
    if (!/^@[a-zA-Z0-9_-]{3,30}$/.test(handle)) {
      return { ok: false, error: "El alias debe empezar con @ y tener entre 3 y 30 caracteres (letras, números, guiones y guiones bajos)" };
    }
    // Verificar que no exista ya
    var existe = (P.catalogo.canales || []).some(function (c) { return c.handle === handle; });
    if (existe) { return { ok: false, error: "Ese alias ya está en uso" }; }
    var existeLocal = canales.some(function (c) { return c.handle === handle; });
    if (existeLocal) { return { ok: false, error: "Ya tienes un canal con ese alias" }; }
    var canal = {
      handle: handle,
      nombre: datos.nombre || handle.replace("@", ""),
      descripcion: datos.descripcion || "",
      color: datos.color || "lima",
      suscriptores: 0,
      videos: 0,
      avatar: "",
      banner: "",
      creado: Date.now(),
      alias: true  // marca de que es un canal sin login real
    };
    canales.push(canal);
    escribir("misCanales", canales);
    // Añadir al catálogo en memoria
    if (!P.catalogo.canales) P.catalogo.canales = [];
    P.catalogo.canales.push(canal);
    return { ok: true, canal: canal };
  };
  P.canalPorHandle = function (handle) {
    var canales = P.catalogo.canales || [];
    return canales.filter(function (c) { return c.handle === handle; })[0] || null;
  };
  P.esMiCanal = function (handle) {
    return P.misCanales().some(function (c) { return c.handle === handle; });
  };

/* ---------- likes / dislikes / estrellas ---------- */
  P.meGusta = function () { return leer("meGusta", []); };
  P.noMeGusta = function () { return leer("noMeGusta", []); };
  P.miValoracion = function () { return leer("valoraciones", {}); };

  P.darLike = function (id) {
    var m = P.meGusta(), n = P.noMeGusta();
    var i = m.indexOf(id);
    if (i > -1) { m.splice(i, 1); }
    else { m.push(id); var j = n.indexOf(id); if (j > -1) n.splice(j, 1); }
    escribir("meGusta", m); escribir("noMeGusta", n);
    return m.indexOf(id) > -1;
  };
  P.darDislike = function (id) {
    var m = P.meGusta(), n = P.noMeGusta();
    var i = n.indexOf(id);
    if (i > -1) { n.splice(i, 1); }
    else { n.push(id); var j = m.indexOf(id); if (j > -1) m.splice(j, 1); }
    escribir("meGusta", m); escribir("noMeGusta", n);
    return n.indexOf(id) > -1;
  };
  P.valorar = function (id, estrellas) {
    var v = P.miValoracion();
    if (estrellas >= 1 && estrellas <= 5) v[id] = estrellas;
    else delete v[id];
    escribir("valoraciones", v);
    return v[id] || 0;
  };
  P.estrellasVideo = function (id) {
    var v = P.miValoracion();
    return v[id] || 0;
  };

  /* ---------- votos en comentarios ---------- */
  P.votosComentario = function () { return leer("votosComentarios", {}); };
  P.votarComentario = function (comentarioId, tipo) {
    var v = P.votosComentario();
    if (!v[comentarioId]) v[comentarioId] = {};
    var actual = v[comentarioId].miVoto;
    if (actual === tipo) {
      delete v[comentarioId].miVoto;
    } else {
      v[comentarioId].miVoto = tipo;
    }
    escribir("votosComentarios", v);
    return v[comentarioId] ? v[comentarioId].miVoto : null;
  };

/* ---------- ajustes visuales ---------- */
  P.aplicarAjustes = function () {
    var a = P.ajustes(), r = d.documentElement;
    var oscuro = a.tema === "oscuro" || (a.tema === "auto" && raiz.matchMedia && raiz.matchMedia("(prefers-color-scheme: dark)").matches);
    r.setAttribute("data-tema", oscuro ? "oscuro" : "claro");
    r.setAttribute("data-texto", a.tamanoTexto || "normal");
    r.classList.toggle("reducir-movimiento", !!a.reducirMovimiento);
    if (a.tamanoTexto === "grande") r.style.fontSize = "17px"; else if (a.tamanoTexto === "pequeno") r.style.fontSize = "14px"; else r.style.fontSize = "";
  };
  P.aplicarAjustes();

  /* ---------- tostadas, avisos y diálogos ---------- */
  P.aviso = function (texto, tipo, ms) {
    var caja = d.getElementById("tostadas");
    if (!caja) { caja = P.ce("div", { id: "tostadas", "aria-live": "polite" }); d.body.appendChild(caja); }
    var t = P.ce("div", { clase: "tostada " + (tipo || ""), html: (tipo === "ok" ? P.ico("check") : tipo === "error" ? P.ico("info") : "") + "<span>" + P.esc(texto) + "</span>" });
    caja.appendChild(t);
    setTimeout(function () { t.style.opacity = "0"; t.style.transform = "translateY(8px)"; t.style.transition = "all .2s"; setTimeout(function () { t.remove(); }, 220); }, ms || 3200);
  };
  P.modal = function (opciones) {
    var fondo = P.ce("div", { clase: "modal-fondo", role: "dialog", "aria-modal": "true" });
    var caja = P.ce("div", { clase: "modal" });
    caja.innerHTML = (opciones.titulo ? "<h2>" + P.esc(opciones.titulo) + "</h2>" : "") +
      (opciones.sub ? '<p class="sub">' + P.esc(opciones.sub) + "</p>" : "") +
      '<div class="cuerpo-modal"></div>';
    P.qs(".cuerpo-modal", caja).innerHTML = opciones.html || "";
    if (opciones.pie !== false) {
      var pie = P.ce("div", { clase: "pie" });
      (opciones.acciones || []).forEach(function (a) {
        var b = P.ce("button", { clase: "btn " + (a.tipo || ""), html: a.html || P.esc(a.texto) });
        b.addEventListener("click", function () { if (a.alPulsar) a.alPulsar(caja, cerrar); if (a.cerrar !== false) cerrar(); });
        pie.appendChild(b);
      });
      caja.appendChild(pie);
    }
    fondo.appendChild(caja); d.body.appendChild(fondo);
    function cerrar() { fondo.remove(); d.removeEventListener("keydown", esc); }
    function esc(e) { if (e.key === "Escape") cerrar(); }
    d.addEventListener("keydown", esc);
    fondo.addEventListener("mousedown", function (e) { if (e.target === fondo) cerrar(); });
    if (opciones.alAbrir) opciones.alAbrir(caja, cerrar);
    return { elemento: caja, cerrar: cerrar };
  };

  /* ============================================================
     CATÁLOGO LOCAL
     Cada vídeo vive en /datos/videos.json. Aquí se cargan en memoria
     una sola vez y se indexan para las búsquedas.
     ============================================================ */
  P.catalogo = { videos: [], canales: {}, categorias: [], listo: false, error: null };
  P.comentarios = {};

  var RUTA_DATOS = P.rutaDatos || (P.rutaDatos = { videos: "datos/videos.json", canales: "datos/canales.json", comentarios: "datos/comentarios.json", metadatos: "datos/metadatos.json", categorias: "datos/categorias.json" });

  function cargarJSON(ruta) {
    return fetch(ruta, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("No se pudo abrir " + ruta );
      return r.json();
    });
  }
  P.cargarJSON = cargarJSON;

  P.cargarCatalogo = function (forzar) {
    if (P.catalogo.listo && !forzar) return Promise.resolve(P.catalogo);
    if (P.catalogo.cargando) return P.catalogo.cargando;
    var leer2 = P.cargarJSON;
    P.catalogo.cargando = Promise.all([
      leer2(P.pref + RUTA_DATOS.categorias),
      leer2(P.pref + RUTA_DATOS.videos),
      leer2(P.pref + RUTA_DATOS.canales),
      leer2(P.pref + RUTA_DATOS.comentarios).catch(function () { return { comentarios: {} }; })
    ]).then(function (res) {
      var categorias = res[0].categorias;
      var datosVideos = res[1];
      var canalesLista = res[2].canales;
      var mapaCanales = {};
      canalesLista.forEach(function (c) { mapaCanales[c.handle] = c; });
      var videos = datosVideos.videos.slice().map(function (v) {
        var c = mapaCanales[v.canal] || {};
        v.canalNombre = c.nombre || v.canal;
        v.avatarCanal = c.avatar || "medios/avatares/placeholder.svg";
        v.suscritosCanal = c.suscritos || 0;
        v.buscable = P.suave([v.titulo, v.descripcion, c.nombre, (v.etiquetas || []).join(" ")].join(" "));
        return v;
      });
      /* lo que se ha publicado o editado desde el Estudio vive en este navegador:
         se fusiona aquí para que todo el sitio lo vea igual */
      var mios = leer("publicados", []) || [];
      mios.forEach(function (m) {
        if (!mapaCanales[m.canal]) return;
        if (videos.some(function (x) { return x.id === m.id; })) return;
        var c = mapaCanales[m.canal];
        videos.push({
          id: m.id, titulo: m.titulo, canal: m.canal, canalNombre: c.nombre, avatarCanal: c.avatar,
          categoria: m.categoria, duracion: m.duracion, fecha: m.fecha, reproducciones: 0,
          miniatura: m.miniatura, descripcion: m.descripcion, etiquetas: m.etiquetas || [],
          estado: m.visible === false ? "oculto" : "publico", comentarios: 0, local: true,
          buscable: P.suave([m.titulo, m.descripcion, c.nombre, (m.etiquetas || []).join(" ")].join(" "))
        });
      });
      var ediciones = leer("ediciones", {}) || {};
      videos.forEach(function (v) {
        var e = ediciones[v.id];
        if (!e) return;
        v.titulo = e.titulo || v.titulo;
        v.descripcion = e.descripcion || v.descripcion;
        v.categoria = e.categoria || v.categoria;
        v.buscable = P.suave([v.titulo, v.descripcion, v.canalNombre, (v.etiquetas || []).join(" ")].join(" "));
      });

      P.comentarios = res[3].comentarios || {};
      P.catalogo = { videos: videos, canales: mapaCanales, categorias: categorias, listo: true, error: null };
      return P.catalogo;
    }).catch(function (e) {
      /* sin servidor (por ejemplo, abriendo el archivo con doble clic) se usa
         el paquete datos/datos.js, que trae el mismo catálogo en un script */
      if (!P.catalogo.fallbackIntentado) {
        P.catalogo.fallbackIntentado = true;
        return cargarRespaldo().then(function () {
          P.catalogo.cargando = null;
          return P.cargarCatalogo(true);
        });
      }
      P.catalogo.error = e.message;
      throw e;
    });
    return P.catalogo.cargando;
  };

  P.comentariosDe = function (id) { return (P.comentarios && P.comentarios[id]) || []; };

  function cargarRespaldo() {
    return new Promise(function (ok, mal) {
      if (raiz.PULSO_DATOS) { ok(); return; }
      var sc = d.createElement("script");
      sc.src = P.pref + "datos/datos.js";
      sc.onload = function () { ok(); };
      sc.onerror = function () { mal(new Error("No se pudo leer datos/datos.js")); };
      d.head.appendChild(sc);
    }).then(function () {
      var D = raiz.PULSO_DATOS;
      if (!D) throw new Error("El paquete de datos está vacío.");
      P.cargarJSON = function (ruta) {
        var clave = ruta.replace(/^.*?datos\//, "").replace(/\.json$/, "");
        var mapa = { videos: D.videos, canales: D.canales, categorias: D.categorias, comentarios: D.comentarios, metadatos: D.metadatos };
        return Promise.resolve(mapa[clave]);
      };
    });
  }

  P.categoriaDe = function (slug) {
    return (P.catalogo.categorias || []).filter(function (c) { return c.slug === slug; })[0] || { slug: slug, nombre: slug, color: "lima" };
  };
  P.colores = { lima: "#c9ff4a", coral: "#ff6a45", azul: "#6ab7ff", violeta: "#b18cff", rosa: "#ff86c8", ambar: "#ffc94a" };
  P.colorDe = function (nombre) { return P.colores[nombre] || nombre || P.colores.lima; };

  /* ============================================================
     VIDRIERAS: el feed nunca es "aleatorio ni adictivo".
     Se construye con reglas explícitas y en este orden:
       1. suscripciones (si el ajuste está activo)
       2. favoritos  (categorías marcadas)
       3. cercanía   (categorías hermanas)
       4. resto      (nunca "tendencias", nunca "para ti")
     ============================================================ */
  P.filtro = { categoria: "", duracion: "", texto: "", orden: "recientes", soloSuscripciones: null, incluirVistos: true };

  P.aplicarFiltro = function (videos, filtro) {
    var f = filtro || P.filtro, a = P.ajustes();
    var ocultos = leer("ocultos", a.ocultos || []), vistas = P.vistos();
    return videos.filter(function (v) {
      if (v.estado && v.estado !== "publico") return false;
      if (ocultos.indexOf(v.id) > -1) return false;
      var soloS = f.soloSuscripciones === null ? a.feedSoloSuscripciones : f.soloSuscripciones;
      if (soloS && !P.suscrito(v.canal)) return false;
      if (f.categoria && v.categoria !== f.categoria) return false;
      if (!f.incluirVistos && vistas[v.id]) return false;
      if (f.duracion) {
        var seg = v.duracion || 0;
        var rango = { corto: seg > 0 && seg < 240, medio: seg >= 240 && seg <= 1200, largo: seg > 1200 }[f.duracion];
        if (!rango) return false;
      }
      return true;
    });
  };

  /* Orden: sin puntuaciones de "engagement". Tres criterios transparentes. */
  P.ordenar = function (videos, orden) {
    var copia = videos.slice();
    var vistas = P.vistos(), meGusta = P.meGusta();
    if (orden === "recientes") copia.sort(function (a, b) { return b.fecha - a.fecha; });
    else if (orden === "antiguos") copia.sort(function (a, b) { return a.fecha - b.fecha; });
    else if (orden === "cortos") copia.sort(function (a, b) { return (a.duracion || 0) - (b.duracion || 0); });
    else if (orden === "largos") copia.sort(function (a, b) { return (b.duracion || 0) - (a.duracion || 0); });
    else if (orden === "nuevos-para-mi") {
      copia.sort(function (a, b) { return (vistas[a.id] ? 1 : 0) - (vistas[b.id] ? 1 : 0) || b.fecha - a.fecha; });
    }
    else if (orden === "menos-vistos") {
      copia.sort(function (a, b) { return a.reproducciones - b.reproducciones; });
    }
    else if (orden === "alfabetico") copia.sort(function (a, b) { return a.titulo.localeCompare(b.titulo, "es"); });
    else if (orden === "pendientes") {
      copia.sort(function (a, b) { var pa = P.progresoDe(a.id), pb = P.progresoDe(b.id); return (pb > 0 && pb < 95 ? 1 : 0) - (pa > 0 && pa < 95 ? 1 : 0) || b.fecha - a.fecha; });
    }
    return copia;
  };

  P.feed = function (filtro) {
    var f = filtro || P.filtro;
    var base = P.aplicarFiltro(P.catalogo.videos, f);
    if (f.texto) {
      var q = P.suave(f.texto).trim();
      if (q) {
        var terminos = q.split(/\s+/);
        base = base.filter(function (v) { return terminos.every(function (t) { return v.buscable.indexOf(t) > -1; }); });
      }
    }
    return P.ordenar(base, f.orden || P.ajustes().ordenFeed);
  };

  /* "Tarima": lo nuevo de tus canales, sin ruido. */
  P.feedSuscripciones = function () {
    var s = P.suscripciones();
    return P.ordenar(P.aplicarFiltro(P.catalogo.videos, { soloSuscripciones: true }), "recientes")
      .filter(function (v) { return s.indexOf(v.canal) > -1; });
  };

  P.porCategoria = function (slug, n) {
    var lista = P.feed({ categoria: slug });
    return n ? lista.slice(0, n) : lista;
  };

  P.canalesDeCategoria = function (slug) {
    var porCanal = {};
    P.catalogo.videos.forEach(function (v) {
      if (slug && v.categoria !== slug) return;
      porCanal[v.canal] = porCanal[v.canal] || [];
      porCanal[v.canal].push(v);
    });
    return Object.keys(porCanal).map(function (h) {
      return { canal: P.catalogo.canales[h], videos: porCanal[h], ultima: Math.max.apply(null, porCanal[h].map(function (v) { return v.fecha; })) };
    }).sort(function (a, b) { return b.ultima - a.ultima; });
  };

  /* ============================================================
     PINTADO DE COMPONENTES
     ============================================================ */
  P.urlVideo = function (id) { return P.pref + "ver.html?v=" + encodeURIComponent(id); };
  P.urlCanal = function (handle) { return P.pref + "canal.html?c=" + encodeURIComponent(handle); };
  P.urlBuscar = function (q) { return P.pref + "buscar.html?q=" + encodeURIComponent(q || ""); };

  P.miniaturaInterna = function (v) {
    var img = v.miniatura ? '<img src="' + P.esc(v.miniatura) + '" alt="" loading="lazy" width="640" height="360">' : "";
    var ins = v.destacado ? '<span class="insignia">' + P.esc(v.destacado) + "</span>" : "";
    var prog = P.progresoDe(v.id);
    var barra = prog > 1 && prog < 98 ? '<div class="barra-visto"><i style="width:' + prog + '%"></i></div>' : "";
    return img + ins + (v.duracion ? '<span class="duracion">' + P.duracion(v.duracion) + "</span>" : "") + barra;
  };
  P.miniatura = function (v) { return '<div class="mina">' + P.miniaturaInterna(v) + "</div>"; };

  P.tarjeta = function (v, compacta) {
    var el = P.ce("article", { clase: "tarjeta" + (compacta ? " compacta" : "") });
    el.innerHTML =
      '<a class="enlace-tarjeta" href="' + P.urlVideo(v.id) + '" aria-label="' + P.esc(v.titulo) + '">' + P.miniatura(v) + "</a>" +
      '<div class="cabecera-corta">' +
        '<a href="' + P.urlCanal(v.canal) + '"><img class="av" src="' + P.esc(v.avatarCanal) + '" alt="" loading="lazy" width="34" height="34"></a>' +
        '<div style="min-width:0"><a href="' + P.urlVideo(v.id) + '"><h3 class="titulo">' + P.esc(v.titulo) + "</h3></a>" +
          '<div class="meta"><a href="' + P.urlCanal(v.canal) + '"><b>' + P.esc(v.canalNombre) + "</b></a>" +
          "<span class=\"separador-c\"></span><span>" + P.hace(v.fecha) + "</span>" +
          "<span class=\"separador-c\"></span><span>" + P.fmt(v.reproducciones) + " vistas</span></div>" +
        "</div>" +
      "</div>";
    var boton = P.ce("button", { clase: "menu-btn", "aria-label": "Más opciones", html: P.ico("mas") });
    boton.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); P.menuVideo(v, boton); });
    el.appendChild(boton);
    return el;
  };

  P.fila = function (v) {
    var el = P.ce("div", { clase: "fila" });
    el.innerHTML =
      '<a class="mina" href="' + P.urlVideo(v.id) + '" aria-label="' + P.esc(v.titulo) + '">' + P.miniaturaInterna(v) + "</a>" +
      '<div class="info">' +
        '<a href="' + P.urlVideo(v.id) + '"><h3>' + P.esc(v.titulo) + "</h3></a>" +
        '<div class="sub"><span>' + P.fmt(v.reproducciones) + " vistas</span><span>·</span><span>" + P.hace(v.fecha) + "</span>" +
        '<span>·</span><a href="' + P.urlCanal(v.canal) + '" style="display:flex;align-items:center;gap:6px"><img class="av" src="' + P.esc(v.avatarCanal) + '" alt="" loading="lazy">' + P.esc(v.canalNombre) + "</a></div>" +
        '<p class="desc">' + P.esc(v.descripcion || "").slice(0, 220) + "</p>" +
      "</div>";
    var acc = P.ce("div", { clase: "acciones-fila" });
    var b = P.ce("button", { clase: "btn chico", html: P.ico("lista") + "<span>Guardar</span>" });
    if (P.guardados().indexOf(v.id) > -1) { b.classList.add("activo"); }
    b.addEventListener("click", function () {
      var g = P.alternarGuardado(v.id);
      b.classList.toggle("activo", g);
      b.innerHTML = P.ico("lista") + "<span>" + (g ? "Guardado" : "Guardar") + "</span>";
      P.aviso(g ? "Guardado en tu biblioteca." : "Quitado de la biblioteca.", g ? "ok" : "");
    });
    acc.appendChild(b);
    el.appendChild(acc);
    return el;
  };

  P.rellenar = function (destino, videos, modo) {
    var cont = typeof destino === "string" ? P.qs(destino) : destino;
    if (!cont) return;
    cont.innerHTML = "";
    if (!videos.length) { cont.innerHTML = '<div class="vacio"><div class="icono-grande">◍</div><h3>Nada por aquí</h3><p>' + P.esc(cont.dataset.vacio || "No hay vídeos que cumplan lo que has pedido.") + "</p></div>"; return; }
    var frag = d.createDocumentFragment();
    videos.forEach(function (v) { frag.appendChild(modo === "filas" ? P.fila(v) : P.tarjeta(v, modo === "compacta")); });
    cont.appendChild(frag);
  };

  /* ---------- menú contextual de un vídeo ---------- */
  P.menuVideo = function (v, ancla) {
    P.qsa(".menu-contextual").forEach(function (m) { m.remove(); });
    var menu = P.ce("div", { clase: "menu-contextual", role: "menu" });
    var opciones = [
      { ic: "lista", t: (P.guardados().indexOf(v.id) > -1 ? "Quitar de" : "Guardar en") + " la biblioteca", f: function () { var g = P.alternarGuardado(v.id); P.aviso(g ? "Guardado." : "Quitado.", "ok"); } },
      { ic: "ojo", t: (P.vistos()[v.id] ? "Marcar como no visto" : "Marcar como visto"), f: function () { var vi = P.vistos(); if (vi[v.id]) { delete vi[v.id]; escribir("vistos", vi); } else { P.marcarVisto(v.id); } } },
      { sep: true },
      { ic: "x", t: "No me interesa", f: function () { P.noGustar(v.id); P.ocultarVideo(v.id); P.aviso("Entendido. No volverá a aparecer. Esto solo cambia tu feed, no el de nadie más."); } },
      { ic: "enlace", t: "Copiar enlace", f: function () { P.copiar(location.origin + location.pathname.replace(/[^/]*$/, "") + P.urlVideo(v.id)); } },
      { ic: "descargar", t: "Descargar miniatura", f: function () { if (v.miniatura) { var a = d.createElement("a"); a.href = v.miniatura; a.download = ""; a.click(); } } }
    ];
    opciones.forEach(function (o) {
      if (o.sep) { menu.appendChild(P.ce("div", { clase: "sep" })); return; }
      var b = P.ce("button", { html: P.ico(o.ic) + "<span>" + P.esc(o.t) + "</span>", role: "menuitem" });
      b.addEventListener("click", function () { o.f(); menu.remove(); });
      menu.appendChild(b);
    });
    if (ancla) {
      var r = ancla.getBoundingClientRect();
      menu.style.top = Math.min(r.bottom + 6, raiz.innerHeight - 260) + "px";
      menu.style.left = Math.max(8, Math.min(r.left - 190, raiz.innerWidth - 250)) + "px";
    }
    d.body.appendChild(menu);
    setTimeout(function () {
      function fuera(e) { if (!menu.contains(e.target)) { menu.remove(); d.removeEventListener("click", fuera); } }
      d.addEventListener("click", fuera);
    }, 0);
  };

  P.copiar = function (texto) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(function () { P.aviso("Enlace copiado.", "ok"); }, function () { P.aviso("No se pudo copiar: " + texto); });
    } else {
      var t = d.createElement("textarea"); t.value = texto; d.body.appendChild(t); t.select();
      try { d.execCommand("copy"); P.aviso("Enlace copiado.", "ok"); } catch (e) { P.aviso(texto); }
      t.remove();
    }
  };

  /* ---------- cabecera común ---------- */
  P.pintarCabecera = function (activo) {
    var cont = P.qs("#cabecera");
    if (!cont) return;
    var u = P.usuario();
    cont.innerHTML =
      '<a class="marca" href="' + P.pref + 'index.html" aria-label="Pulso, inicio"><span class="punto">◍</span><div><b>Pulso</b><br><span>hecho por gente</span></div></a>' +
      '<form class="buscador" role="search" id="form-buscar">' +
        '<span class="lupa">' + P.ico("buscar") + "</span>" +
        '<input type="search" name="q" id="entrada-buscar" placeholder="Busca un tema, un canal o una idea…" autocomplete="off" aria-label="Buscar en Pulso">' +
        '<span class="tecla">/</span><div class="sugerencias oculto" id="sugerencias"></div>' +
      "</form>" +
      '<nav class="nav-sup" aria-label="Principal">' +
        '<a href="' + P.pref + 'index.html" class="solo-desktop" ' + (activo === "inicio" ? 'aria-current="page"' : "") + '>' + P.ico("inicio") + '<span class="etiqueta-nav">Inicio</span></a>' +
        '<a href="' + P.pref + 'suscripciones.html" class="solo-desktop" ' + (activo === "suscripciones" ? 'aria-current="page"' : "") + '>' + P.ico("suscripciones") + '<span class="etiqueta-nav">Suscripciones</span></a>' +
        '<a href="' + P.pref + 'estudio.html" class="estudio-btn">' + P.ico("estudio") + '<span class="etiqueta-nav">Estudio</span></a>' +
        '<button class="burbuja-btn" id="btn-ajustes" aria-label="Ajustes y preferencias" title="Ajustes">' + P.ico("ajustes") + "</button>" +
        '<a class="burbuja-btn" href="' + P.pref + 'cuenta.html" aria-label="Tu cuenta" title="Tu cuenta"><img class="avatar-mini" src="' + P.esc(u.avatar) + '" alt=""></a>' +
      "</nav>";
    var form = P.qs("#form-buscar", cont);
    var ent = P.qs("#entrada-buscar", cont);
    var sug = P.qs("#sugerencias", cont);
    var params = new URLSearchParams(location.search);
    if (params.get("q")) ent.value = params.get("q");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = ent.value.trim();
      if (!q) { location.href = "buscar.html"; return; }
      P.recordarBusqueda(q);
      location.href = P.urlBuscar(q);
    });

    var temporizador, indice = -1;
    var pintarSug = function () {
      var q = P.suave(ent.value).trim();
      if (!q || !P.catalogo.listo) { sug.classList.add("oculto"); return; }
      var videos = P.catalogo.videos.filter(function (v) { return v.buscable.indexOf(q) > -1; }).slice(0, 5);
      var canales = Object.keys(P.catalogo.canales).map(function (k) { return P.catalogo.canales[k]; })
        .filter(function (c) { return P.suave(c.nombre + " " + c.handle + " " + (c.bio || "")).indexOf(q) > -1; }).slice(0, 3);
      var html = "";
      canales.forEach(function (c) {
        html += '<a href="' + P.urlCanal(c.handle) + '"><img src="' + P.esc(c.avatar) + '" width="24" height="24" style="border-radius:50%" alt=""><span>' + P.esc(c.nombre) + '</span><span class="tipo">canal</span></a>';
      });
      videos.forEach(function (v) {
        html += '<a href="' + P.urlVideo(v.id) + '"><span>' + P.esc(v.titulo.slice(0, 64)) + '</span><span class="tipo">vídeo</span></a>';
      });
      if (!html) html = '<div style="padding:12px;color:var(--txt3);font-size:13px">Nada con ese nombre. Prueba con otra palabra.</div>';
      sug.innerHTML = html;
      sug.classList.remove("oculto");
      indice = -1;
      P.qsa("a", sug).forEach(function (a) { a.addEventListener("click", function () { sug.classList.add("oculto"); }); });
    };
    ent.addEventListener("input", function () { clearTimeout(temporizador); temporizador = setTimeout(pintarSug, 120); });
    ent.addEventListener("focus", pintarSug);
    ent.addEventListener("keydown", function (e) {
      var enlaces = P.qsa("a", sug);
      if (e.key === "ArrowDown" && enlaces.length) { e.preventDefault(); indice = (indice + 1) % enlaces.length; }
      else if (e.key === "ArrowUp" && enlaces.length) { e.preventDefault(); indice = (indice - 1 + enlaces.length) % enlaces.length; }
      else if (e.key === "Enter" && indice > -1 && enlaces[indice]) { location.href = enlaces[indice].href; return; }
      else if (e.key === "Escape") { sug.classList.add("oculto"); ent.blur(); return; }
      else return;
      enlaces.forEach(function (a, i) { a.classList.toggle("sel", i === indice); });
    });
    d.addEventListener("click", function (e) { if (!form.contains(e.target)) sug.classList.add("oculto"); });
    d.addEventListener("keydown", function (e) {
      if (e.key === "/" && d.activeElement !== ent && !/input|textarea/i.test(d.activeElement.tagName)) { e.preventDefault(); ent.focus(); }
    });
    var btnAjustes = P.qs("#btn-ajustes", cont);
    if (btnAjustes) btnAjustes.addEventListener("click", function () { P.panelAjustes(); });
  };

  P.recordarBusqueda = function (q) {
    var b = leer("busquedas", []);
    b = b.filter(function (x) { return P.suave(x) !== P.suave(q); });
    b.unshift(q);
    if (b.length > 12) b.length = 12;
    escribir("busquedas", b);
  };

  /* ---------- barra lateral común ---------- */
  P.pintarLateral = function (activo) {
    var cont = P.qs("#lateral");
    if (!cont) return;
    var a = P.ajustes();
    var subs = P.suscripciones();
    var html = "";

    html += '<div class="lateral-grupo">';
    [["index.html", "inicio", "Inicio"], ["suscripciones.html", "suscripciones", "Suscripciones"], ["buscar.html", "buscar", "Buscar"]].forEach(function (it) {
      html += '<a href="' + P.pref + it[0] + '" ' + (activo === it[1] ? 'aria-current="page"' : "") + ">" + P.ico(it[1] === "buscar" ? "buscar" : it[1] === "suscripciones" ? "suscripciones" : "inicio") + "<span>" + it[2] + "</span></a>";
    });
    html += "</div>";

    html += '<div class="lateral-titulo">Tu biblioteca</div><div class="lateral-grupo">';
    [["historial.html", "historial", "Historial"], ["biblioteca.html", "biblioteca", "Guardados"], ["cuenta.html", "cuenta", "Tu cuenta"]].forEach(function (it) {
      html += '<a href="' + P.pref + it[0] + '" ' + (activo === it[1] ? 'aria-current="page"' : "") + ">" + P.ico(it[1] === "historial" ? "historial" : it[1] === "biblioteca" ? "lista" : "cuenta") + "<span>" + it[2] + "</span></a>";
    });
    html += "</div>";

    html += '<div class="lateral-titulo">Temas</div><div class="lateral-grupo">';
    (P.catalogo.categorias || []).forEach(function (c) {
      var n = P.catalogo.videos.filter(function (v) { return v.categoria === c.slug; }).length;
      html += '<a href="' + P.pref + 'buscar.html?cat=' + c.slug + '"><span class="puntito" style="background:' + P.colorDe(c.color) + '"></span><span>' + P.esc(c.nombre) + '</span><span class="cuenta">' + n + "</span></a>";
    });
    html += "</div>";

    html += '<div class="separador"></div><div class="lateral-titulo">Tus canales <span style="text-transform:none;letter-spacing:0;color:var(--txt3);font-weight:600">(' + subs.length + ")</span></div><div class=\"lateral-grupo\">";
    subs.slice(0, 12).forEach(function (h) {
      var c = P.catalogo.canales[h];
      if (!c) return;
      html += '<a href="' + P.urlCanal(h) + '" title="' + P.esc(c.nombre) + '"><img class="mini-av" src="' + P.esc(c.avatar) + '" alt=""><span>' + P.esc(c.nombre) + "</span></a>";
    });
    html += '<a href="' + P.pref + 'suscripciones.html" style="color:var(--txt3)"><span class="puntito" style="background:var(--line2)"></span><span>Gestionar suscripciones</span></a>';
    html += "</div>";

    html += '<div class="separador"></div><div class="lateral-grupo lateral-pie">';
    html += '<a href="' + P.pref + 'estudio.html">' + P.ico("estudio") + "<span>Estudio de creador</span></a>";
    html += '<a href="' + P.pref + 'docs/como-funciona.html">' + P.ico("nota") + "<span>Cómo funciona Pulso</span></a>";
    html += "</div>";
    cont.innerHTML = html;
  };

  /* ---------- barra de filtros reutilizable ---------- */
  P.pintarFiltros = function (contenedor, opciones) {
    var cont = typeof contenedor === "string" ? P.qs(contenedor) : contenedor;
    if (!cont) return;
    opciones = opciones || {};
    var f = opciones.filtro || P.filtro;
    var soloInicial = f.soloSuscripciones === null || f.soloSuscripciones === undefined ? P.ajustes().feedSoloSuscripciones : f.soloSuscripciones;
    var html = '<div class="chips" style="align-items:center">';
    html += '<button class="chip" data-filtro="suscripciones" aria-pressed="' + (soloInicial ? "true" : "false") + '">' + P.ico("usuarios") + " Solo suscripciones</button>";
    html += '<button class="chip" data-filtro="cortos" aria-pressed="' + (f.duracion === "corto" ? "true" : "false") + '">Cortos · &lt;4 min</button>';
    html += '<button class="chip" data-filtro="medios" aria-pressed="' + (f.duracion === "medio" ? "true" : "false") + '">Medios · 4–20 min</button>';
    html += '<button class="chip" data-filtro="largos" aria-pressed="' + (f.duracion === "largo" ? "true" : "false") + '">Largos · +20 min</button>';
    html += '<button class="chip" data-filtro="vistos" aria-pressed="' + (f.incluirVistos ? "false" : "true") + '">Sin repetidos</button>';
    html += "</div>";
    cont.innerHTML = html;
    P.qsa("[data-filtro]", cont).forEach(function (b) {
      b.addEventListener("click", function () {
        var clave = b.dataset.filtro;
        if (clave === "suscripciones") {
          var n = b.getAttribute("aria-pressed") !== "true";
          b.setAttribute("aria-pressed", n ? "true" : "false");
          f.soloSuscripciones = n;
        } else if (clave === "cortos" || clave === "medios" || clave === "largos") {
          var valorDur = { cortos: "corto", medios: "medio", largos: "largo" }[clave];
          f.duracion = f.duracion === valorDur ? "" : valorDur;
        } else if (clave === "vistos") {
          f.incluirVistos = !f.incluirVistos;
          b.setAttribute("aria-pressed", f.incluirVistos ? "false" : "true");
        }
        P.qsa("[data-filtro]", cont).forEach(function (x) {
          var k = x.dataset.filtro;
          if (k === "cortos" || k === "medios" || k === "largos") {
            var valorDur = { cortos: "corto", medios: "medio", largos: "largo" }[k];
            x.setAttribute("aria-pressed", f.duracion === valorDur ? "true" : "false");
          }
        });
        if (opciones.alCambiar) opciones.alCambiar();
      });
    });
  };

  /* ============================================================
     PANEL DE AJUSTES: el único sitio donde se cambia el comportamiento
     ============================================================ */
  P.panelAjustes = function () {
    var a = P.ajustes();
    function fila(id, titulo, texto, activo) {
      return '<div class="interruptor"><div class="texto"><b>' + titulo + "</b><span>" + texto + '</span></div><button class="sw" role="switch" data-ajuste="' + id + '" aria-checked="' + (activo ? "true" : "false") + '" aria-label="' + P.esc(titulo) + '"></button></div>';
    }
    var html =
      '<div class="aviso lima"><div><b>Pulso no tiene ajustes de algoritmo porque no hay algoritmo.</b> Lo que ves se decide con tu lista de suscripciones, tus temas marcados y el orden que elijas. Aquí solo cambias cómo se ve y cómo se comporta.</div></div>' +
      fila("feedSoloSuscripciones", "Feed solo con tus suscripciones", "Lo que ves al entrar: solo canales a los que sigues. Desactivado viene de fábrica.", a.feedSoloSuscripciones) +
      fila("mostrarDuracion", "Mostrar duración en las miniaturas", "Sin capas de texto encima de la imagen: se ve lo que hay.", a.mostrarDuracion) +
      fila("comentariosAbiertos", "Comentarios de serie abiertos", "Puedes cerrarlos por vídeo desde el Estudio.", a.comentariosAbiertos) +
      fila("reducirMovimiento", "Reducir movimiento", "Quita animaciones y transiciones.", a.reducirMovimiento) +
      fila("autoplay", "Reproducir el siguiente al terminar", "Desactivado por defecto: decide tú qué viene después.", a.autoplay) +
      '<div class="campo-form" style="margin-top:18px"><label for="ajuste-tema">Tema</label><select class="selector" id="ajuste-tema">' +
      [["oscuro", "Oscuro"], ["claro", "Claro"], ["auto", "El del sistema"]].map(function (o) { return '<option value="' + o[0] + '"' + (a.tema === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") +
      "</select></div>" +
      '<div class="campo-form"><label for="ajuste-orden">Orden del feed por defecto</label><select class="selector" id="ajuste-orden">' +
      [["recientes", "Más reciente primero"], ["nuevos-para-mi", "Lo que no he visto aún"], ["cortos", "Duración: más corto"], ["largos", "Duración: más largo"], ["menos-vistos", "Menos reproducciones"], ["alfabetico", "Título (A–Z)"]].map(function (o) { return '<option value="' + o[0] + '"' + (a.ordenFeed === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") +
      "</select></div>" +
      '<div class="campo-form"><label for="ajuste-texto">Tamaño del texto</label><select class="selector" id="ajuste-texto">' +
      [["pequeno", "Pequeño"], ["normal", "Normal"], ["grande", "Grande"]].map(function (o) { return '<option value="' + o[0] + '"' + (a.tamanoTexto === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") +
      "</select></div>" +
      '<hr><div class="dato-duro"><span>Datos guardados en este navegador</span><b>' + (function () { try { return (JSON.stringify(localStorage).length / 1024).toFixed(1) + " KB"; } catch (e) { return "—"; } })() + "</b></div>" +
      '<div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">' +
      '<button class="btn chico" id="ajuste-exportar">' + P.ico("descargar") + " Exportar mis datos</button>" +
      '<button class="btn chico peligro" id="ajuste-borrar">' + P.ico("basura") + " Borrar todo</button></div>";
    var m = P.modal({
      titulo: "Ajustes",
      sub: "Nada de esto cambia lo que otros ven. Solo tu copia de Pulso.",
      html: html,
      acciones: [{ texto: "Listo", tipo: "primario" }]
    });
    P.qsa("[data-ajuste]", m.elemento).forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.dataset.ajuste, n = b.getAttribute("aria-checked") !== "true";
        b.setAttribute("aria-checked", n ? "true" : "false");
        var c = {}; c[k] = n; P.guardarAjustes(c);
        if (k === "feedSoloSuscripciones") P.aviso(n ? "Feed limitado a tus suscripciones." : "Feed completo otra vez.");
      });
    });
    P.qs("#ajuste-tema", m.elemento).addEventListener("change", function (e) { P.guardarAjustes({ tema: e.target.value }); });
    P.qs("#ajuste-orden", m.elemento).addEventListener("change", function (e) { P.guardarAjustes({ ordenFeed: e.target.value }); });
    P.qs("#ajuste-texto", m.elemento).addEventListener("change", function (e) { P.guardarAjustes({ tamanoTexto: e.target.value }); });
    P.qs("#ajuste-exportar", m.elemento).addEventListener("click", function () {
      var todo = {};
      try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf("pulso:") === 0) todo[k] = JSON.parse(localStorage.getItem(k)); }); } catch (e) {}
      var blob = new Blob([JSON.stringify(todo, null, 2)], { type: "application/json" });
      var a2 = d.createElement("a"); a2.href = URL.createObjectURL(blob); a2.download = "pulso-datos.json"; a2.click();
      P.aviso("Descargado. Es tuyo y está en texto plano.", "ok");
    });
    P.qs("#ajuste-borrar", m.elemento).addEventListener("click", function () {
      P.modal({
        titulo: "¿Borrar todo?",
        sub: "Se van tus suscripciones, tu historial, tus guardados y tus ajustes de este navegador. No hay copia en ningún servidor: no hay nada que recuperar.",
        acciones: [{ texto: "Mejor no" }, { texto: "Borrar", tipo: "peligro", alPulsar: function () { try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf("pulso:") === 0) localStorage.removeItem(k); }); } catch (e) {} P.aviso("Borrado. Como si nunca hubieras estado aquí."); setTimeout(function () { location.reload(); }, 700); } }]
      });
    });
  };

  /* ============================================================
     PIE
     ============================================================ */
  P.pintarPie = function () {
    var cont = P.qs("#pie");
    if (!cont) return;
    cont.innerHTML =
      '<div class="interior">' +
        '<div><a class="marca" href="' + P.pref + 'index.html"><span class="punto">◍</span><div><b>Pulso</b><br><span>hecho por gente</span></div></a>' +
        '<p style="margin-top:14px;max-width:34ch">Un sitio para ver lo que alguien se tomó la molestia de hacer. Sin anuncios, sin gritos, sin nadie empujándote vídeos.</p></div>' +
        '<div class="columnas">' +
          '<div><b>Ver</b><a href="' + P.pref + 'index.html">Inicio</a><a href="' + P.pref + 'buscar.html">Buscar</a><a href="' + P.pref + 'suscripciones.html">Suscripciones</a><a href="' + P.pref + 'historial.html">Historial</a></div>' +
          '<div><b>Crear</b><a href="' + P.pref + 'estudio.html">Estudio</a><a href="' + P.pref + 'docs/como-funciona.html">Cómo funciona</a><a href="' + P.pref + 'docs/reglas.html">Reglas de la casa</a></div>' +
          '<div><b>Proyecto</b><a href="' + P.pref + 'docs/hostear-en-neocities.html">Hostear en Neocities</a><a href="' + P.pref + 'docs/base-de-datos.html">Base de datos</a><a href="' + P.pref + 'docs/api.html">API propia</a></div>' +
        "</div>" +
        '<div class="legal"><b>Hecho para la gente, no para los anuncios.</b>Pulso es un proyecto educativo de código abierto. Los vídeos de ejemplo son de dominio público; las cifras son inventadas. Este sitio no rastrea, no perfila y no vende nada porque no hay nada que vender.</div>' +
      "</div>";
  };

  /* ============================================================
     ARRANQUE COMÚN
     ============================================================ */
  P.iniciar = function (opciones) {
    opciones = opciones || {};
    P.aplicarAjustes();
    if (!opciones.sinCabecera) P.pintarCabecera(opciones.activo);
    if (!opciones.sinPie) P.pintarPie();
    return P.cargarCatalogo().then(function () {
      P.pintarLateral(opciones.activo);
      if (opciones.alCargar) opciones.alCargar(P.catalogo);
    }).catch(function (e) {
      var destino = P.qs("#principal") || P.qs("main");
      if (!destino) return;
      destino.innerHTML = '<div class="vacio"><div class="icono-grande">⚠</div><h3>No se pudo cargar el catálogo</h3><p>' + P.esc(e.message) +
        "</p><p>Comprueba que la carpeta <code>datos/</code> está subida y que abres el sitio por HTTP (Neocities o un servidor local)." +
        " Si lo abres con doble clic, el navegador bloquea la lectura de archivos: en ese caso se usa el respaldo <code>datos/datos.js</code>, " +
        "así que ábrelo con <code>npx serve</code> o publícalo en Neocities.</p></div>";
    });
  };

  P.anio = function () { return new Date().getFullYear(); };
})(window);
