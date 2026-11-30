/* PULSO · historial.js */
(function () {
  "use strict";
  var P = window.PULSO;
  P.iniciar({ activo: "historial", alCargar: arrancar });

  function arrancar() {
    pintar();
    P.qs("#vaciar-historial").addEventListener("click", function () {
      P.modal({
        titulo: "¿Borrar el historial?",
        sub: "Se borra la lista de lo que has visto y el progreso de cada vídeo. No hay copia en ningún servidor.",
        acciones: [{ texto: "Cancelar" }, { texto: "Borrar", tipo: "peligro", alPulsar: function () { P.borrarHistorial(); pintar(); P.aviso("Historial borrado.", "ok"); } }]
      });
    });
  }

  function pintar() {
    var h = P.historial();
    var cont = P.qs("#lista-historial");
    if (!h.length) {
      cont.innerHTML = '<div class="vacio"><div class="icono-grande">◍</div><h3>Nada visto todavía</h3><p>Cuando veas algo, aparecerá aquí. Y cuando quieras, lo borras.</p><a class="btn primario" href="index.html">Ver el inicio</a></div>';
      return;
    }
    cont.innerHTML = "";
    var dias = {};
    h.forEach(function (x) {
      var v = P.catalogo.videos.filter(function (vv) { return vv.id === x.id; })[0];
      if (!v) return;
      var clave = new Date(x.ms).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
      dias[clave] = dias[clave] || [];
      dias[clave].push({ v: v, registro: x });
    });
    Object.keys(dias).forEach(function (dia) {
      var t = P.ce("div", { clase: "titulo-seccion", style: "margin:26px 0 12px", html: '<h2 style="font-size:16px;text-transform:capitalize">' + P.esc(dia) + "</h2>" });
      cont.appendChild(t);
      dias[dia].forEach(function (o) {
        var fila = P.fila(o.v);
        if (o.registro.progreso > 1 && o.registro.progreso < 98) {
          P.qs(".mina", fila).insertAdjacentHTML("beforeend", '<div class="barra-visto"><i style="width:' + o.registro.progreso + '%"></i></div>');
        }
        var quitar = P.ce("button", { clase: "btn chico fantasma", html: P.ico("x"), "aria-label": "Quitar del historial" });
        quitar.addEventListener("click", function () {
          var nh = P.historial().filter(function (x) { return x.id !== o.v.id; });
          P.escribir("historial", nh);
          var vi = P.vistos(); delete vi[o.v.id]; P.escribir("vistos", vi);
          pintar();
        });
        P.qs(".acciones-fila", fila).appendChild(quitar);
        cont.appendChild(fila);
      });
    });
  }
})();
