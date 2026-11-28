/* 12 envoltorios distintos (SVG, viewBox 100x100). bg = fondo de la casilla; dark = número blanco.
   El grupo .lid es la tapa/solapa: se mueve al desenvolver. */
(function () {
  var W = "#8B2E3F", R = "#E8A0A8", RL = "#F9E4E7", G = "#C9A96E", C = "#FFF8F3", H = "#4F7A5A";
  var heart = function (x, y, s, f) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M0 6C-9-2-6-10 0-5C6-10 9-2 0 6Z" fill="' + f + '"/>'; };
  var bow = function (x, y, f) { return '<g class="bow"><ellipse cx="' + (x - 9) + '" cy="' + y + '" rx="9" ry="5.5" transform="rotate(-24 ' + (x - 9) + ' ' + y + ')" fill="' + f + '"/><ellipse cx="' + (x + 9) + '" cy="' + y + '" rx="9" ry="5.5" transform="rotate(24 ' + (x + 9) + ' ' + y + ')" fill="' + f + '"/><circle cx="' + x + '" cy="' + (y + 1) + '" r="4" fill="' + f + '" stroke="rgba(0,0,0,.12)"/></g>'; };
  var stars = "";
  window.WRAPS = [
    /* 1 caja regalo, papel rosa con corazoncitos */
    { bg: "linear-gradient(160deg,#F9E4E7,#F2C9D0)", dark: false, svg:
      '<rect x="16" y="42" width="68" height="44" rx="5" fill="' + RL + '" stroke="' + R + '"/>' + heart(28, 56, 1.1, R) + heart(70, 58, 1.1, R) + heart(30, 76, .9, R) + heart(68, 78, .9, R) +
      '<rect x="45" y="42" width="10" height="44" fill="' + W + '"/><g class="lid"><rect x="12" y="30" width="76" height="14" rx="5" fill="#F4C7CD" stroke="' + R + '"/><rect x="45" y="30" width="10" height="14" fill="' + W + '"/>' + bow(50, 25, W) + '</g>' },
    /* 2 sobre cerrado con sello de lacre */
    { bg: "linear-gradient(160deg,#FFF1E6,#F6DFD2)", dark: false, svg:
      '<rect x="12" y="26" width="76" height="52" rx="5" fill="' + C + '" stroke="' + R + '" stroke-width="1.5"/><path d="M12 76L40 52M88 76L60 52" stroke="' + R + '" fill="none"/><g class="lid"><path d="M12 28L50 58L88 28Z" fill="' + RL + '" stroke="' + R + '" stroke-width="1.5" stroke-linejoin="round"/></g><circle cx="50" cy="58" r="9" fill="' + W + '"/>' + heart(50, 56, .8, C) },
    /* 3 corazón envuelto como caramelo */
    { bg: "linear-gradient(160deg,#F9E4E7,#F4D3D8)", dark: false, svg:
      '<path d="M6 52L24 46L24 66Z" fill="#D8808C"/><path d="M94 52L76 46L76 66Z" fill="#D8808C"/><path d="M50 78C20 60 14 38 30 30C40 26 48 32 50 38C52 32 60 26 70 30C86 38 80 58 50 78Z" fill="' + R + '" stroke="#D8808C"/><path d="M30 38C34 34 40 36 42 42" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".6"/>' },
    /* 4 caja burdeos con lazo dorado */
    { bg: "linear-gradient(160deg,#F3D5D9,#E9BCC3)", dark: true, svg:
      '<rect x="16" y="42" width="68" height="44" rx="5" fill="' + W + '"/><rect x="16" y="62" width="68" height="8" fill="' + G + '"/><g class="lid"><rect x="12" y="30" width="76" height="14" rx="5" fill="#6E2131"/><rect x="12" y="35" width="76" height="4" fill="' + G + '"/>' + bow(50, 25, G) + '</g>' },
    /* 5 bombón corazón en papel dorado */
    { bg: "linear-gradient(160deg,#FFF1E6,#F4E2C8)", dark: false, svg:
      '<path d="M4 50L22 42L22 64Z" fill="#B8955A"/><path d="M96 50L78 42L78 64Z" fill="#B8955A"/><ellipse cx="50" cy="52" rx="32" ry="26" fill="' + G + '"/><path d="M26 40C32 34 38 36 40 44M34 66L40 54M58 70L62 56M70 38L74 46" stroke="#E6CC96" stroke-width="2" stroke-linecap="round" fill="none"/>' + heart(50, 70, 1.3, "#B8955A") },
    /* 6 bola de Navidad rosa con corazón y brillo */
    { bg: "linear-gradient(160deg,#FFF1E6,#F9E4E7)", dark: false, svg:
      '<path d="M50 24C46 14 56 10 58 18" stroke="' + G + '" stroke-width="2" fill="none"/><rect x="42" y="22" width="16" height="9" rx="2" fill="' + G + '"/><circle cx="50" cy="60" r="29" fill="' + R + '"/><ellipse cx="38" cy="48" rx="7" ry="11" transform="rotate(25 38 48)" fill="#fff" opacity=".45"/>' + heart(64, 76, 1.2, W) },
    /* 7 caja alargada con papel de rayas */
    { bg: "linear-gradient(160deg,#FFF1E6,#F2DDD0)", dark: false, svg:
      '<g><rect x="8" y="36" width="84" height="42" rx="4" fill="' + C + '"/>' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return '<rect x="' + (10 + i * 11) + '" y="36" width="5.5" height="42" fill="' + R + '"/>'; }).join("") + '</g><rect x="8" y="52" width="84" height="8" fill="' + W + '" opacity=".9"/><g class="lid"><rect x="6" y="28" width="88" height="10" rx="3" fill="' + RL + '" stroke="' + R + '"/>' + bow(50, 24, W) + '</g>' },
    /* 8 calcetín navideño con corazón bordado */
    { bg: "linear-gradient(160deg,#F9E4E7,#F0CBD1)", dark: true, svg:
      '<path d="M32 18H62V50Q62 58 70 62L82 68Q90 73 86 82L82 88Q78 94 70 90L34 72Q26 68 28 58Z" fill="' + W + '"/><g class="lid"><rect x="28" y="10" width="38" height="14" rx="5" fill="' + C + '"/></g>' + heart(46, 40, 1.4, G) + '<path d="M34 54L60 54" stroke="' + G + '" stroke-dasharray="3 3" fill="none"/>' },
    /* 9 estrella dorada envuelta */
    { bg: "linear-gradient(160deg,#F3D5D9,#F4E2C8)", dark: false, svg:
      '<polygon points="50,12 61,38 89,40 67,58 75,86 50,70 25,86 33,58 11,40 39,38" fill="' + G + '" stroke="#B8955A" stroke-linejoin="round"/><polygon points="50,24 56,40 72,41 60,51 64,67 50,58 36,67 40,51 28,41 44,40" fill="#E6CC96" opacity=".6"/><g class="lid">' + bow(50, 12, W) + '</g>' },
    /* 10 tarro de cristal con corazones */
    { bg: "linear-gradient(160deg,#FFF1E6,#F9E4E7)", dark: false, svg:
      '<rect x="24" y="30" width="52" height="56" rx="12" fill="#fff" opacity=".7" stroke="#CDBFB8"/>' + heart(40, 74, 1.5, R) + heart(58, 76, 1.5, W) + heart(48, 64, 1.2, R) + heart(62, 60, 1.1, "#D8808C") + heart(38, 56, 1, W) + '<g class="lid"><rect x="28" y="18" width="44" height="13" rx="3" fill="' + G + '"/></g>' },
    /* 11 paquete de cuerda de yute con acebo */
    { bg: "linear-gradient(160deg,#F3E8DA,#E8D3B8)", dark: true, svg:
      '<rect x="16" y="32" width="68" height="54" rx="4" fill="#B98F63"/><path d="M16 59H84M50 32V86" stroke="#8A6A45" stroke-width="3" stroke-dasharray="4 2" fill="none"/><g class="lid"><ellipse cx="44" cy="30" rx="9" ry="4.5" transform="rotate(-25 44 30)" fill="' + H + '"/><ellipse cx="58" cy="30" rx="9" ry="4.5" transform="rotate(25 58 30)" fill="' + H + '"/><circle cx="48" cy="33" r="3.2" fill="' + W + '"/><circle cx="54" cy="33" r="3.2" fill="' + W + '"/><circle cx="51" cy="37" r="3.2" fill="' + W + '"/></g>' },
    /* 12 corazón grande acolchado */
    { bg: "linear-gradient(160deg,#FFF1E6,#F9E4E7)", dark: false, svg:
      '<defs><clipPath id="qh"><path d="M50 88C12 64 4 36 22 22C35 13 47 20 50 29C53 20 65 13 78 22C96 36 88 64 50 88Z"/></clipPath></defs><path d="M50 88C12 64 4 36 22 22C35 13 47 20 50 29C53 20 65 13 78 22C96 36 88 64 50 88Z" fill="' + R + '"/><g clip-path="url(#qh)" stroke="#fff" stroke-opacity=".55" stroke-width="1.4">' + [-40, -20, 0, 20, 40, 60, 80, 100].map(function (o) { return '<path d="M' + o + ' 0L' + (o + 100) + ' 100M' + (o + 100) + ' 0L' + o + ' 100"/>'; }).join("") + '</g><path d="M50 82C16 61 9 36 25 25" fill="none" stroke="#fff" stroke-dasharray="3 3" opacity=".7"/>' }
  ];
})();
