# Pulso

Plataforma de vídeo sin anuncios, sin shorts, sin IA y sin recomendaciones automáticas.
HTML, CSS y JavaScript sin dependencias. Se puede hostear en Neocities tal cual.

---

## Probarlo en tu ordenador (30 segundos)

El sitio lee archivos JSON, así que necesita servirse por HTTP. Con doble clic
funciona también, gracias al respaldo `datos/datos.js`, pero algunas cosas
(como abrir `ver.html` directamente) quedan más limitadas.

Con Python, que ya tienes instalado:

    cd pulso
    python3 -m http.server 8080

Y abre <http://localhost:8080>.

Con Node:

    npx serve pulso

---

## Subirlo a Neocities

1. Crea la cuenta y el sitio en <https://neocities.org>.
2. Sube **el contenido** de esta carpeta, no la carpeta en sí: `index.html`
   tiene que quedar en la raíz del sitio.
3. `medios/videos/` va vacía (es donde buscará los `.mp4` de la demo).
4. Los vídeos de verdad no caben en Neocities: van a Cloudflare R2, Bunny o
   Archive.org, y en la base de datos se guarda solo la URL.

El paso a paso completo, con los límites reales del plan gratuito, está en
`docs/hostear-en-neocities.html`.

Si tienes el CLI de Neocities:

    npm install -g neocities
    neocities login
    cd pulso
    neocities upload index.html
    neocities upload js estilo datos medios docs bdd

---

## Qué hay dentro

    index.html        inicio: tres vistas + temas
    ver.html          reproductor, comentarios y cola cronológica
    canal.html        página de canal
    buscar.html       búsqueda con filtros
    suscripciones.html
    historial.html
    biblioteca.html   guardados, me gusta y «a medias»
    cuenta.html       privacidad, exportar y borrar
    estudio.html      Estudio de creador

    js/pulso.js       núcleo: datos, estado local y componentes
    js/*.js           un controlador por página
    estilo/pulso.css  toda la hoja de estilo
    datos/*.json      catálogo: 35 vídeos, 12 canales, 8 temas, 36 comentarios
    datos/datos.js    respaldo generado (no editar a mano)
    medios/           portadas, avatares y banners en SVG
    bdd/esquema.sql   PostgreSQL/Supabase: tablas, CHECK, índices y RLS
    docs/             cómo funciona, reglas, Neocities, base de datos, API
    herramientas/     generar-datos.js y prueba.js

---

## Las reglas están en la base de datos

Lo que no existe como columna no se puede activar después:

- **Shorts**: `CHECK (duracion BETWEEN 60 AND 14400)` en `videos`.
- **Miniaturas múltiples y títulos alternativos**: una sola columna para cada cosa.
  No hay tabla de variantes ni pruebas A/B.
- **IA**: cero llamadas a modelos. Ni descripciones, ni resúmenes, ni recomendador.
- **Anuncios**: no hay inventario publicitario ni reproductor que lo inserte.
- **Feed solo suscripciones**: existe como vista conmutable, apagada por defecto.

---

## Cambiar el catálogo

1. Edita los `.json` de `datos/` (o `datos/videos.json` a mano).
2. Pasa las comprobaciones y regenera el respaldo:

       node herramientas/generar-datos.js

3. Recarga. El script rechaza cualquier vídeo de menos de 60 segundos, con más
   de una portada, o con un canal que no exista.

## Cambiar el diseño

Todo está en `estilo/pulso.css`. Los colores son variables en `:root`:

    --lima   #c9ff4a     acento principal
    --bg     #0a0c0b     fondo oscuro
    --txt    #eef2ef     texto

El tema claro se activa con `data-tema="claro"` en `<html>` y se elige desde
Ajustes. Los tres tipos de letra no se cargan de ningún CDN: se usan las del
sistema para que el sitio no dependa de nadie.

---

## Comprobar que no se ha roto nada

    node herramientas/prueba.js

39 comprobaciones: formateo, catálogo, feed, filtros, estado del espectador y
plantillas. No necesita navegador.

---

## Poner cuentas de verdad (opcional)

Sin servidor no hay usuarios. Para tenerlos, pega `bdd/esquema.sql` en el
SQL Editor de Supabase y conecta el cliente con la *anon key*. La
`service_role key` no va nunca en el navegador.

---

## Licencia y créditos

Los vídeos de ejemplo son inventados; las cifras también. Las portadas,
avatares y banners son SVG generados con código, sin imágenes de terceros.
Haz lo que quieras con el código: es tuyo.
