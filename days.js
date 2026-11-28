/* ============================================================
   CONTENIDO DEL CALENDARIO — aquí se edita todo.
   Cada día: { t: "título", b: [bloques] }   (b vacío = "pendiente")
   Tipos de bloque:
     { tipo:"foto", src, pie }
     { tipo:"galeria", titulo, fotos:[{src,pie}] }
     { tipo:"audio", titulo, src }
     { tipo:"video", src, poster }
     { tipo:"carta", texto }
     { tipo:"cancion", spotify:"track/ID", texto }
     { tipo:"playlist", spotify:"playlist/ID", texto }
     { tipo:"lista", titulo, items:[...] }
     { tipo:"vale", id }
     { tipo:"antes_despues", antes, despues }
     { tipo:"quiz", preguntas:[{p, o:[...], c:indiceCorrecta}], premio }
     { tipo:"puzzle", src, mensaje }
     { tipo:"sobre_secreto", boton, bloques:[...] }
   ============================================================ */
window.E27 = {
  nombre: "Agarfa",
  de: "Olmo",
  /* SHA-256 de la contraseña de acceso (ahora provisional: enero2027). Ver README para cambiarla. */
  passHash: "56c1e0437311c3d832f5dcbd0984d912e057e87f48fb885a6cb97d0018148ce6",
  bienvenida: "Para ti, Agarfa ❤️",
  final: "Gracias por abrir cada día. Este enero era para ti. Te quiero. — Olmo",

  dias: {
    1:  { t: "Una de nuestras primeras fotos juntos", b: [] },
    2:  { t: "Audio de buenos días", b: [
          { tipo: "audio", titulo: "Un audio para ti 🎧", src: "media/a-c24e08.mp3" } ] },
    3:  { t: "Nuestra canción", b: [
          { tipo: "cancion", spotify: "track/1gYipuSzUpI6BENbGrgeid", texto: "Esta canción es nuestra." } ] },
    4:  { t: "Vale: cena donde tú elijas", b: [ { tipo: "vale", id: "cena" } ] },
    5:  { t: "Una carta para ti", b: [
          { tipo: "carta", texto: "Te quiero mucho mi amor, eres el amor de mi vida y por mil veces que nos enfademos mil una nos vamos a arreglar. Eres lo más bonito que hay en el mundo, te amo. Tranquila que los regalitos van mejorando poco a poco…" } ] },
    6:  { t: "Mapa de nuestra historia", b: [] },
    7:  { t: "Vale: masaje de 30 minutos", b: [ { tipo: "vale", id: "masaje" } ] },
    8:  { t: "Nuestras fotos más tontas", b: [] },
    9:  { t: "Cuándo supe que me gustabas", b: [] },
    10: { t: "¿Cuánto sabes de nosotros?", b: [] },
    11: { t: "Vale: tarde de peli", b: [ { tipo: "vale", id: "peli" } ] },
    12: { t: "Canciones que me recuerdan a ti", b: [] },
    13: { t: "Razones por las que te quiero", b: [
          { tipo: "lista", titulo: "Razones por las que te quiero", items: [
            "Por tu oreja izquierda",
            "Por tu culito",
            "Porque eres pequeña",
            "Porque soy tu Olmi",
            "Porque eres mi Angis",
            "Te quiero un montón",
            "Hay mil más, y si sigo nunca acabo" ] } ] },
    14: { t: "Un vídeo para ti", b: [
          { tipo: "video", src: "media/v-7f3a91.mp4", poster: "media/p-e610c2.jpg" } ] },
    15: { t: "Vale: desayuno en la cama", b: [ { tipo: "vale", id: "desayuno" } ] },
    16: { t: "Nuestro primer mensaje", b: [] },
    17: { t: "Vale: plan sorpresa", b: [ { tipo: "vale", id: "plan" } ] },
    18: { t: "Audio de buenas noches", b: [
          { tipo: "audio", titulo: "Un audio para ti 🎧", src: "media/a-91bd55.mp3" } ] },
    19: { t: "Algunas de mis fotos favoritas", b: [
          { tipo: "galeria", titulo: "Algunas de mis fotos favoritas", fotos: [
            { src: "media/f-b81f.jpg" }, { src: "media/f-d307.jpg" }, { src: "media/f-4a9c.jpg" },
            { src: "media/f-6e12.jpg" }, { src: "media/f-f0a5.jpg" }, { src: "media/f-2c77.jpg" },
            { src: "media/f-95db.jpg" } ] } ] },
    20: { t: "Vale: hoy tienes razón en todo", b: [ { tipo: "vale", id: "razon" } ] },
    21: { t: "Cosas que quiero hacer contigo este año", b: [] },
    22: { t: "Puzzle", b: [] },
    23: { t: "Vale especial: cancelar un enfado", b: [ { tipo: "vale", id: "enfado" } ] },
    24: { t: "Una anécdota nuestra", b: [] },
    25: { t: "Mensajes de la gente que nos quiere", b: [] },
    26: { t: "Vale: día libre de tareas", b: [ { tipo: "vale", id: "libre" } ] },
    27: { t: "Ábrelo cuando estés triste", b: [] },
    28: { t: "Foto recreada", b: [] },
    29: { t: "Vale: cocinamos juntos", b: [ { tipo: "vale", id: "cocinar" } ] },
    30: { t: "Lo que imagino de nuestro futuro", b: [] },
    31: { t: "Gran final", b: [] }
  },

  vales: {
    cena:     { emoji: "🍽️", t: "Cena en el restaurante que tú elijas", d: "Tú eliges el sitio, yo pongo el plan, la compañía y la cuenta." },
    masaje:   { emoji: "💆", t: "Masaje de 30 minutos", d: "Treinta minutos de masaje sin prisas, con la música que tú quieras." },
    peli:     { emoji: "🎬", t: "Tarde de peli", d: "La peli y los snacks los eliges tú. Manta, sofá y cero quejas." },
    desayuno: { emoji: "🥐", t: "Desayuno en la cama", d: "Desayuno preparado por mí y servido en la cama, como se merece una reina." },
    plan:     { emoji: "🎁", t: "Plan sorpresa organizado por mí", d: "Un plan que organizo yo entero. Tú solo tienes que venir y disfrutar." },
    razon:    { emoji: "👑", t: "Hoy tienes razón en todo", d: "Durante un día entero, tienes razón en todo. Sí, en todo." },
    enfado:   { emoji: "🤗", t: "Cancelar un enfado al instante", infinito: true,
                d: "Válido para terminar cualquier enfado en el momento. Se puede usar infinitas veces. Olmo se compromete a dar un abrazo inmediatamente." },
    libre:    { emoji: "🧹", t: "Un día libre de tareas", d: "Un día sin tareas: yo me encargo de todo." },
    cocinar:  { emoji: "🍳", t: "Cocinamos juntos tu comida favorita", d: "Elegimos tu comida favorita y la cocinamos juntos, mano a mano." }
  }
};
