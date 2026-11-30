/* PULSO · inicio.js
   Pinta el inicio: heroe fijo + tres vistas + temas.
   Sin puntuaciones, sin "para ti", sin cargar más al hacer scroll. */
(function () {
  "use strict";
  var P = window.PULSO, d = document;
  var estado = { vista: "todo", filtro: { categoria: "", duracion: "", texto: "", orden: "recientes", soloSuscripciones: null, incluirVistos: true } };

  P.iniciar({ activo: "inicio", alCargar: arrancar });

  function arrancar() {
    P.pintarFiltros("#filtros-inicio", { filtro: estado.filtro, alCambiar: pintarTodo });

    P.qsa("[data-vista]").forEach(function (b) {
      b.addEventListener("click", function () {
        P.qsa("[data-vista]").forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
        estado.vista = b.dataset.vista;
        pintarTodo();
      });
    });

    P.qs("#orden-inicio").value = P.ajustes().ordenFeed;
    P.qs("#orden-inicio").addEventListener("change", function (e) {
      estado.filtro.orden = e.target.value;
      P.guardarAjustes({ ordenFeed: e.target.value });
      pintarTodo();
    });

    if (P.ajustes().feedSoloSuscripciones) {
      var p = P.qs('[data-vista="tarima"]');
      if (p) { estado.vista = "tarima"; p.setAttribute("aria-selected", "true"); P.qs('[data-vista="todo"]').setAttribute("aria-selected", "false"); }
    }

    pintarTodo();
    pintarTarima();
    pintarTemas();
    pintarBotonCargar();
  }

  function pintarTodo() {
    var videos;
    estado.filtro.orden = P.qs("#orden-inicio").value || "recientes";
    if (estado.vista === "tarima") {
      estado.filtro.soloSuscripciones = true;
      videos = P.feed(estado.filtro);
    } else if (estado.vista === "nuevo") {
      estado.filtro.soloSuscripciones = null;
      var limite = Date.now() - 7 * 86400000;
      videos = P.feed(estado.filtro).filter(function (v) { return v.fecha >= limite; });
    } else {
      estado.filtro.soloSuscripciones = null;
      videos = P.feed(estado.filtro);
    }
    P.rellenar("#rejilla-inicio", videos);
    var cont = P.qs("#rejilla-inicio");
    cont.dataset.vacio = estado.vista === "tarima"
      ? "No sigues a nadie todavía. Entra en un canal y pulsa Seguir; entonces aparecerá aquí."
      : "Prueba a quitar algún filtro de arriba.";
  }

  function pintarTarima() {
    var lista = P.feedSuscripciones().slice(0, 6);
    P.rellenar("#rejilla-tarima", lista, "compacta");
    P.qs("#rejilla-tarima").dataset.vacio = "Todavía no sigues a ningún canal. Busca uno que te interese y pulsa Seguir.";
  }

  function pintarTemas() {
    var favoritas = P.ajustes().categoriasFavoritas || [];
    var cont = P.qs("#temas");
    cont.innerHTML = "";
    P.catalogo.categorias.forEach(function (c) {
      var vids = P.catalogo.videos.filter(function (v) { return v.categoria === c.slug; });
      var el = P.ce("article", { clase: "tema-tarjeta", style: "--acento:" + P.colorDe(c.color) });
      el.innerHTML =
        '<div class="cab"><span class="puntito"></span><h3>' + P.esc(c.nombre) + "</h3></div>" +
        "<p>" + P.esc(c.desc) + "</p>" +
        '<div class="pie-tema"><b>' + vids.length + " vídeos</b><span>·</span><span>" + (vids.length ? P.hace(Math.max.apply(null, vids.map(function (v) { return v.fecha; }))) : "vacío") + "</span>" +
        '<button class="estrella" aria-pressed="' + (favoritas.indexOf(c.slug) > -1) + '" aria-label="Marcar ' + P.esc(c.nombre) + ' como tema que te interesa">' + P.ico("rayo") + "</button></div>";
      P.qs(".estrella", el).addEventListener("click", function (e) {
        e.stopPropagation();
        var favoritas2 = (P.ajustes().categoriasFavoritas || []).slice();
        var i = favoritas2.indexOf(c.slug);
        if (i > -1) favoritas2.splice(i, 1); else favoritas2.unshift(c.slug);
        P.guardarAjustes({ categoriasFavoritas: favoritas2 });
        this.setAttribute("aria-pressed", String(i === -1));
        P.aviso(i === -1 ? "«" + c.nombre + "» marcado como tema tuyo." : "«" + c.nombre + "» quitado de tus temas.", "ok");
      });
      P.qs(".cab", el).parentElement.addEventListener("click", function (e) {
        if (e.target.closest(".estrella")) return;
        location.href = "buscar.html?cat=" + c.slug;
      });
      cont.appendChild(el);
    });
  }

  function pintarBotonCargar() {
    var pie = P.ce("div", { clase: "cinta", style: "margin-top:6px", html:
      "<span><b>Aquí se acaba la página.</b> No hay scroll infinito ni «cargar más» automático: si quieres ver otra cosa, la buscas.</span>" +
      '<a class="btn chico" href="buscar.html">' + P.ico("buscar") + "Ir a la búsqueda</a>" });
    var rejilla = P.qs("#rejilla-inicio");
    if (rejilla && rejilla.parentElement) rejilla.parentElement.insertBefore(pie, rejilla.nextSibling);
  }
})();
