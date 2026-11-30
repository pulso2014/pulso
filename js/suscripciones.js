/* PULSO · suscripciones.js
   La lista que ES tu feed. Sin canales añadidos a la fuerza. */
(function () {
  "use strict";
  var P = window.PULSO;
  P.iniciar({ activo: "suscripciones", alCargar: arrancar });

  function arrancar() {
    pintar();
  }

  function filaCanal(c, sigue) {
    var videos = P.catalogo.videos.filter(function (v) { return v.canal === c.handle; });
    var ultimo = videos.sort(function (a, b) { return b.fecha - a.fecha; })[0];
    var cat = P.categoriaDe(c.categoria);
    var el = P.ce("div", { clase: "fila-suscripcion" });
    el.innerHTML =
      '<a href="' + P.urlCanal(c.handle) + '"><img class="av-s" src="' + P.esc(c.avatar) + '" alt=""></a>' +
      '<div class="txt"><a href="' + P.urlCanal(c.handle) + '"><h3>' + P.esc(c.nombre) + "</h3></a>" +
        '<div class="sub"><span class="puntito" style="background:' + P.colorDe(cat.color) + '"></span>' + P.esc(cat.nombre) +
        " · " + P.fmt(c.suscritos) + " seguidores · " + videos.length + " vídeos</div>" +
        '<p class="bio">' + P.esc(c.bio) + "</p>" +
        (ultimo ? '<p class="ultimo">Último: <a href="' + P.urlVideo(ultimo.id) + '">' + P.esc(ultimo.titulo) + "</a> · " + P.hace(ultimo.fecha) + "</p>" : "") +
      "</div>" +
      '<div class="btns">' +
        '<button class="btn ' + (sigue ? "activo" : "primario") + '" data-accion="seguir">' + P.ico(sigue ? "check" : "mas") + "<span>" + (sigue ? "Siguiendo" : "Seguir") + "</span></button>" +
        (sigue ? '<button class="btn fantasma" data-accion="notificar" aria-label="Avisarme de novedades" title="Avisarme de novedades">' + P.ico("campana") + "</button>" : "") +
      "</div>";
    var campana = P.qs('[data-accion="notificar"]', el);
    if (campana) campana.addEventListener("click", function () {
      campana.classList.toggle("activo");
      P.aviso(campana.classList.contains("activo") ? "Te avisaremos cuando " + c.nombre + " publique. Un aviso, no cinco." : "Ya no te avisamos de " + c.nombre + ".");
    });
    P.qs('[data-accion="seguir"]', el).addEventListener("click", function () {
      var n = P.suscribir(c.handle);
      P.aviso(n ? "Sigues a " + c.nombre + "." : "Has dejado de seguir a " + c.nombre + ".", n ? "ok" : "");
      pintar();
    });
    return el;
  }

  function pintar() {
    var subs = P.suscripciones();
    var cont = P.qs("#lista-subs"), sug = P.qs("#lista-sugeridos");
    P.qs("#contador-subs").textContent = subs.length + (subs.length === 1 ? " canal" : " canales");

    if (!subs.length) {
      cont.innerHTML = '<div class="vacio"><div class="icono-grande">◍</div><h3>No sigues a nadie</h3><p>Tu feed está vacío porque tú lo has decidido. Elige abajo algún canal del catálogo y empieza por ahí.</p></div>';
    } else {
      cont.innerHTML = "";
      subs.forEach(function (h) {
        var c = P.catalogo.canales[h];
        if (!c) return;
        cont.appendChild(filaCanal(c, true));
      });
    }

    var resto = Object.keys(P.catalogo.canales).filter(function (h) { return subs.indexOf(h) < 0; });
    if (!resto.length) { sug.innerHTML = '<div class="cinta"><span>Ya sigues a todos los canales del catálogo. No queda nada que venderte aquí.</span></div>'; return; }
    sug.innerHTML = "";
    resto.forEach(function (h) { sug.appendChild(filaCanal(P.catalogo.canales[h], false)); });
  }
})();
