# Daga Artists — Anamnesis & Consentimientos (ES-AR)
Archivos estáticos listos para subir a cualquier hosting (Netlify, Vercel, GitHub Pages, servidor propio).

## Cómo usar
1. Abra `index.html` en un navegador (o suba toda la carpeta a un hosting HTTPS para instalar como PWA).
2. En tablet, use “Agregar a la pantalla de inicio” para instalar.
3. El Dashboard almacena y filtra registros **localmente** (localStorage). Exporte JSON para respaldo o integración.
4. El botón **Imprimir / Guardar PDF** sólo se habilita con: Nombre + DNI + Fecha + “Acepto términos” + ambas firmas guardadas.

## Archivos
- index.html — Aplicación.
- app.js — Lógica (sin dependencias externas).
- sw.js — Service Worker (PWA).
- manifest.webmanifest — Manifest (PWA).
- icon-192.png, icon-512.png — Iconos PWA.

## Notas legales
- Consulte a su asesoría jurídica sobre el uso de firma manuscrita en pantalla y custodia de archivos conforme normativa vigente en CABA/Argentina (Ley 25.326, etc.).
