/* PULSO · estudio.js
   Estudio de creador: panel, contenido, subida, comentarios y ajustes.
   Regla de la casa: ninguna métrica sirve para «optimizar el gancho».
   Se muestran números con nombre y se acabó. */
(function () {
  "use strict";
  var P = window.PULSO, d = document;
  var handle = "taller-norte";           /* el canal de la demo */
  var panel = "panel";
  var borradores = [];

  P.iniciar({ sinCabecera: true, sinPie: true, alCargar: arrancar });

  function arrancar() {
    borradores = JSON.parse(localStorage.getItem("pulso:borradores") || "[]");
    var u = P.usuario();
    handle = P.catalogo.canales[u.handle] ? u.handle : "taller-norte";
    P.pintarCabecera("suscripciones");
    P.qsa("[data-panel]").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        panel = a.dataset.panel;
        P.qsa("[data-panel]").forEach(function (x) { x.removeAttribute("aria-current"); });
        a.setAttribute("aria-current", "page");
        pintar();
        window.scrollTo({ top: 0, behavior: "instant" });
      });
    });
    pintar();
  }

  function canal() { return P.catalogo.canales[handle]; }
  function misVideos() {
    return P.catalogo.videos.filter(function (v) { return v.canal === handle; }).sort(function (a, b) { return b.fecha - a.fecha; });
  }
  function misBorradores() { return borradores.filter(function (b) { return b.canal === handle; }); }

  function pintar() {
    var cont = P.qs("#contenido-estudio");
    if (panel === "panel") cont.innerHTML = vistaPanel();
    else if (panel === "contenido") cont.innerHTML = vistaContenido();
    else if (panel === "subir") cont.innerHTML = vistaSubir();
    else if (panel === "comentarios") cont.innerHTML = vistaComentarios();
    else cont.innerHTML = vistaAjustes();
    enganchar();
  }

  /* ============================ PANEL ============================ */
  function vistaPanel() {
    var vids = misVideos();
    var totalVistas = vids.reduce(function (s, v) { return s + v.reproducciones; }, 0);
    var totalMin = vids.reduce(function (s, v) { return s + (v.duracion || 0) * 0.42; }, 0) / 60;
    var semana = vids.filter(function (v) { return v.fecha > Date.now() - 7 * 86400000; });
    var durMedia = vids.length ? vids.reduce(function (s, v) { return s + (v.duracion || 0); }, 0) / vids.length : 0;

    var html =
      '<div class="encabezado-estudio"><div><h1>Panel</h1><p>' + P.esc(canal().nombre) + " · @" + handle + " · datos de los últimos 28 días</p></div>" +
      '<button class="btn primario" data-ir="subir">' + P.ico("subir") + " Subir vídeo</button></div>" +

      '<div class="aviso lima"><div><b>Sin semáforos, sin «puntuación de engagement».</b> Estas son las cuatro cifras que importan: cuántos lo vieron, cuánto aguantaron, cuántos comentaron y cuánto dura tu vídeo. Nada más. No hay una quinta cifra secreta que te esté empujando a cambiar lo que haces.</div></div>' +

      '<div class="metricas">' +
        metrica("Reproducciones", P.fmt(totalVistas), "+" + Math.round(totalVistas * 0.031).toLocaleString("es-ES") + " respecto al mes anterior", "bien") +
        metrica("Minutos vistos", P.fmt(Math.round(totalMin)) + " min", "media de " + Math.round(totalMin / Math.max(1, vids.length)) + " min por vídeo", "") +
        metrica("Duración media", P.duracion(durMedia), "tus vídeos duran lo que duran: no hay objetivo", "") +
        metrica("Comentarios", String(vids.reduce(function (s, v) { return s + comentariosDe(v.id).length; }, 0)), "sin contar respuestas", "") +
      "</div>" +

      '<div class="panel"><h2>Reproducciones por vídeo (28 días)</h2>' +
        '<p style="font-size:12.5px;color:var(--txt3);margin:-6px 0 18px">Cada barra es el total acumulado del vídeo. No está normalizada ni multiplicada por nada.</p>' +
        '<div class="barras">' +
          vids.slice(0, 12).reverse().map(function (v) {
            var max = Math.max.apply(null, vids.map(function (x) { return x.reproducciones; }));
            return '<div class="b" style="height:' + Math.max(4, (v.reproducciones / max) * 100) + '%" title="' + P.esc(v.titulo) + " · " + P.fmt(v.reproducciones) + '"></div>';
          }).join("") +
        "</div>" +
        '<div class="eje-x"></div>' +
        '<div style="display:flex;justify-content:space-between;font:600 10.5px/1 var(--mono);color:var(--txt3);margin-top:8px"><span>más antiguo</span><span>más reciente</span></div>' +
      "</div>" +

      '<div class="graficos">' +
        '<div class="panel"><h2>De dónde viene la gente</h2>' +
          '<p style="font-size:12.5px;color:var(--txt3);margin:-6px 0 14px">Sin píxeles de seguimiento: esto sale de los enlaces de referencia, nada más.</p>' +
          '<div class="lista-horizontal">' + barrasDatos([
            ["Búsqueda interna", 46, "#c9ff4a"], ["Enlace directo", 24, "#6ab7ff"], ["Suscripciones", 19, "#b18cff"], ["Otro sitio", 11, "#ffc94a"]
          ]) + "</div></div>" +
        '<div class="panel"><h2>Cuánto aguanta la gente</h2>' +
          '<p style="font-size:12.5px;color:var(--txt3);margin:-6px 0 14px">Porcentaje del vídeo visto de media. Si baja, no hay alarma: mira tu vídeo y decide tú.</p>' +
          '<div class="lista-horizontal">' + barrasDatos(
            vids.slice(0, 5).map(function (v) { return [v.titulo.slice(0, 34), Math.round(48 + (v.duracion % 37)), "#ff6a45"]; })
          ) + "</div></div>" +
      "</div>" +

      '<div class="panel"><h2>Lo último que publicaste</h2>' +
        '<table class="tabla"><thead><tr><th>Vídeo</th><th>Estado</th><th>Vistas</th><th>Duración</th><th>Publicado</th><th></th></tr></thead><tbody>' +
        vids.slice(0, 5).map(function (v) { return filaTabla(v); }).join("") +
        "</tbody></table></div>";

    return html;
  }

  function metrica(et, val, dif, clase) {
    return '<div class="metrica"><div class="et">' + P.esc(et) + '</div><div class="val">' + val + '</div><div class="dif ' + (clase || "") + '">' + P.esc(dif) + "</div></div>";
  }
  function barrasDatos(datos) {
    var max = Math.max.apply(null, datos.map(function (x) { return x[1]; }));
    return datos.map(function (x) {
      return '<div class="fila-dato"><span>' + P.esc(x[0]) + '</span><span class="n">' + x[1] + "%</span>" +
        '<div class="barra-fondo"><i style="width:' + (x[1] / max * 100) + "%;background:" + x[2] + '"></i></div></div>';
    }).join("");
  }
  function comentariosDe(id) { return P.comentariosDe ? P.comentariosDe(id) : []; }
  function filaTabla(v) {
    var estado = v.estado === "publico" ? "publico" : (v.estado === "borrador" ? "borrador" : "oculto");
    return '<tr><td><div class="celda-video"><img src="' + P.esc(v.miniatura) + '" alt="">' +
      '<div><div class="t">' + P.esc(v.titulo) + '</div><div class="s">' + P.duracion(v.duracion) + " · " + P.esc(P.categoriaDe(v.categoria).nombre) + "</div></div></div></td>" +
      '<td><span class="estado ' + estado + '">' + estado + "</span></td>" +
      '<td class="num">' + P.fmt(v.reproducciones) + "</td>" +
      '<td class="num">' + P.duracion(v.duracion) + "</td>" +
      '<td class="num">' + P.fechaLarga(v.fecha) + "</td>" +
      '<td><div style="display:flex;gap:5px"><a class="btn chico fantasma" href="' + P.urlVideo(v.id) + '" title="Ver">' + P.ico("ojo") + "</a>" +
      '<button class="btn chico fantasma" data-editar="' + v.id + '" title="Editar">' + P.ico("lapiz") + "</button></div></td></tr>";
  }

  /* ============================ CONTENIDO ============================ */
  function vistaContenido() {
    var vids = misVideos(), bors = misBorradores();
    return '<div class="encabezado-estudio"><div><h1>Contenido</h1><p>' + vids.length + " publicados · " + bors.length + " borradores</p></div>" +
      '<button class="btn primario" data-ir="subir">' + P.ico("subir") + " Subir vídeo</button></div>" +
      '<div class="aviso"><div><b>Una miniatura. Un título. Un vídeo.</b> La tabla de la base de datos tiene una sola columna para cada cosa, así que no existe la tentación de probar cinco versiones del mismo gancho. Si te equivocas, editas el de siempre y ya está.</div></div>' +
      (bors.length ? '<div class="panel"><h2>Borradores</h2><table class="tabla"><tbody>' +
        bors.map(function (b) {
          return '<tr><td><div class="celda-video"><img src="' + (b.miniatura || "medios/portadas/mesa-de-pino.svg") + '" alt=""><div><div class="t">' + P.esc(b.titulo || "Sin título") + '</div><div class="s">guardado en este navegador</div></div></div></td>' +
            '<td><span class="estado borrador">borrador</span></td><td class="num">—</td><td class="num">' + P.duracion(b.duracion || 0) + "</td><td class=\"num\">" + P.hace(b.guardado) + "</td>" +
            '<td><button class="btn chico" data-borrador="' + b.id + '">Continuar</button></td></tr>';
        }).join("") + "</tbody></table></div>" : "") +
      '<div class="panel"><h2>Publicados</h2><table class="tabla"><thead><tr><th>Vídeo</th><th>Estado</th><th>Vistas</th><th>Duración</th><th>Publicado</th><th></th></tr></thead><tbody>' +
      vids.map(filaTabla).join("") + "</tbody></table></div>";
  }

  /* ============================ SUBIR ============================ */
  function vistaSubir() {
    return '<div class="encabezado-estudio"><div><h1>Subir un vídeo</h1><p>Un archivo, una portada, un título. Nada más.</p></div></div>' +
      '<div class="aviso coral"><div><b>Lo que no vas a encontrar aquí:</b> ni variantes de miniatura, ni pruebas A/B de título, ni generador de descripciones con IA, ni «título optimizado». Escribes tú y punto. Si el vídeo necesita cinco títulos para que lo vean, el problema no es el título.</div></div>' +
      '<div style="display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:22px">' +
        '<div class="tarjeta-form">' +
          '<div class="zona-suelta" id="zona-video"><b>Arrastra el vídeo aquí</b>o pulsa para elegirlo · MP4 o WebM · mínimo 60 s<br><span style="font-size:12px">En esta maqueta no se sube a ningún servidor: se queda en tu navegador.</span></div>' +
          '<div class="campo-form" style="margin-top:20px"><label for="s-titulo">Título</label>' +
            '<input class="entrada" id="s-titulo" maxlength="120" placeholder="Lo que de verdad pasa en el vídeo">' +
            '<div style="display:flex"><span class="ayuda">Un título. No hay un segundo campo para la versión «que engancha».</span><span class="contador" id="c-titulo">0/120</span></div></div>' +
          '<div class="campo-form"><label for="s-desc">Descripción</label>' +
            '<textarea class="area" id="s-desc" maxlength="5000" placeholder="Qué se ve, qué has usado, qué salió mal. Sin rellenos de SEO."></textarea>' +
            '<div style="display:flex"><span class="ayuda">Texto plano. Si pones enlaces, se muestran como enlaces, sin acortadores.</span><span class="contador" id="c-desc">0/5000</span></div></div>' +
          '<div class="fila-form">' +
            '<div class="campo-form"><label for="s-cat">Tema</label><select class="selector" id="s-cat">' +
              P.catalogo.categorias.map(function (c) { return '<option value="' + c.slug + '">' + P.esc(c.nombre) + "</option>"; }).join("") + "</select></div>" +
            '<div class="campo-form"><label for="s-dur">Duración (minutos:segundos)</label><input class="entrada" id="s-dur" placeholder="12:40" inputmode="numeric"></div>' +
          "</div>" +
          '<div class="campo-form"><label for="s-etiquetas">Etiquetas (separadas por comas)</label><input class="entrada" id="s-etiquetas" placeholder="carpintería, madera, oficio"></div>' +
          '<div class="campo-form"><label>Portada</label><div id="portada-caja" style="display:flex;gap:12px;align-items:center">' +
            '<div style="width:180px;aspect-ratio:16/9;border-radius:10px;overflow:hidden;border:1px solid var(--line);background:var(--sup2)"><img id="prev-portada" src="medios/portadas/mesa-de-pino.svg" alt="" style="width:100%;height:100%;object-fit:cover"></div>' +
            '<div><button class="btn chico" id="btn-portada">Elegir imagen</button><p style="font-size:11.5px;color:var(--txt3);margin:8px 0 0;max-width:26ch">Una. Si subes otra, sustituye a la anterior. No se guardan versiones para comparar.</p></div>' +
          "</div></div>" +
          '<div class="interruptor"><div class="texto"><b>Permitir comentarios</b><span>Se pueden cerrar después, vídeo a vídeo.</span></div><button class="sw" role="switch" id="s-coment" aria-checked="true"></button></div>' +
          '<div class="interruptor"><div class="texto"><b>Visible en el catálogo</b><span>Si lo apagas, solo lo ves tú desde el Estudio.</span></div><button class="sw" role="switch" id="s-visible" aria-checked="true"></button></div>' +
          '<div style="display:flex;gap:9px;margin-top:22px;flex-wrap:wrap"><button class="btn primario grande" id="s-publicar">' + P.ico("subir") + ' Publicar</button><button class="btn" id="s-guardar">Guardar borrador</button></div>' +
        "</div>" +
        '<div class="pila">' +
          '<div class="tarjeta-lateral"><h3>Límites de la casa</h3>' +
            '<div class="dato-duro"><span>Duración mínima</span><b>60 s</b></div>' +
            '<div class="dato-duro"><span>Duración máxima</span><b>4 h</b></div>' +
            '<div class="dato-duro"><span>Miniaturas por vídeo</span><b>1</b></div>' +
            '<div class="dato-duro"><span>Títulos alternativos</span><b>0</b></div>' +
            '<div class="dato-duro"><span>Texto generado por IA</span><b>no permitido</b></div>' +
            '<p style="margin-top:12px">Si tu vídeo dura menos de un minuto, no es un vídeo: es un clip. Pulso no los aloja.</p></div>' +
          '<div class="tarjeta-lateral"><h3>Dónde va el archivo</h3><p>Neocities no sirve vídeo con streaming cómodo. En producción, el archivo va a un almacén externo (Bunny, R2 o Archive.org) y la base de datos guarda solo la URL. El resto del sitio vive en Neocities.</p><a class="btn chico" href="docs/hostear-en-neocities.html" style="width:100%">Cómo se hostea</a></div>' +
        "</div>" +
      "</div>";
  }

  /* ============================ COMENTARIOS ============================ */
  function vistaComentarios() {
    var vids = misVideos().filter(function (v) { return comentariosDe(v.id).length; });
    var total = vids.reduce(function (s, v) { return s + comentariosDe(v.id).length; }, 0);
    return '<div class="encabezado-estudio"><div><h1>Comentarios</h1><p>' + total + " en " + vids.length + " vídeos · sin filtros automáticos ni moderación por IA</p></div></div>" +
      '<div class="aviso"><div><b>Nada de moderación automática.</b> Si alguien molesta, lo ocultas tú y aparece como «oculto por el autor». No hay una máquina decidiendo qué se publica en tu nombre.</div></div>' +
      vids.map(function (v) {
        return '<div class="panel"><h2 style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' + P.esc(v.titulo) +
          '<a class="btn chico fantasma" href="' + P.urlVideo(v.id) + '" style="margin-left:auto">Ver vídeo</a></h2>' +
          comentariosDe(v.id).map(function (c) {
            return '<div class="comentario"><img class="av" src="' + P.esc(canal().avatar) + '" alt=""><div class="cuerpo">' +
              '<div class="autor">' + P.esc(c.autor) + '<span class="cuando">' + P.hace(c.fecha) + "</span></div>" +
              '<div class="texto">' + P.esc(c.texto) + "</div>" +
              '<div class="acciones"><button class="btn chico fantasma" data-responder="' + P.esc(c.autor) + '">Responder como canal</button></div></div></div>';
          }).join("") + "</div>";
      }).join("") || '<div class="vacio"><div class="icono-grande">◍</div><h3>Sin comentarios todavía</h3><p>Cuando alguien comente, aparecerá aquí tal cual, sin etiquetas de sentimiento.</p></div>';
  }

  /* ============================ AJUSTES ============================ */
  function vistaAjustes() {
    var c = canal();
    return '<div class="encabezado-estudio"><div><h1>Ajustes del canal</h1><p>Lo que ve la gente cuando llega a tu página</p></div></div>' +
      '<div class="aviso lima"><div><b>Sin personalización algorítmica.</b> Tu canal no se «promociona» ni se «impulsa». Aparece en los resultados de búsqueda cuando alguien busca lo que haces, y en el feed de quien te sigue. Fin.</div></div>' +
      '<div style="display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:22px">' +
        '<div class="tarjeta-form">' +
          '<div class="campo-form"><label for="a-nombre">Nombre del canal</label><input class="entrada" id="a-nombre" value="' + P.esc(c.nombre) + '"></div>' +
          '<div class="campo-form"><label for="a-bio">Descripción</label><textarea class="area" id="a-bio" maxlength="300">' + P.esc(c.bio) + "</textarea></div>" +
          '<div class="campo-form"><label for="a-cat">Tema principal</label><select class="selector" id="a-cat">' +
            P.catalogo.categorias.map(function (x) { return '<option value="' + x.slug + '"' + (x.slug === c.categoria ? " selected" : "") + ">" + P.esc(x.nombre) + "</option>"; }).join("") + "</select></div>" +
          '<div class="interruptor"><div class="texto"><b>Aceptar comentarios en vídeos nuevos</b><span>Se puede cambiar después, uno a uno.</span></div><button class="sw" role="switch" id="a-coment" aria-checked="' + (P.ajustes().comentariosAbiertos ? "true" : "false") + '"></button></div>' +
          '<div class="interruptor"><div class="texto"><b>Mostrar mi canal en el catálogo</b><span>Si lo apagas, desapareces de la búsqueda. Tus seguidores siguen viéndote.</span></div><button class="sw" role="switch" id="a-publico" aria-checked="' + (P.ajustes().canalPublico ? "true" : "false") + '"></button></div>' +
          '<div class="interruptor"><div class="texto"><b>Avisar a mis seguidores al publicar</b><span>Una notificación. No hay recordatorios ni «te echamos de menos».</span></div><button class="sw" role="switch" id="a-avisar" aria-checked="' + (P.ajustes().avisarSuscripciones ? "true" : "false") + '"></button></div>' +
          '<button class="btn primario" id="a-guardar" style="margin-top:20px">Guardar cambios</button>' +
        "</div>" +
        '<div class="pila">' +
          '<div class="tarjeta-lateral"><h3>Lo que no puedes cambiar</h3>' +
            '<div class="dato-duro"><span>Anuncios en tu canal</span><b>no existen</b></div>' +
            '<div class="dato-duro"><span>Pruebas A/B de portada</span><b>no existen</b></div>' +
            '<div class="dato-duro"><span>Vídeos verticales cortos</span><b>no existen</b></div>' +
            '<div class="dato-duro"><span>Resumen automático con IA</span><b>no existe</b></div>' +
            '<p style="margin-top:12px">No es que estén apagados por defecto: no hay código que los implemente.</p></div>' +
          '<div class="tarjeta-lateral"><h3>Tu banner</h3><img src="' + P.esc(c.banner) + '" alt="" style="border-radius:10px;border:1px solid var(--line)"><p style="margin-top:10px">1600 × 400 · se recorta en móvil a 130 px de alto.</p></div>' +
        "</div>" +
      "</div>";
  }

  /* ============================ ENGANCHES ============================ */
  function enganchar() {
    P.qsa("[data-ir]").forEach(function (b) {
      b.addEventListener("click", function () {
        panel = b.dataset.ir;
        P.qsa("[data-panel]").forEach(function (x) { x.removeAttribute("aria-current"); });
        var m = P.qs('[data-panel="' + panel + '"]'); if (m) m.setAttribute("aria-current", "page");
        pintar();
      });
    });

    P.qsa("[data-editar]").forEach(function (b) {
      b.addEventListener("click", function () { editarVideo(b.dataset.editar); });
    });
    P.qsa("[data-borrador]").forEach(function (b) {
      b.addEventListener("click", function () {
        var bor = borradores.filter(function (x) { return x.id === b.dataset.borrador; })[0];
        panel = "subir"; pintar();
        if (bor) {
          P.qs("#s-titulo").value = bor.titulo || "";
          P.qs("#s-desc").value = bor.descripcion || "";
          P.qs("#s-dur").value = P.duracion(bor.duracion || 0);
          P.qs("#s-etiquetas").value = (bor.etiquetas || []).join(", ");
          P.qs("#c-titulo").textContent = (bor.titulo || "").length + "/120";
          P.qs("#c-desc").textContent = (bor.descripcion || "").length + "/5000";
        }
      });
    });

    var zona = P.qs("#zona-video");
    if (zona) {
      zona.addEventListener("click", function () { elegirVideo(); });
      ["dragenter", "dragover"].forEach(function (ev) { zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.add("encima"); }); });
      ["dragleave", "drop"].forEach(function (ev) { zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.remove("encima"); }); });
      zona.addEventListener("drop", function (e) {
        var f = e.dataTransfer.files[0];
        if (f) leerArchivo(f);
      });
      var t = P.qs("#s-titulo"), ds = P.qs("#s-desc");
      t.addEventListener("input", function () { P.qs("#c-titulo").textContent = t.value.length + "/120"; P.qs("#c-titulo").classList.toggle("limite", t.value.length > 110); });
      ds.addEventListener("input", function () { P.qs("#c-desc").textContent = ds.value.length + "/5000"; });
      P.qs("#btn-portada").addEventListener("click", function () { elegirPortada(); });
      P.qs("#s-publicar").addEventListener("click", publicar);
      P.qs("#s-guardar").addEventListener("click", guardarBorrador);
      P.qs("#s-coment").addEventListener("click", function () { this.setAttribute("aria-checked", this.getAttribute("aria-checked") !== "true"); });
      P.qs("#s-visible").addEventListener("click", function () { this.setAttribute("aria-checked", this.getAttribute("aria-checked") !== "true"); });
    }

    P.qsa("[data-responder]").forEach(function (b) {
      b.addEventListener("click", function () { P.aviso("Responder como canal: " + b.dataset.responder + ". En la maqueta los comentarios no salen del navegador."); });
    });

    var g = P.qs("#a-guardar");
    if (g) {
      ["a-coment", "a-publico", "a-avisar"].forEach(function (id) {
        var el = P.qs("#" + id);
        el.addEventListener("click", function () { el.setAttribute("aria-checked", el.getAttribute("aria-checked") !== "true"); });
      });
      g.addEventListener("click", function () {
        P.guardarAjustes({
          comentariosAbiertos: P.qs("#a-coment").getAttribute("aria-checked") === "true",
          canalPublico: P.qs("#a-publico").getAttribute("aria-checked") === "true",
          avisarSuscripciones: P.qs("#a-avisar").getAttribute("aria-checked") === "true"
        });
        P.aviso("Ajustes del canal guardados.", "ok");
      });
    }
  }

  /* ---------- subida simulada ---------- */
  var archivo = null, portada = null;

  function elegirVideo() {
    var inp = d.createElement("input");
    inp.type = "file"; inp.accept = "video/mp4,video/webm";
    inp.addEventListener("change", function () { if (inp.files[0]) leerArchivo(inp.files[0]); });
    inp.click();
  }
  function leerArchivo(f) {
    if (f.size > 900 * 1024 * 1024) { P.aviso("Ese archivo es demasiado grande para la maqueta (más de 900 MB).", "error"); return; }
    archivo = f;
    var z = P.qs("#zona-video");
    var v = d.createElement("video");
    v.preload = "metadata"; v.src = URL.createObjectURL(f);
    v.addEventListener("loadedmetadata", function () {
      var seg = v.duration;
      P.qs("#s-dur").value = P.duracion(seg);
      var avisoMin = seg < 60 ? '<div class="aviso coral" style="margin-top:12px"><div><b>Este archivo dura menos de 60 segundos.</b> Pulso no publica clips cortos: la base de datos rechaza cualquier vídeo por debajo de ese límite. Súbelo completo o no lo subas.</div></div>' : "";
      z.innerHTML = '<b>' + P.esc(f.name) + '</b>' + (f.size / 1024 / 1024).toFixed(1) + " MB · " + P.duracion(seg) + avisoMin;
      z.classList.toggle("error-carga", seg < 60);
    });
    v.addEventListener("error", function () {
      z.innerHTML = '<b>' + P.esc(f.name) + "</b>No se pudo leer la duración. Aun así puedes rellenar los datos a mano.";
    });
  }
  function elegirPortada() {
    var inp = d.createElement("input");
    inp.type = "file"; inp.accept = "image/*";
    inp.addEventListener("change", function () {
      var f = inp.files[0]; if (!f) return;
      portada = URL.createObjectURL(f);
      P.qs("#prev-portada").src = portada;
      P.aviso("Portada cambiada. La anterior se sustituye: no se guarda para comparar.");
    });
    inp.click();
  }
  function datosFormulario() {
    var titulo = P.qs("#s-titulo").value.trim();
    var dur = P.qs("#s-dur").value.trim();
    var partes = dur.split(":").map(Number);
    var seg = partes.length === 2 ? partes[0] * 60 + partes[1] : (partes.length === 3 ? partes[0] * 3600 + partes[1] * 60 + partes[2] : partes[0] || 0);
    return {
      titulo: titulo,
      descripcion: P.qs("#s-desc").value.trim(),
      categoria: P.qs("#s-cat").value,
      duracion: seg,
      etiquetas: P.qs("#s-etiquetas").value.split(",").map(function (t) { return t.trim(); }).filter(Boolean),
      comentarios: P.qs("#s-coment").getAttribute("aria-checked") === "true",
      visible: P.qs("#s-visible").getAttribute("aria-checked") === "true",
      miniatura: portada || "medios/portadas/mesa-de-pino.svg",
      canal: handle
    };
  }
  function validar(datos) {
    if (!datos.titulo) { P.aviso("Falta el título. Uno, no cinco: escribe el que de verdad describe el vídeo.", "error"); return false; }
    if (datos.titulo.length > 120) { P.aviso("El título pasa de 120 caracteres. Córtalo.", "error"); return false; }
    if (!datos.duracion) { P.aviso("Falta la duración. Ponla como 12:40.", "error"); return false; }
    if (datos.duracion < 60) { P.aviso("Menos de 60 segundos: Pulso no acepta clips. Es una restricción de la base de datos, no una recomendación.", "error"); return false; }
    if (datos.duracion > 4 * 3600) { P.aviso("Más de 4 horas: el máximo de la casa.", "error"); return false; }
    return true;
  }
  function publicar() {
    var datos = datosFormulario();
    if (!validar(datos)) return;
    var id = P.slug(datos.titulo) + "-" + Math.random().toString(36).slice(2, 6);
    datos.id = id;
    P.modal({
      titulo: "Publicar «" + datos.titulo.slice(0, 60) + "»",
      sub: "En este proyecto estático, publicar significa escribir el registro en datos/videos.json. En producción sería un INSERT en Postgres. Esta maqueta lo guarda en tu navegador y te da el JSON listo.",
      html: '<div class="campo-form"><label>Lo que se va a guardar</label><pre style="background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:12px;font:600 11.5px/1.6 var(--mono);color:var(--txt2);overflow:auto;max-height:230px">' +
        P.esc(JSON.stringify(datos, null, 2)) + "</pre></div>",
      acciones: [{ texto: "Cancelar" }, {
        texto: "Publicar", tipo: "primario", alPulsar: function () {
          var mios = JSON.parse(localStorage.getItem("pulso:publicados") || "[]");
          datos.fecha = Date.now();
          mios.unshift(datos);
          localStorage.setItem("pulso:publicados", JSON.stringify(mios.slice(0, 40)));
          borradores = borradores.filter(function (b) { return b.titulo !== datos.titulo; });
          localStorage.setItem("pulso:borradores", JSON.stringify(borradores));
          P.aviso("Publicado en tu navegador. Para que salga en el sitio de verdad, copia ese JSON a datos/videos.json.", "ok", 6000);
          limpiar();
          panel = "contenido"; P.qsa("[data-panel]").forEach(function (x) { x.removeAttribute("aria-current"); });
          var m = P.qs('[data-panel="contenido"]'); if (m) m.setAttribute("aria-current", "page");
          pintar();
        }
      }]
    });
  }
  function guardarBorrador() {
    var datos = datosFormulario();
    if (!datos.titulo) { P.aviso("Pon al menos un título para poder guardar el borrador.", "error"); return; }
    var id = "bor-" + Math.random().toString(36).slice(2, 8);
    datos.id = id; datos.guardado = Date.now();
    borradores.unshift(datos);
    localStorage.setItem("pulso:borradores", JSON.stringify(borradores.slice(0, 30)));
    P.aviso("Borrador guardado en este navegador.", "ok");
    panel = "contenido"; P.qsa("[data-panel]").forEach(function (x) { x.removeAttribute("aria-current"); });
    var m = P.qs('[data-panel="contenido"]'); if (m) m.setAttribute("aria-current", "page");
    pintar();
  }
  function limpiar() {
    ["s-titulo", "s-desc", "s-dur", "s-etiquetas"].forEach(function (id) { var e = P.qs("#" + id); if (e) e.value = ""; });
  }

  function editarVideo(id) {
    var v = P.catalogo.videos.filter(function (x) { return x.id === id; })[0];
    if (!v) return;
    P.modal({
      titulo: "Editar vídeo",
      sub: "Puedes cambiar el título, la descripción y la portada. No puedes subir tres portadas y dejar que el sistema elija: solo hay una.",
      html:
        '<div class="campo-form"><label for="ed-titulo">Título</label><input class="entrada" id="ed-titulo" maxlength="120" value="' + P.esc(v.titulo) + '"></div>' +
        '<div class="campo-form"><label for="ed-desc">Descripción</label><textarea class="area" id="ed-desc">' + P.esc(v.descripcion) + "</textarea></div>" +
        '<div class="campo-form"><label for="ed-cat">Tema</label><select class="selector" id="ed-cat">' +
          P.catalogo.categorias.map(function (c) { return '<option value="' + c.slug + '"' + (c.slug === v.categoria ? " selected" : "") + ">" + P.esc(c.nombre) + "</option>"; }).join("") + "</select></div>" +
        '<div class="aviso"><div>En la maqueta esto no modifica <code>datos/videos.json</code> (un sitio estático no puede escribir en su propio disco). Guarda el cambio en tu navegador para que lo veas al instante.</div></div>',
      acciones: [{ texto: "Cancelar" }, {
        texto: "Guardar", tipo: "primario", alPulsar: function (caja) {
          var cambios = { id: v.id, titulo: P.qs("#ed-titulo", caja).value.trim(), descripcion: P.qs("#ed-desc", caja).value.trim(), categoria: P.qs("#ed-cat", caja).value };
          var ed = JSON.parse(localStorage.getItem("pulso:ediciones") || "{}");
          ed[v.id] = cambios;
          localStorage.setItem("pulso:ediciones", JSON.stringify(ed));
          v.titulo = cambios.titulo; v.descripcion = cambios.descripcion; v.categoria = cambios.categoria;
          P.aviso("Cambios guardados en tu navegador.", "ok");
          pintar();
        }
      }]
    });
  }
})();
