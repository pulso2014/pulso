#!/usr/bin/env node
/* PULSO · herramientas/generar-datos.js
   Regenera datos/datos.js (respaldo del catálogo) a partir de los .json
   y comprueba las reglas de la casa antes de dejarte publicar.

   Uso:  node herramientas/generar-datos.js
*/
const fs = require("fs");
const path = require("path");

const RAIZ = path.resolve(__dirname, "..");
const leer = f => JSON.parse(fs.readFileSync(path.join(RAIZ, "datos", f), "utf8"));

const categorias = leer("categorias.json");
const canales = leer("canales.json");
const videos = leer("videos.json");
const comentarios = leer("comentarios.json");
const metadatos = leer("metadatos.json");

const problemas = [];
const handles = new Set(canales.canales.map(c => c.handle));

videos.videos.forEach(v => {
  const donde = `[${v.id}]`;
  if (canales.canales.length > 0 && !handles.has(v.canal)) problemas.push(`${donde} canal inexistente: ${v.canal}`);
  if (!Number.isFinite(v.duracion) || v.duracion < 60) problemas.push(`${donde} dura ${v.duracion}s: por debajo del mínimo de 60s`);
  if (v.duracion > 14400) problemas.push(`${donde} pasa de 4 horas`);
  if (!v.titulo || v.titulo.length > 120) problemas.push(`${donde} título vacío o de más de 120 caracteres`);
  if ((v.descripcion || "").length > 5000) problemas.push(`${donde} descripción de más de 5000 caracteres`);
  if (!v.miniatura) problemas.push(`${donde} sin miniatura`);
  if (Array.isArray(v.miniaturas) || Array.isArray(v.titulos)) problemas.push(`${donde} tiene variantes de portada o título: no está permitido`);
  if (!categorias.categorias.some(c => c.slug === v.categoria)) problemas.push(`${donde} categoría inexistente: ${v.categoria}`);
  if (v.miniatura && !fs.existsSync(path.join(RAIZ, v.miniatura))) problemas.push(`${donde} la miniatura no existe en disco: ${v.miniatura}`);
});

canales.canales.forEach(c => {
  if (c.avatar && !fs.existsSync(path.join(RAIZ, c.avatar))) problemas.push(`[${c.handle}] avatar inexistente: ${c.avatar}`);
  if (c.banner && !fs.existsSync(path.join(RAIZ, c.banner))) problemas.push(`[${c.handle}] banner inexistente: ${c.banner}`);
});

const ids = new Set(videos.videos.map(v => v.id));
Object.keys(comentarios.comentarios || {}).forEach(k => {
  if (ids.size > 0 && !ids.has(k)) problemas.push(`comentario huérfano: apunta a un vídeo que no existe (${k})`);
});

if (problemas.length) {
  console.error("No se ha generado nada. Hay " + problemas.length + " problema(s):\n");
  problemas.forEach(p => console.error("  · " + p));
  process.exit(1);
}

const paquete = { videos, canales, categorias, comentarios, metadatos };
const salida =
  "/* Respaldo del catálogo para abrir el sitio sin servidor (doble clic).\n" +
  "   Generado desde los .json de esta misma carpeta. No editar a mano: usa herramientas/generar-datos.js */\n" +
  "window.PULSO_DATOS = " + JSON.stringify(paquete, null, 1) + ";\n";

fs.writeFileSync(path.join(RAIZ, "datos", "datos.js"), salida, "utf8");

const kb = (Buffer.byteLength(salida) / 1024).toFixed(1);
console.log(`datos/datos.js regenerado · ${videos.videos.length} vídeos · ${canales.canales.length} canales · ${kb} KB`);
console.log("Todas las comprobaciones de la casa han pasado (duración mínima, una portada, un título).");
