# Enero ❤️ — calendario de regalo (1–31 de enero de 2027)

Web estática (HTML/CSS/JS), sin servidor ni base de datos. Todo el contenido está en `days.js` y `media/`.

## Contraseña de acceso
En `days.js`, campo `passHash` = SHA-256 de la contraseña (no distingue mayúsculas, se recortan espacios).
Ahora es provisional: `enero2027`. Para cambiarla:
`node -e "console.log(require('crypto').createHash('sha256').update('NUEVA'.toLowerCase()).digest('hex'))"`

## Añadir contenido a un día
1. Copia el archivo a `media/` (nombre difícil de adivinar, p. ej. `f-3a9c1e.jpg`).
2. En `days.js`, en `dias`, rellena `b: [...]` del día con los bloques (los tipos están en el comentario de arriba).
3. Haz commit y push; se publica solo.

## Cómo funciona el bloqueo
La fecha sale del servidor (cabecera `Date` de la propia web, hora de Madrid), no del reloj del móvil. Antes del 1/1/2027 solo hay cuenta atrás; del 1 al 31 se abre cada día a las 00:00 (Madrid); desde febrero queda todo abierto.
**Límite:** al ser una web estática, los archivos están en el repositorio público; el bloqueo impide abrirlos desde la web, pero alguien que conozca la ruta de un archivo podría verlo. Por eso los nombres de `media/` son aleatorios y el repo se llama de forma discreta.

## Probar fechas (solo tú)
Añade `?probar=2027-01-15` a la URL para ver cómo se vería ese día.
