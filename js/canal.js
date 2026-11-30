/* PULSO · canal.js
   Cabecera del canal, pestañas (vídeos, sobre, cifras) y suscripción. */
(function () {
  "use strict";
  var P = window.PULSO, d = document;
  var handle = new URLSearchParams(location.search).get("c") || "taller-norte";

  P.iniciar({ activo: "", alCargar: arrancar });

  function arrancar() {
    var c = P.catalogo.canales[handle];
    if (!c) { sinCanal(); return; }
    d.title = c.nombre + " · Pulso";
    pintar(c);
  }

  function sinCanal() {
    P.qs("#principal").innerHTML =
      '<div class="vacio"><div class="icono-grande">◍</div><h3>Este canal no existe</h3>' +
      "<p>Puede que el enlace esté mal. Si buscabas tu propio canal, todavía no has creado uno: se hace desde el Estudio.</p>" +
      '<a class="btn primario" href="estudio.html">Ir al Estudio</a></div>';
  }

  function pintar(c) {
    var videos = P.catalogo.videos.filter(function (v) { return v.canal === handle; }).sort(function (a, b) { return b.fecha - a.fecha; });
    var cat = P.categoriaDe(c.categoria);
    var suscrito = P.suscrito(handle);
    var total = videos.reduce(function (s, v) { return s + v.reproducciones; }, 0);
    var temas = {};
    videos.forEach(function (v) { temas[v.categoria] = (temas[v.categoria] || 0) + 1; });

    var html =
      '<div class="banner-canal"><img src="' + P.esc(c.banner) + '" alt=""></div>' +
      '<div class="cabecera-canal">' +
        '<img class="av" src="' + P.esc(c.avatar) + '" alt="Retrato de ' + P.esc(c.nombre) + '">' +
        '<div class="quien">' +
          "<h1>" + P.esc(c.nombre) + "</h1>" +
          '<div class="handle">@' + P.esc(c.handle) + " · " + P.esc(cat.nombre) + "</div>" +
          '<p class="bio">' + P.esc(c.bio) + "</p>" +
          '<div class="numeros">' +
            "<span><b>" + P.fmt(c.suscritos) + "</b> seguidores</span>" +
            "<span><b>" + videos.length + "</b> vídeos</span>" +
            "<span><b>" + P.fmt(total) + "</b> reproducciones</span>" +
            "<span>Publica desde <b>" + c.desde + "</b></span>" +
          "</div>" +
        "</div>" +
        '<div class="botones">' +
          '<button class="btn ' + (suscrito ? "activo" : "primario") + ' grande" id="btn-seguir-canal">' + P.ico(suscrito ? "check" : "mas") + "<span>" + (suscrito ? "Siguiendo" : "Seguir") + "</span></button>" +
          '<button class="btn" id="btn-compartir-canal" aria-label="Compartir canal">' + P.ico("compartir") + "</button>" +
        "</div>" +
      "</div>" +
      '<div class="pestanas-canal" role="tablist">' +
        '<button role="tab" data-tab="videos" aria-selected="true">Vídeos</button>' +
        '<button role="tab" data-tab="populares" aria-selected="false">Por duración</button>' +
        '<button role="tab" data-tab="sobre" aria-selected="false">Sobre el canal</button>' +
      "</div>" +
      '<div id="zona-canal"></div>';

    P.qs("#principal").innerHTML = html;

    P.qs("#btn-seguir-canal").addEventListener("click", function () {
      var n = P.suscribir(handle);
      this.classList.toggle("primario", n);
      this.classList.toggle("activo", !n);
      this.innerHTML = P.ico(n ? "check" : "mas") + "<span>" + (n ? "Siguiendo" : "Seguir") + "</span>";
      P.aviso(n ? "Sigues a " + c.nombre + "." : "Has dejado de seguir a " + c.nombre + ".", n ? "ok" : "");
    });
    P.qs("#btn-compartir-canal").addEventListener("click", function () { P.copiar(location.href); });

    function zona(tab) {
      var z = P.qs("#zona-canal");
      if (tab === "videos") {
        P.rellenar(z, videos);
        z.className = "rejilla";
        z.dataset.vacio = "Este canal todavía no ha publicado nada.";
      } else if (tab === "populares") {
        z.className = "pila";
        P.rellenar(z, videos.slice().sort(function (a, b) { return (a.duracion || 0) - (b.duracion || 0); }), "filas");
      } else {
        z.className = "";
        z.innerHTML =
          '<div class="columnas-dos" style="padding-bottom:60px">' +
            '<div class="tarjeta-form"><h2 style="font-size:18px;margin-bottom:12px">Sobre ' + P.esc(c.nombre) + "</h2>" +
              '<p style="color:var(--txt2);font-size:14px;line-height:1.7">' + P.esc(c.bio) + "</p>" +
              '<div class="dato-duro"><span>Tema principal</span><b>' + P.esc(cat.nombre) + "</b></div>" +
              '<div class="dato-duro"><span>Vídeos publicados</span><b>' + videos.length + "</b></div>" +
              '<div class="dato-duro"><span>Último vídeo</span><b>' + (videos[0] ? P.fechaLarga(videos[0].fecha) : "—") + "</b></div>" +
              '<div class="dato-duro"><span>Duración media</span><b>' + (videos.length ? P.duracion(videos.reduce(function (s, v) { return s + (v.duracion || 0); }, 0) / videos.length) : "—") + "</b></div>" +
              '<div class="dato-duro"><span>En Pulso desde</span><b>' + c.desde + "</b></div>" +
              '<div class="aviso lima" style="margin-top:18px"><div>Este canal no recibe dinero de anuncios porque no hay anuncios. Si quieres apoyarlo, escríbele: el enlace está en su descripción.</div></div>' +
            "</div>" +
            '<div class="pila">' +
              '<div class="tarjeta-lateral"><h3>Temas que toca</h3>' +
                Object.keys(temas).map(function (k) {
                  var cc = P.categoriaDe(k);
                  return '<a class="fila-mini" href="buscar.html?cat=' + k + '"><span class="puntito" style="width:9px;height:9px;border-radius:3px;background:' + P.colorDe(cc.color) + '"></span>' + P.esc(cc.nombre) + '<span class="n">' + temas[k] + "</span></a>";
                }).join("") +
              "</div>" +
              '<div class="tarjeta-lateral"><h3>Sin sorpresas</h3><p>Ni colaboraciones pagadas, ni enlaces de afiliado en la descripción. Si algún día hay algo así, se marca en el propio vídeo y no se puede ocultar.</p></div>' +
            "</div>" +
          "</div>";
      }
    }
    zona("videos");
    P.qsa("[data-tab]", P.qs(".pestanas-canal")).forEach(function (b) {
      b.addEventListener("click", function () {
        P.qsa("[data-tab]", P.qs(".pestanas-canal")).forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
        zona(b.dataset.tab);
      });
    });
  }
})();
