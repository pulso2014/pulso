/* PULSO · buscar.js
   Búsqueda con filtros explícitos. Cero resultados patrocinados. */
(function () {
  "use strict";
  var P = window.PULSO, d = document;
  var params = new URLSearchParams(location.search);
  var estado = {
    texto: params.get("q") || "",
    categoria: params.get("cat") || "",
    duracion: "",
    orden: "recientes",
    soloSuscripciones: false,
    noVistos: false
  };

  P.iniciar({ activo: "buscar", alCargar: arrancar });

  function arrancar() {
    pintarCategorias();
    if (estado.texto) P.recordarBusqueda(estado.texto);
    enganchar();
    buscar();
    pintarSugerencias();
  }

  function pintarCategorias() {
    var cont = P.qs("#chips-categorias");
    cont.innerHTML = '<button class="chip" data-cat="" aria-pressed="' + (!estado.categoria) + '">Todos</button>';
    P.catalogo.categorias.forEach(function (c) {
      cont.innerHTML += '<button class="chip" data-cat="' + c.slug + '" aria-pressed="' + (estado.categoria === c.slug) + '"><span class="puntito" style="background:' + P.colorDe(c.color) + '"></span>' + P.esc(c.nombre) + "</button>";
    });
    P.qsa("[data-cat]", cont).forEach(function (b) {
      b.addEventListener("click", function () {
        estado.categoria = b.dataset.cat;
        P.qsa("[data-cat]", cont).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        buscar();
      });
    });
  }

  function enganchar() {
    P.qsa("[data-dur]").forEach(function (b) {
      b.addEventListener("click", function () {
        estado.duracion = b.dataset.dur;
        P.qsa("[data-dur]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        buscar();
      });
    });
    P.qsa("[data-ord]").forEach(function (b) {
      b.addEventListener("click", function () {
        estado.orden = b.dataset.ord;
        P.qsa("[data-ord]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        buscar();
      });
    });
    P.qsa("[data-extra]").forEach(function (b) {
      b.addEventListener("click", function () {
        var n = b.getAttribute("aria-pressed") !== "true";
        b.setAttribute("aria-pressed", String(n));
        if (b.dataset.extra === "suscripciones") estado.soloSuscripciones = n;
        if (b.dataset.extra === "no-vistos") estado.noVistos = n;
        buscar();
      });
    });
    P.qs("#limpiar").addEventListener("click", function () {
      estado = { texto: "", categoria: "", duracion: "", orden: "recientes", soloSuscripciones: false, noVistos: false };
      history.replaceState({}, "", "buscar.html");
      P.qsa("[data-dur],[data-ord],[data-extra],[data-cat]").forEach(function (x) {
        x.setAttribute("aria-pressed", "false");
      });
      P.qs('[data-dur=""]').setAttribute("aria-pressed", "true");
      P.qs('[data-ord="recientes"]').setAttribute("aria-pressed", "true");
      P.qs('[data-cat=""]').setAttribute("aria-pressed", "true");
      buscar();
    });
  }

  function buscar() {
    var f = {
      categoria: estado.categoria, duracion: estado.duracion, texto: estado.texto,
      orden: estado.orden, soloSuscripciones: estado.soloSuscripciones, incluirVistos: !estado.noVistos
    };
    var lista = P.feed(f);
    var titulo = P.qs("#titulo-resultados");
    var resumen = P.qs("#resumen");
    if (estado.texto) titulo.innerHTML = "Resultados para <span>«" + P.esc(estado.texto) + "»</span>";
    else if (estado.categoria) titulo.textContent = P.categoriaDe(estado.categoria).nombre;
    else titulo.textContent = "Todo el catálogo";

    var cont = P.qs("#lista-resultados");
    cont.className = "pila";
    cont.dataset.vacio = "Ni un resultado con esos filtros. Prueba a quitar el tema o la duración.";

    if (!lista.length) {
      cont.innerHTML = '<div class="vacio"><div class="icono-grande">◍</div><h3>Ni un resultado</h3><p>No hay coincidencias con esos filtros. Pulso no rellena los huecos con vídeos parecidos: si no hay, no hay.</p></div>';
      resumen.innerHTML = "";
      return;
    }
    resumen.innerHTML = "<b>" + lista.length + "</b> resultado" + (lista.length === 1 ? "" : "s") + " · " +
      (estado.categoria ? "tema: <b>" + P.esc(P.categoriaDe(estado.categoria).nombre) + "</b> · " : "") +
      "orden: <b>" + ({ recientes: "más reciente", antiguos: "más antiguo", cortos: "duración ↑", largos: "duración ↓", alfabetico: "A–Z", "menos-vistos": "menos vistas" }[estado.orden]) + "</b>" +
      (estado.texto ? " · buscando en título, descripción, canal y etiquetas" : "");

    cont.innerHTML = "";
    var canalesVistos = {};
    lista.forEach(function (v) {
      if (!canalesVistos[v.canal]) {
        canalesVistos[v.canal] = true;
      }
      cont.appendChild(P.fila(v));
    });
    if (canalesVistos && !estado.texto) {
      var canales = Object.keys(canalesVistos).map(function (h) { return P.catalogo.canales[h]; }).filter(Boolean);
      var cinta = P.ce("div", { clase: "cinta", style: "margin-top:12px" });
      cinta.innerHTML = "<span><b>" + canales.length + "</b> canales en estos resultados.</span>";
      canales.slice(0, 4).forEach(function (c) {
        var a = P.ce("a", { clase: "chip", href: P.urlCanal(c.handle), html: '<img src="' + P.esc(c.avatar) + '" width="18" height="18" style="border-radius:50%" alt="">' + P.esc(c.nombre) });
        cinta.appendChild(a);
      });
      cont.appendChild(cinta);
    }
  }

  function pintarSugerencias() {
    var cont = P.qs("#sugerencias-busqueda");
    var recientes = P.leer("busquedas", []);
    var favoritas = P.ajustes().categoriasFavoritas || [];
    var html = "";
    if (recientes.length) {
      html += '<div class="titulo-seccion" style="margin-top:24px"><h2 style="font-size:16px">Tus últimas búsquedas</h2>' +
        '<button class="btn chico fantasma" id="borrar-busquedas" style="margin-left:auto">Borrar</button></div>' +
        '<div class="chips">' + recientes.map(function (q) { return '<a class="chip" href="' + P.urlBuscar(q) + '">' + P.ico("buscar") + P.esc(q) + "</a>"; }).join("") + "</div>";
    }
    html += '<div class="titulo-seccion" style="margin-top:34px"><h2 style="font-size:16px">Atajos</h2></div><div class="chips">' +
      [["más de 40 min", "largo"], ["electrónica", "seis-voltios"], ["cocina lenta", "lento"], ["aprender", "aprender"]]
        .map(function (x) { return '<a class="chip" href="' + P.urlBuscar(x[0]) + '">' + P.esc(x[0]) + "</a>"; }).join("") +
      "</div>";
    cont.innerHTML = html;
    var b = P.qs("#borrar-busquedas");
    if (b) b.addEventListener("click", function () { P.escribir("busquedas", []); pintarSugerencias(); P.aviso("Búsquedas borradas."); });
  }
})();
