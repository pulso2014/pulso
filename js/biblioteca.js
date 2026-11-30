/* PULSO · biblioteca.js */
(function () {
  "use strict";
  var P = window.PULSO;
  var tab = "guardados";
  P.iniciar({ activo: "biblioteca", alCargar: arrancar });

  function arrancar() {
    P.qsa("[data-tab]").forEach(function (b) {
      b.addEventListener("click", function () {
        tab = b.dataset.tab;
        P.qsa("[data-tab]").forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
        pintar();
      });
    });
    pintar();
  }

  function pintar() {
    var ids, destino = P.qs("#lista-biblioteca");
    if (tab === "guardados") ids = P.guardados();
    else if (tab === "megusta") ids = P.meGusta();
    else {
      var h = P.historial().filter(function (x) { return x.progreso > 2 && x.progreso < 98; });
      var videos = h.map(function (x) { return P.catalogo.videos.filter(function (v) { return v.id === x.id; })[0]; }).filter(Boolean);
      P.rellenar(destino, videos);
      destino.dataset.vacio = "No tienes nada a medias. Todo lo que empiezas lo terminas (o lo abandonas del todo).";
      if (!videos.length) destino.innerHTML = '<div class="vacio" style="grid-column:1/-1"><div class="icono-grande">◍</div><h3>Nada a medias</h3><p>Aquí aparecen los vídeos que dejaste empezados.</p></div>';
      return;
    }
    var lista = ids.map(function (id) { return P.catalogo.videos.filter(function (v) { return v.id === id; })[0]; }).filter(Boolean);
    if (!lista.length) {
      destino.innerHTML = '<div class="vacio" style="grid-column:1/-1"><div class="icono-grande">◍</div><h3>' +
        (tab === "guardados" ? "Tu biblioteca está vacía" : "No has dado «me gusta» a nada") + "</h3><p>" +
        (tab === "guardados" ? "Guarda algo y lo encontrarás aquí, sin que nadie más lo sepa." : "Los «me gusta» son privados y no alimentan ningún sistema de recomendación.") +
        '</p><a class="btn primario" href="index.html">Ver el inicio</a></div>';
      return;
    }
    destino.innerHTML = "";
    lista.forEach(function (v) { destino.appendChild(P.tarjeta(v)); });
  }
})();
