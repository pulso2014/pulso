/* PULSO · cuenta.js */
(function () {
  "use strict";
  var P = window.PULSO;
  P.iniciar({ activo: "cuenta", alCargar: arrancar });

  var COLORES = ["lima", "coral", "azul", "violeta", "rosa", "ambar", "menta", "hielo"];

  function arrancar() {
    var u = P.usuario(), a = P.ajustes();
    P.qs("#av-cuenta").src = u.avatar;
    P.qs(".datos-id b").textContent = u.nombre;
    P.qs(".datos-id span").textContent = "@" + u.handle;
    P.qs("#sw-subs").setAttribute("aria-checked", String(!!a.feedSoloSuscripciones));
    P.qs("#sw-auto").setAttribute("aria-checked", String(!!a.autoplay));
    P.qs("#sw-mov").setAttribute("aria-checked", String(!!a.reducirMovimiento));

    [["#sw-subs", "feedSoloSuscripciones", "feed" ], ["#sw-auto", "autoplay", "autoplay"], ["#sw-mov", "reducirMovimiento", "movimiento"]].forEach(function (t) {
      P.qs(t[0]).addEventListener("click", function () {
        var n = this.getAttribute("aria-checked") !== "true";
        this.setAttribute("aria-checked", String(n));
        var c = {}; c[t[1]] = n; P.guardarAjustes(c);
        P.aviso(t[2] === "movimiento" ? (n ? "Animaciones desactivadas." : "Animaciones activadas.") :
          t[2] === "autoplay" ? (n ? "Se reproducirá el siguiente al terminar." : "No se reproducirá nada más al terminar.") :
          (n ? "El inicio solo mostrará tus suscripciones." : "El inicio vuelve a mostrar todo."));
      });
    });

    var pal = P.qs("#paleta");
    COLORES.forEach(function (col) {
      var b = P.ce("button", { style: "background:" + P.colorDe(col), "aria-label": "Color " + col, "aria-pressed": String(u.color === col) });
      b.addEventListener("click", function () {
        P.guardarUsuario({ color: col });
        P.qsa("#paleta button").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", "true");
        P.aviso("Color guardado. Solo cambia tu ficha de aquí.");
      });
      pal.appendChild(b);
    });

    P.qs("#d-subs").textContent = P.suscripciones().length;
    P.qs("#d-vistos").textContent = Object.keys(P.vistos()).length;
    P.qs("#d-likes").textContent = P.meGusta().length;
    P.qs("#d-busq").textContent = P.leer("busquedas", []).length;
    var propios = JSON.parse(localStorage.getItem("pulso:borradores") || "[]");
    P.qs("#d-mios").textContent = P.catalogo.videos.filter(function (v) { return v.canal === u.handle; }).length;
    P.qs("#d-borradores").textContent = propios.length;

    P.qs("#cambiar-datos").addEventListener("click", editar);
    P.qs("#exportar").addEventListener("click", exportar);
    P.qs("#borrar").addEventListener("click", borrar);
  }

  function editar() {
    var u = P.usuario();
    var m = P.modal({
      titulo: "Editar tu ficha",
      sub: "Nombre y descripción. Nada de foto subida: el avatar se genera con tu color.",
      html:
        '<div class="campo-form"><label for="e-nombre">Nombre</label><input class="entrada" id="e-nombre" maxlength="40" value="' + P.esc(u.nombre) + '"></div>' +
        '<div class="campo-form"><label for="e-handle">Usuario</label><input class="entrada" id="e-handle" maxlength="24" value="' + P.esc(u.handle) + '"><span class="ayuda">Sin espacios. Se usa en la URL de tu canal.</span></div>' +
        '<div class="campo-form"><label for="e-bio">Descripción</label><textarea class="area" id="e-bio" maxlength="200">' + P.esc(u.bio) + "</textarea></div>",
      acciones: [{ texto: "Cancelar" }, {
        texto: "Guardar", tipo: "primario", alPulsar: function (caja) {
          var nombre = P.qs("#e-nombre", caja).value.trim() || u.nombre;
          var handle = P.slug(P.qs("#e-handle", caja).value || u.handle);
          var bio = P.qs("#e-bio", caja).value.trim();
          P.guardarUsuario({ nombre: nombre, handle: handle, bio: bio });
          P.qs(".datos-id b").textContent = nombre;
          P.qs(".datos-id span").textContent = "@" + handle;
          P.aviso("Guardado.", "ok");
        }
      }]
    });
  }

  function exportar() {
    var todo = {};
    try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf("pulso:") === 0) todo[k] = JSON.parse(localStorage.getItem(k)); }); } catch (e) {}
    var blob = new Blob([JSON.stringify(todo, null, 2)], { type: "application/json" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "pulso-mis-datos.json"; a.click();
    P.aviso("Descargado en JSON legible.", "ok");
  }

  function borrar() {
    P.modal({
      titulo: "¿Borrar todo lo tuyo?",
      sub: "Suscripciones, historial, guardados, borradores y ajustes. No hay copia en ningún sitio, así que no se puede deshacer.",
      acciones: [{ texto: "Mejor no" }, {
        texto: "Borrar todo", tipo: "peligro", alPulsar: function () {
          try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf("pulso:") === 0) localStorage.removeItem(k); }); } catch (e) {}
          P.aviso("Borrado.");
          setTimeout(function () { location.reload(); }, 600);
        }
      }]
    });
  }
})();
