/* PULSO · ver.js
   Un vídeo: reproductor, datos honestos, comentarios y una cola ORDENADA POR FECHA. */
(function () {
  "use strict";
  var P = window.PULSO, d = document;
  var id = new URLSearchParams(location.search).get("v");
  var video = null;

  P.iniciar({ activo: "", alCargar: arrancar });

  function arrancar() {
    video = P.catalogo.videos.filter(function (v) { return v.id === id; })[0];
    if (!video) { noEncontrado(); return; }
    d.title = video.titulo + " · Pulso";
    pintar();
    cargarComentarios();
    pintarCola();
    P.registrarVisto(video, P.progresoDe(video.id), P.progresoDe(video.id) / 100 * video.duracion);
  }

  function noEncontrado() {
    P.qs("#principal").innerHTML = '<div class="vacio"><div class="icono-grande">◍</div><h3>Ese vídeo no existe (o se fue)</h3><p>Puede que el enlace esté mal escrito. Los vídeos de Pulso no desaparecen solos: si falta, es que nunca estuvo.</p><a class="btn primario" href="index.html">Volver al inicio</a></div>';
  }

  function pintar() {
    var c = P.catalogo.canales[video.canal];
    var cat = P.categoriaDe(video.categoria);
    var gusta = P.meGusta().indexOf(video.id) > -1;
    var guardado = P.guardados().indexOf(video.id) > -1;
    var suscrito = P.suscrito(video.canal);

    var html =
      '<div class="reproductor-caja" id="caja-video">' +
        '<video id="video" controls playsinline preload="metadata" poster="' + P.esc(video.miniatura) + '"></video>' +
        '<div class="cartel-demo" id="cartel-demo">' +
          '<div class="interior">' +
            "<b>Este es un vídeo de demostración</b>" +
            "<p>La maqueta no trae archivo de vídeo para no pesar 300 MB. Coloca un <code>.mp4</code> en <code>medios/videos/" + P.esc(video.id) + ".mp4</code> y se reproduce aquí automáticamente.</p>" +
            '<button class="btn primario" id="probar-muestra">Probar el reproductor</button>' +
          "</div>" +
        "</div>" +
      "</div>" +
      '<h1 class="video-titulo">' + P.esc(video.titulo) + "</h1>" +
      '<div class="fila-canal">' +
        '<a href="' + P.urlCanal(video.canal) + '"><img class="av" src="' + P.esc(c.avatar) + '" alt=""></a>' +
        '<div class="quien"><a href="' + P.urlCanal(video.canal) + '"><b>' + P.esc(c.nombre) + "</b></a><span>" + P.fmt(c.suscritos) + " seguidores · " + P.esc(cat.nombre) + "</span></div>" +
        '<button class="btn ' + (suscrito ? "activo" : "primario") + '" id="btn-seguir">' + P.ico(suscrito ? "check" : "mas") + "<span>" + (suscrito ? "Siguiendo" : "Seguir") + "</span></button>" +
        '<div class="acciones-video">' +
          '<button class="btn ' + (gusta ? "activo" : "") + '" id="btn-gusta">' + P.ico("corazon") + "<span>" + P.fmt(video.meGusta || 0) + "</span></button>" +
          '<button class="btn ' + (guardado ? "activo" : "") + '" id="btn-guardar">' + P.ico("lista") + "<span>Guardar</span></button>" +
          '<button class="btn" id="btn-compartir">' + P.ico("compartir") + "<span>Compartir</span></button>" +
          '<button class="btn" id="btn-mas">' + P.ico("mas") + "</button>" +
        "</div>" +
      "</div>" +
      '<div class="descripcion" id="descripcion">' +
        '<div class="datos"><span><b>' + P.fmt(video.reproducciones) + "</b> reproducciones</span><span>" + P.hace(video.fecha) + "</span><span>" + P.duracion(video.duracion) + '</span><span class="etiqueta-chip">' + P.esc(cat.nombre) + "</span></div>" +
        '<div class="texto">' + P.esc(video.descripcion) + "</div>" +
        '<button class="mas" id="btn-mas-texto">Mostrar más</button>' +
        '<div class="chips-video">' + (video.etiquetas || []).map(function (t) { return '<a href="' + P.urlBuscar(t) + '">#' + P.esc(t) + "</a>"; }).join("") + "</div>" +
      "</div>" +
      '<div class="aviso" style="margin-top:18px"><div><b>Abajo no hay «recomendados para ti».</b> La lista de la derecha son los vídeos más recientes de este mismo canal y, después, de su tema. En ese orden exacto: fecha y nada más.</div></div>' +
      '<section class="comentarios" id="comentarios">' +
        '<h2>Comentarios <span id="num-comentarios">0</span></h2>' +
        '<div id="lista-comentarios"></div>' +
      "</section>";
    P.qs("#principal").innerHTML = html;

    P.qs("#btn-seguir").addEventListener("click", function () {
      var n = P.suscribir(video.canal);
      this.classList.toggle("primario", n);
      this.classList.toggle("activo", !n);
      this.innerHTML = P.ico(n ? "check" : "mas") + "<span>" + (n ? "Siguiendo" : "Seguir") + "</span>";
      P.aviso(n ? "Sigues a " + c.nombre + ". Sus vídeos nuevos saldrán en tu tarima." : "Has dejado de seguir a " + c.nombre + ".", n ? "ok" : "");
      P.pintarLateral("inicio");
    });
    P.qs("#btn-gusta").addEventListener("click", function () {
      var n = P.alternarMeGusta(video.id);
      this.classList.toggle("activo", n);
      P.aviso(n ? "Guardado en tus me gusta. Solo lo ves tú." : "Quitado de tus me gusta.");
    });
    P.qs("#btn-guardar").addEventListener("click", function () {
      var n = P.alternarGuardado(video.id);
      this.classList.toggle("activo", n);
      P.aviso(n ? "En tu biblioteca." : "Fuera de tu biblioteca.", n ? "ok" : "");
    });
    P.qs("#btn-compartir").addEventListener("click", function () {
      var url = location.href;
      if (navigator.share) { navigator.share({ title: video.titulo, url: url }).catch(function () {}); return; }
      P.copiar(url);
    });
    P.qs("#btn-mas").addEventListener("click", function () { P.menuVideo(video, this); });
    P.qs("#btn-mas-texto").addEventListener("click", function () {
      var dd = P.qs("#descripcion");
      dd.classList.toggle("abierta");
      this.textContent = dd.classList.contains("abierta") ? "Mostrar menos" : "Mostrar más";
    });

    var v = P.qs("#video");
    var cartel = P.qs("#cartel-demo");
    var ruta = "medios/videos/" + video.id + ".mp4";
    v.src = ruta;
    v.addEventListener("loadedmetadata", function () { cartel.classList.add("oculto"); });
    v.addEventListener("error", function () { cartel.classList.remove("oculto"); });
    P.qs("#probar-muestra").addEventListener("click", function () {
      P.aviso("Todavía no hay archivo en medios/videos/" + video.id + ".mp4. El reproductor funciona: solo le falta el vídeo.");
    });

    /* atajos de teclado del reproductor */
    d.addEventListener("keydown", function (e) {
      if (/input|textarea|select/i.test(d.activeElement.tagName)) return;
      if (e.key === "k") { e.preventDefault(); v.paused ? v.play().catch(function () {}) : v.pause(); }
      if (e.key === "m") { v.muted = !v.muted; }
      if (e.key === "j") { v.currentTime = Math.max(0, v.currentTime - 10); }
      if (e.key === "l") { v.currentTime = Math.min(v.duration || 0, v.currentTime + 10); }
      if (e.key === "f") { if (v.requestFullscreen) { v.requestFullscreen(); } }
    });

    /* guardar progreso sin mandarlo a ningún sitio */
    var ultimo = 0;
    v.addEventListener("timeupdate", function () {
      if (!v.duration) return;
      var ahora = Math.floor(v.currentTime);
      if (ahora === ultimo) return;
      ultimo = ahora;
      var pct = Math.min(100, (v.currentTime / v.duration) * 100);
      P.registrarVisto(video, pct, v.currentTime);
    });
    var pct = P.progresoDe(video.id);
    v.addEventListener("loadedmetadata", function () {
      if (pct > 2 && pct < 97) { cartel.classList.add("oculto"); v.currentTime = (pct / 100) * v.duration; }
    });
  }

  function cargarComentarios() {
    P.cargarJSON(P.pref + "datos/comentarios.json").then(function (datos) {
      var lista = (datos.comentarios && datos.comentarios[id]) || [];
      pintarComentarios(lista);
    }).catch(function () { pintarComentarios([]); });
  }

  function pintarComentarios(lista) {
    var cont = P.qs("#lista-comentarios");
    var u = P.usuario();
    P.qs("#num-comentarios").textContent = lista.length;
    var a = P.ajustes();
    var cerrados = a.comentariosAbiertos === false;
    cont.innerHTML = "";

    if (cerrados) {
      cont.innerHTML = '<div class="cinta"><span><b>El autor ha cerrado los comentarios</b> de este vídeo. Puedes seguir viéndolo y guardándolo.</span></div>';
      return;
    }

    var caja = P.ce("div", { clase: "form-comentario" });
    caja.innerHTML =
      '<img class="av" src="' + P.esc(u.avatar) + '" alt="">' +
      '<div class="campo"><textarea id="texto-comentario" placeholder="Escribe algo que aporte. Si no aporta, guárdalo para ti." maxlength="1200" rows="1"></textarea>' +
      '<div class="acciones" style="display:none"><button class="btn chico" id="cancelar-c">Cancelar</button><button class="btn chico primario" id="enviar-c">Comentar</button></div></div>';
    cont.appendChild(caja);
    var ta = P.qs("#texto-comentario", cont);
    var acc = P.qs(".acciones", caja);
    ta.addEventListener("focus", function () { acc.style.display = "flex"; ta.rows = 2; });
    ta.addEventListener("input", function () { ta.style.height = "auto"; ta.style.height = Math.max(26, ta.scrollHeight) + "px"; });
    P.qs("#cancelar-c", caja).addEventListener("click", function () { ta.value = ""; ta.blur(); acc.style.display = "none"; ta.rows = 1; });
    P.qs("#enviar-c", caja).addEventListener("click", function () {
      var texto = ta.value.trim();
      if (!texto) { P.aviso("Un comentario vacío no dice nada."); return; }
      var propios = JSON.parse(localStorage.getItem("pulso:comentariosMios") || "[]");
      propios.unshift({ id: video.id, autor: u.nombre, texto: texto, fecha: Date.now() });
      localStorage.setItem("pulso:comentariosMios", JSON.stringify(propios.slice(0, 200)));
      ta.value = ""; ta.rows = 1; acc.style.display = "none";
      P.aviso("Publicado en tu navegador. Esta maqueta no envía nada a ningún servidor.", "ok");
      cargarComentarios();
    });

    var propios = JSON.parse(localStorage.getItem("pulso:comentariosMios") || "[]").filter(function (c) { return c.id === id; });
    var todos = propios.map(function (c) { return { fecha: c.fecha, autor: c.autor, texto: c.texto, meGusta: 0, esAutor: false, propio: true }; })
      .concat(lista.map(function (c) { return Object.assign({}, c, { propio: false }); }))
      .sort(function (a, b) { return b.fecha - a.fecha; });

    P.qs("#num-comentarios").textContent = todos.length;

    if (!todos.length) {
      cont.appendChild(P.ce("div", { clase: "vacio", style: "padding:34px 10px", html: "<p style='margin:0'>Nadie ha comentado todavía. No hay bots: si está vacío, está vacío.</p>" }));
      return;
    }

    todos.forEach(function (c) {
      var canal = P.catalogo.canales[video.canal];
      var el = P.ce("div", { clase: "comentario" + (c.oculto ? " oculto-com" : "") });
      var av = c.propio ? P.usuario().avatar : P.esc(canal.avatar);
      el.innerHTML =
        '<img class="av" src="' + av + '" alt="">' +
        '<div class="cuerpo"><div class="autor">' + P.esc(c.autor) +
          (c.esAutor ? '<span class="autor-canal">autor</span>' : "") +
          '<span class="cuando">' + P.hace(c.fecha) + "</span></div>" +
        '<div class="texto">' + P.esc(c.texto) + "</div>" +
        '<div class="acciones"><button data-act="me">' + P.ico("corazon") + " " + (c.meGusta || 0) + "</button>" +
        "<button data-act=\"responder\">Responder</button>" +
        (c.propio ? '<button data-act="borrar">Borrar</button>' : "") + "</div></div>";
      P.qs('[data-act="me"]', el).addEventListener("click", function () {
        this.classList.toggle("activo");
        var n = parseInt(this.textContent.replace(/\D/g, "") || "0", 10);
        this.innerHTML = P.ico("corazon") + " " + (this.classList.contains("activo") ? n + 1 : Math.max(0, n - 1));
      });
      if (c.propio) P.qs('[data-act="borrar"]', el).addEventListener("click", function () {
        var p = JSON.parse(localStorage.getItem("pulso:comentariosMios") || "[]").filter(function (x) { return !(x.id === id && x.fecha === c.fecha); });
        localStorage.setItem("pulso:comentariosMios", JSON.stringify(p));
        cargarComentarios();
      });
      cont.appendChild(el);
    });
  }

  function pintarCola() {
    var cont = P.qs("#lateral-derecho");
    var mismoCanal = P.catalogo.videos.filter(function (v) { return v.canal === video.canal && v.id !== video.id; }).slice(0, 4);
    var mismoTema = P.catalogo.videos.filter(function (v) { return v.categoria === video.categoria && v.id !== video.id && v.canal !== video.canal; })
      .sort(function (a, b) { return b.fecha - a.fecha; }).slice(0, 6);
    var otroCanal = P.catalogo.videos.filter(function (v) { return P.suscrito(v.canal) && v.id !== video.id; })
      .sort(function (a, b) { return b.fecha - a.fecha; }).slice(0, 5);

    var html = "";
    var secciones = [["Del mismo canal", mismoCanal], ["Del mismo tema", mismoTema], ["De tus canales", otroCanal]];
    secciones.forEach(function (s) {
      if (!s[1].length) return;
      html += '<h2 style="margin-top:' + (html ? "22px" : "0") + '">' + s[0] + "</h2>" +
        '<p class="nota">' + (s[0] === "Del mismo tema" ? "Ordenados por fecha, no por lo que engancha." : "También por fecha.") + "</p>";
      s[1].forEach(function (v) {
        html += '<a class="item" href="' + P.urlVideo(v.id) + '"><div class="mina"><img src="' + P.esc(v.miniatura) + '" alt="" loading="lazy"><span class="duracion">' + P.duracion(v.duracion) + '</span></div>' +
          '<div class="meta"><div class="t">' + P.esc(v.titulo) + '</div><div class="c">' + P.esc(v.canalNombre) + " · " + P.hace(v.fecha) + "</div></div></a>";
      });
    });
    cont.innerHTML = html;
  }
})();
