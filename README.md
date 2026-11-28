# Diciembre ❤️ — calendario de adviento de regalo (1–31 de diciembre de 2026)

Web estática (HTML/CSS/JS), sin servidor ni base de datos. Todo el contenido está en `days.js` y `media/`.

## Contraseña de acceso
En `days.js`, campo `passHash` = SHA-256 de la contraseña (no distingue mayúsculas, se recortan espacios).
Ahora es: `2812`. Para cambiarla:
`node -e "console.log(require('crypto').createHash('sha256').update('NUEVA'.toLowerCase()).digest('hex'))"`

## Añadir contenido a un día
1. Copia el archivo a `media/` (nombre difícil de adivinar, p. ej. `f-3a9c1e.jpg`).
2. En `days.js`, en `dias`, rellena `b: [...]` del día con los bloques (los tipos están en el comentario de arriba).
3. Haz commit y push; se publica solo.

## Cómo funciona el bloqueo
La fecha sale del servidor (cabecera `Date` de la propia web, hora de Madrid), no del reloj del móvil. Entra directo al calendario con las 31 casillas visibles; el día N se abre el N de diciembre de 2026 a las 00:00 (Madrid); antes del 1/12 todo está bloqueado y desde el 1/1/2027 queda todo abierto. Al tocar una casilla bloqueada sale una cuenta atrás hasta su día.
**Límite:** al ser una web estática, los archivos están en el repositorio público; el bloqueo impide abrirlos desde la web, pero alguien que conozca la ruta de un archivo podría verlo. Por eso los nombres de `media/` son aleatorios y el repo se llama de forma discreta.

## Probar fechas (solo tú)
Añade `?probar=2026-12-10` a la URL para ver cómo se vería ese día.
