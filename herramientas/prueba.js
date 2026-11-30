
/* Mini-DOM suficiente para probar la capa de datos y las plantillas de Pulso
   sin navegador. No es un navegador: solo comprueba que el código no revienta
   y que el HTML que genera contiene lo que debe contener. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const RAIZ = process.argv[2] || ".";

class ClaseLista {
  constructor(el) { this.el = el; this.set = new Set(); }
  add(...c) { c.forEach(x => x && this.set.add(x)); this._sync(); }
  remove(...c) { c.forEach(x => this.set.delete(x)); this._sync(); }
  toggle(c, f) { const on = f === undefined ? !this.set.has(c) : !!f; on ? this.set.add(c) : this.set.delete(c); this._sync(); return on; }
  contains(c) { return this.set.has(c); }
  _sync() { this.el.className = [...this.set].join(" "); }
}

class El {
  constructor(tag) {
    this.tagName = (tag || "div").toUpperCase();
    this.className = ""; this.dataset = {}; this.style = {}; this.attrs = {};
    this.children = []; this.parentElement = null; this._html = ""; this._text = "";
    this.listeners = {}; this.value = ""; this.files = [];
    this.classList = new ClaseLista(this);
    this.scrollHeight = 40;
  }
  set innerHTML(v) { this._html = String(v); this._parsed = null; }
  get innerHTML() { return this._html; }
  set textContent(v) { this._text = String(v); }
  get textContent() { return this._text || this._html.replace(/<[^>]+>/g, ""); }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "class") { this.className = String(v); this.classList.set = new Set(String(v).split(/\s+/).filter(Boolean)); } }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  appendChild(h) { if (!h) return h; h.parentElement = this; this.children.push(h); return h; }
  insertBefore(h, ref) { const i = this.children.indexOf(ref); h.parentElement = this; this.children.splice(i < 0 ? this.children.length : i, 0, h); return h; }
  removeChild(h) { const i = this.children.indexOf(h); if (i > -1) this.children.splice(i, 1); return h; }
  remove() { if (this.parentElement) this.parentElement.removeChild(this); }
  insertAdjacentHTML(_pos, html) { this._html += String(html); }
  addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); }
  removeEventListener() {}
  dispatch(t, ev) { (this.listeners[t] || []).forEach(f => f.call(this, ev || { target: this, preventDefault() {}, stopPropagation() {} })); }
  click() { this.dispatch("click"); }
  focus() {} blur() {} select() {}
  querySelector() { return null; }
  querySelectorAll() { return []; }
  closest() { return null; }
  getBoundingClientRect() { return { top: 0, left: 0, bottom: 40, right: 40, width: 40, height: 40 }; }
  getBoundingClientRectAsync() {}
  requestFullscreen() {}
}

const cuerpo = new El("body");
const doc = {
  documentElement: new El("html"),
  body: cuerpo,
  head: new El("head"),
  activeElement: { tagName: "BODY" },
  createElement: t => new El(t),
  createElementNS: (_n, t) => new El(t),
  createTextNode: t => ({ nodeType: 3, textContent: t }),
  createDocumentFragment: () => { const f = new El("fragment"); f._frag = true; return f; },
  getElementById: id => buscarPorId(cuerpo, id),
  querySelector: () => null,
  querySelectorAll: () => [],
  addEventListener() {}, removeEventListener() {},
  execCommand() { return true; },
  readyState: "complete"
};
function buscarPorId(n, id) {
  if (n.attrs && n.attrs.id === id) return n;
  for (const c of n.children || []) { const r = buscarPorId(c, id); if (r) return r; }
  return null;
}

const almacen = {};
const localStorage = {
  getItem: k => (k in almacen ? almacen[k] : null),
  setItem: (k, v) => { almacen[k] = String(v); },
  removeItem: k => { delete almacen[k]; },
  get length() { return Object.keys(almacen).length; },
  key: i => Object.keys(almacen)[i]
};

const fetchStub = url => {
  const limpio = String(url).replace(/^\.\//, "");
  const f = path.join(RAIZ, limpio);
  if (fs.existsSync(f)) {
    return Promise.resolve({ ok: true, json: () => Promise.resolve(JSON.parse(fs.readFileSync(f, "utf8"))) });
  }
  return Promise.resolve({ ok: false, json: () => Promise.reject(new Error("404 " + url)) });
};

const ventana = {
  document: doc, localStorage, fetch: fetchStub, location: { search: "", href: "http://x/index.html", origin: "http://x", pathname: "/index.html" },
  navigator: { clipboard: null }, matchMedia: () => ({ matches: false, addEventListener() {} }),
  addEventListener() {}, removeEventListener() {}, innerHeight: 900, innerWidth: 1400,
  setTimeout, clearTimeout, scrollTo() {}, URLSearchParams, URL, Blob: class {}, Promise, JSON, Math, Date, console,
  history: { replaceState() {} }, crypto: { randomUUID: () => "uuid" }
};
ventana.window = ventana;

const ctx = vm.createContext(ventana);
const codigo = fs.readFileSync(path.join(RAIZ, "js/pulso.js"), "utf8");
vm.runInContext(codigo, ctx, { filename: "pulso.js" });
const P = ventana.PULSO;

let fallos = 0, pruebas = 0;
function ok(cond, nombre, extra) {
  pruebas++;
  if (!cond) { fallos++; console.log("  FALLA ·", nombre, extra !== undefined ? "→" + JSON.stringify(extra) : ""); }
  else console.log("  ok   ·", nombre);
}

console.log("\n== formateo ==");
ok(P.fmt(0) === "0", "fmt 0");
ok(P.fmt(950) === "950", "fmt 950");
ok(P.fmt(12400) === "12 mil", "fmt 12400", P.fmt(12400));
ok(P.fmt(1250000) === "1,3 M", "fmt 1.250.000", P.fmt(1250000));
ok(P.duracion(59) === "0:59", "duracion 59", P.duracion(59));
ok(P.duracion(3725) === "1:02:05", "duracion 3725", P.duracion(3725));
ok(P.slug("Ñandú y Café — 2026") === "nandu-y-cafe-2026", "slug con acentos", P.slug("Ñandú y Café — 2026"));
ok(P.esc('<a href="x">\'&') === "&lt;a href=&quot;x&quot;&gt;&#39;&amp;", "escapado", P.esc('<a href="x">\'&'));
ok(/^hace /.test(P.hace(Date.now() - 3 * 86400000)), "hace 3 días", P.hace(Date.now() - 3 * 86400000));

console.log("\n== catálogo y feed ==");
P.cargarCatalogo().then(() => {
  const C = P.catalogo;
  ok(C.videos.length === 35, "35 vídeos cargados", C.videos.length);
  ok(Object.keys(C.canales).length === 12, "12 canales", Object.keys(C.canales).length);
  ok(C.categorias.length === 8, "8 categorías", C.categorias.length);
  ok(C.videos.every(v => v.canalNombre && v.avatarCanal), "canal resuelto en cada vídeo");
  ok(C.videos.every(v => typeof v.buscable === "string" && v.buscable.length > 10), "texto indexado para buscar");
  ok(C.videos.every(v => v.duracion >= 60), "ningún vídeo por debajo de 60 s");

  const todo = P.feed({ categoria: "", duracion: "", texto: "", orden: "recientes", soloSuscripciones: null, incluirVistos: true });
  ok(todo.length === 35, "feed completo = 35", todo.length);
  ok(todo[0].fecha >= todo[1].fecha, "orden cronológico descendente");

  const subs = P.feed({ categoria: "", duracion: "", texto: "", orden: "recientes", soloSuscripciones: true, incluirVistos: true });
  ok(subs.length > 0 && subs.length < 35, "feed de suscripciones filtra", subs.length);
  ok(subs.every(v => P.suscrito(v.canal)), "solo canales seguidos");
  ok(P.suscripciones().length === 5, "semilla de 5 suscripciones", P.suscripciones());

  const cortos = P.feed({ categoria: "", duracion: "corto", texto: "", orden: "recientes", soloSuscripciones: null, incluirVistos: true });
  ok(cortos.every(v => v.duracion < 240), "filtro de duración corta");

  const fisica = P.feed({ categoria: "ciencia-tecnologia", duracion: "", texto: "", orden: "recientes", soloSuscripciones: null, incluirVistos: true });
  ok(fisica.every(v => v.categoria === "ciencia-tecnologia"), "filtro por tema", fisica.length);

  const texto = P.feed({ categoria: "", duracion: "", texto: "madera", orden: "recientes", soloSuscripciones: null, incluirVistos: true });
  ok(texto.length >= 2, "búsqueda de texto «madera»", texto.map(v => v.id));

  const porDuracion = P.ordenar(todo, "cortos");
  ok(porDuracion[0].duracion <= porDuracion[1].duracion, "orden por duración");
  const alf = P.ordenar(todo, "alfabetico");
  ok(alf[0].titulo.localeCompare(alf[1].titulo, "es") <= 0, "orden alfabético");

  console.log("\n== estado del espectador ==");
  ok(P.suscribir("linea-de-tiza") === true, "suscribir devuelve true");
  ok(P.suscrito("linea-de-tiza"), "queda suscrito");
  ok(P.suscribir("linea-de-tiza") === false, "volver a pulsar desuscribe");
  P.suscribir("linea-de-tiza");
  P.alternarGuardado("mesa-de-pino");
  ok(P.guardados().includes("mesa-de-pino"), "guardado en biblioteca");
  P.alternarGuardado("mesa-de-pino");
  ok(!P.guardados().includes("mesa-de-pino"), "quitar de biblioteca");
  const v0 = C.videos[0];
  P.registrarVisto(v0, 42, 500);
  ok(P.progresoDe(v0.id) === 42, "progreso guardado", P.progresoDe(v0.id));
  P.noGustar(v0.id); P.ocultarVideo(v0.id);
  const sinUno = P.feed({ categoria: "", duracion: "", texto: "", orden: "recientes", soloSuscripciones: null, incluirVistos: true });
  ok(sinUno.length === 34, "«no me interesa» lo saca del feed", sinUno.length);

  console.log("\n== plantillas ==");
  const t = P.tarjeta(v0);
  ok(t.innerHTML.includes(v0.titulo), "tarjeta con título");
  ok(t.innerHTML.includes(v0.miniatura), "tarjeta con miniatura");
  ok(!/class="mina"><div class="mina"/.test(t.innerHTML), "sin .mina anidado");
  const f = P.fila(v0);
  ok(f.innerHTML.includes(v0.canalNombre), "fila con canal");
  /* el mini-DOM no convierte innerHTML en nodos hijos, así que aquí solo se
     comprueba el marcado generado y el botón que sí se añade como hijo */
  ok(/class="mina"/.test(t.innerHTML) && /class="titulo"/.test(t.innerHTML), "tarjeta con miniatura y título en el marcado");
  ok(t.children.length === 1 && t.children[0].className.includes("menu-btn"), "el menú se añade como hijo aparte", t.children.length);

  console.log("\n== validación de la casa ==");
  const motivos = [];
  if (C.videos.some(v => v.duracion < 60)) motivos.push("clip corto");
  if (C.videos.some(v => (v.titulo || "").length > 120)) motivos.push("título largo");
  ok(motivos.length === 0, "catálogo cumple las restricciones del esquema", motivos);

  console.log("\nRESULTADO:", pruebas - fallos, "/", pruebas, "pruebas ok");
  process.exit(fallos ? 1 : 0);
}).catch(e => { console.log("ERROR:", e.message); process.exit(1); });
