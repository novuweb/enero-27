/* ============================================================
   PANEL ADMIN (solo para Olmo): se abre escribiendo la contraseña de admin en la pantalla de acceso.
   - Vista previa: simula cualquier día (0 = antes del 1/12, 31 = todo abierto) y ve el calendario como ella.
   - Editar: añade / cambia / reordena / borra bloques de cualquier día. Se guarda SOLO en este móvil.
   - Publicar: sube los cambios al repositorio (GitHub) con una clave guardada en este móvil; la web real los carga desde edits.json.
   Nada de esto altera lo que ve ella: su pantalla sigue leyendo days.js tal cual.
   ============================================================ */
(function () {
  "use strict";
  const KEY = "e27_admin_edits";
  const TYPES = [
    ["carta", "Carta"], ["foto", "Foto"], ["galeria", "Galería de fotos"], ["audio", "Audio"], ["video", "Vídeo"],
    ["cancion", "Canción (Spotify)"], ["playlist", "Playlist (Spotify)"], ["lista", "Lista (razones…)"], ["vale", "Vale"],
    ["quiz", "Quiz"], ["puzzle", "Puzzle con foto"], ["antes_despues", "Antes y después"], ["sobre_secreto", "Sobre «ábrelo cuando…»"]
  ];
  const NAME = Object.fromEntries(TYPES);
  const $ = (s, r) => (r || document).querySelector(s);
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));

  let app, E, ORIG, edits, panel, fab, state = { tab: "vista", day: 1, editing: null };

  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { dias: {}, vales: {} }; } catch (e) { return { dias: {}, vales: {} }; } };
  const persist = () => {
    try { localStorage.setItem(KEY, JSON.stringify(edits)); }
    catch (e) { app.toast("No cabe más en este móvil: exporta y vacía los cambios."); }
  };

  /* ---------- API que llama app.js ---------- */
  window.E27ADMIN = {
    start(api) {
      if (panel) return;
      app = api; E = app.E; ORIG = { dias: clone(E.dias), vales: clone(E.vales) };
      edits = load();
      Object.keys(edits.dias).forEach((n) => { E.dias[n] = edits.dias[n]; });
      Object.assign(E.vales, edits.vales || {});
      app.setSim(app.getSim() == null ? 31 : app.getSim());
      build();
    }
  };

  /* ---------- helpers de datos ---------- */
  const day = () => E.dias[state.day];
  function saveDay() { edits.dias[state.day] = clone(day()); persist(); app.renderCal(); }
  function resetDay() { E.dias[state.day] = clone(ORIG.dias[state.day]); delete edits.dias[state.day]; persist(); app.renderCal(); }
  const isChanged = (n) => JSON.stringify(edits.dias[n] || null) !== "null";
  function spotifyId(url, kind) {
    const m = String(url).match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|playlist|album)\/([A-Za-z0-9]+)/);
    return m ? `${m[1]}/${m[2]}` : (/^(track|playlist|album)\/[A-Za-z0-9]+$/.test(url.trim()) ? url.trim() : "");
  }
  /** Lee un archivo local: fotos → JPEG comprimido (se guarda); audio/vídeo → solo para esta sesión (hay que pasarlos). */
  async function fileToSrc(file) {
    if (file.type.startsWith("image/")) {
      const bmp = await createImageBitmap(file), s = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
      const c = document.createElement("canvas"); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      return { src: c.toDataURL("image/jpeg", 0.82), _name: file.name, _local: "img" };
    }
    return { src: URL.createObjectURL(file), _name: file.name, _local: "tmp" };
  }

  /* ---------- UI ---------- */
  function build() {
    fab = h("button", "adm-fab", "⚙ Admin"); fab.type = "button";
    fab.addEventListener("click", () => { panel.hidden = false; render(); });
    panel = h("aside", "adm"); panel.hidden = true; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Panel admin");
    document.body.append(fab, panel);
  }
  function render() {
    panel.innerHTML = "";
    const top = h("div", "adm-top", `<strong>Panel admin</strong>`);
    const close = h("button", "adm-x", "×"); close.type = "button"; close.setAttribute("aria-label", "Cerrar"); close.onclick = () => (panel.hidden = true);
    top.appendChild(close);
    const tabs = h("div", "adm-tabs");
    [["vista", "Vista previa"], ["editar", "Editar días"], ["exportar", "Publicar"]].forEach(([k, l]) => {
      const b = h("button", state.tab === k ? "on" : "", l); b.type = "button"; b.onclick = () => { state.tab = k; state.editing = null; render(); }; tabs.appendChild(b);
    });
    const body = h("div", "adm-body");
    panel.append(top, tabs, body);
    ({ vista: tabVista, editar: tabEditar, exportar: tabExport })[state.tab](body);
  }

  function tabVista(b) {
    const sim = app.getSim();
    b.innerHTML = `<p class="adm-help">Mira el calendario como lo vería ella. Los cambios de aquí no afectan a su móvil.</p>
      <label class="adm-l">Día simulado: <b id="adm-simv">${sim === 0 ? "antes del 1 de diciembre" : sim === 31 ? "todo abierto (31)" : "día " + sim}</b>
      <input id="adm-sim" type="range" min="0" max="31" value="${sim}"></label>
      <div class="adm-row"><button type="button" class="adm-b" id="adm-ver">Ver el calendario</button>
      <button type="button" class="adm-b ghost" id="adm-real">Usar la fecha real</button></div>
      <hr><p class="adm-help">Reinicia lo que has abierto y canjeado en <b>este</b> móvil para volver a probar desde cero.</p>
      <button type="button" class="adm-b ghost" id="adm-reset">Reiniciar abiertos y vales</button>
      <hr><button type="button" class="adm-b ghost" id="adm-out">Salir del modo admin</button>`;
    const r = $("#adm-sim", b);
    r.oninput = () => { app.setSim(+r.value); $("#adm-simv", b).textContent = +r.value === 0 ? "antes del 1 de diciembre" : +r.value === 31 ? "todo abierto (31)" : "día " + r.value; };
    $("#adm-ver", b).onclick = () => (panel.hidden = true);
    $("#adm-real", b).onclick = () => { app.setSim(null); app.toast("Usando la fecha real"); render(); };
    $("#adm-reset", b).onclick = () => { localStorage.removeItem("e27_abiertos"); localStorage.removeItem("e27_vales"); app.renderCal(); app.toast("Reiniciado"); };
    $("#adm-out", b).onclick = () => { localStorage.setItem("e27_admin", "false"); location.reload(); };
  }

  function summary(x) {
    switch (x.tipo) {
      case "carta": return (x.texto || "").slice(0, 60);
      case "lista": return `${x.titulo || ""} (${(x.items || []).length})`;
      case "foto": return x.pie || x._name || x.src;
      case "galeria": return `${(x.fotos || []).length} fotos`;
      case "audio": case "video": return x._name || x.titulo || x.src;
      case "cancion": case "playlist": return x.spotify;
      case "vale": return (E.vales[x.id] || {}).t || x.id;
      case "quiz": return `${(x.preguntas || []).length} preguntas`;
      case "sobre_secreto": return x.boton || "";
      default: return "";
    }
  }
  const pending = (x) => JSON.stringify(x).includes('"_local":"tmp"');

  function tabEditar(b) {
    if (state.editing) return form(b);
    const sel = h("select", "adm-in");
    for (let n = 1; n <= 31; n++) sel.appendChild(new Option(`Día ${n}${isChanged(n) ? " ✎" : ""} · ${E.dias[n].t}`, n, false, n === state.day));
    sel.onchange = () => { state.day = +sel.value; render(); };
    const t = h("input", "adm-in"); t.value = day().t; t.placeholder = "Título del día"; t.onchange = () => { day().t = t.value; saveDay(); };
    b.append(h("label", "adm-l", "Día"), sel, h("label", "adm-l", "Título"), t);
    const list = h("div", "adm-list");
    if (!day().b.length) list.appendChild(h("p", "adm-help", "Este día está vacío: saldrá «se está envolviendo».") );
    day().b.forEach((x, i) => {
      const row = h("div", "adm-item", `<div><b>${esc(NAME[x.tipo] || x.tipo)}</b>${pending(x) ? ' <em class="adm-warn">archivo sin subir</em>' : ""}<br><small>${esc(summary(x))}</small></div>`);
      const act = h("div", "adm-act");
      [["👁", "Ver", () => app.openModal(day().t, app.renderBlock(x))], ["↑", "Subir", () => move(i, -1)], ["↓", "Bajar", () => move(i, 1)],
       ["✎", "Editar", () => { state.editing = { i, data: clone(x) }; render(); }], ["🗑", "Borrar", () => { if (confirm("¿Borrar este bloque?")) { day().b.splice(i, 1); saveDay(); render(); } }]]
        .forEach(([ic, lab, fn]) => { const bt = h("button", "", ic); bt.type = "button"; bt.title = lab; bt.setAttribute("aria-label", lab); bt.onclick = fn; act.appendChild(bt); });
      row.appendChild(act); list.appendChild(row);
    });
    b.appendChild(list);
    const add = h("select", "adm-in"); add.appendChild(new Option("+ Añadir bloque…", ""));
    TYPES.forEach(([k, l]) => add.appendChild(new Option(l, k)));
    add.onchange = () => { if (add.value) { state.editing = { i: -1, data: blank(add.value) }; render(); } };
    b.appendChild(add);
    if (isChanged(state.day)) { const rs = h("button", "adm-b ghost", "Deshacer cambios de este día"); rs.type = "button"; rs.onclick = () => { if (confirm("¿Volver al contenido original de este día?")) { resetDay(); render(); } }; b.appendChild(rs); }
  }
  function move(i, d) { const a = day().b, j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; saveDay(); render(); }
  function blank(tipo) {
    return ({
      carta: { tipo, texto: "" }, foto: { tipo, src: "", pie: "" }, galeria: { tipo, titulo: "", fotos: [] }, audio: { tipo, titulo: "Un audio para ti 🎧", src: "" },
      video: { tipo, src: "" }, cancion: { tipo, spotify: "", texto: "" }, playlist: { tipo, spotify: "", texto: "" }, lista: { tipo, titulo: "", items: [] },
      vale: { tipo, id: "" }, quiz: { tipo, preguntas: [], premio: "" }, puzzle: { tipo, src: "", mensaje: "" }, antes_despues: { tipo, antes: "", despues: "" },
      sobre_secreto: { tipo, boton: "Ábrelo solo cuando estés triste 💌", bloques: [{ tipo: "carta", texto: "" }] }
    })[tipo];
  }

  /* ---------- formulario de bloque ---------- */
  function field(parent, label, el) { parent.append(h("label", "adm-l", label), el); return el; }
  function text(v, ph, rows) { const e = rows ? h("textarea", "adm-in") : h("input", "adm-in"); if (rows) e.rows = rows; e.value = v || ""; if (ph) e.placeholder = ph; return e; }
  function filePick(parent, label, accept, get, set, multiple) {
    const wrap = h("div", "adm-file");
    const cur = h("small", "adm-help", get() ? `Actual: ${esc(String(get()).startsWith("data:") ? "foto elegida" : get()._name || get())}` : "Sin archivo");
    const inp = h("input"); inp.type = "file"; inp.accept = accept; if (multiple) inp.multiple = true;
    inp.onchange = async () => { const fs = [...inp.files]; if (!fs.length) return; const out = []; for (const f of fs) out.push(await fileToSrc(f)); set(multiple ? out : out[0]); cur.textContent = `Elegido: ${fs.map((f) => f.name).join(", ")}`; };
    wrap.append(cur, inp); parent.append(h("label", "adm-l", label), wrap);
    return wrap;
  }
  function form(b) {
    const { i, data } = state.editing, x = data;
    b.append(h("p", "adm-help", `<b>${i < 0 ? "Nuevo" : "Editar"}: ${esc(NAME[x.tipo])}</b> · día ${state.day}`));
    const get = {};
    const T = x.tipo;
    if (T === "carta") get.texto = field(b, "Texto de la carta", text(x.texto, "", 9));
    if (T === "lista") { get.titulo = field(b, "Título", text(x.titulo)); get.items = field(b, "Una razón por línea", text((x.items || []).join("\n"), "", 8)); }
    if (T === "cancion" || T === "playlist") {
      get.url = field(b, "Enlace de Spotify", text(x.spotify ? "https://open.spotify.com/" + x.spotify : "", "https://open.spotify.com/track/…"));
      get.texto = field(b, "Texto (opcional)", text(x.texto));
    }
    if (T === "foto") {
      filePick(b, "Foto del móvil", "image/*", () => x.src, (r) => { x.src = r.src; x._name = r._name; x._local = r._local; });
      get.ruta = field(b, "o ruta ya subida (media/…)", text(x._local ? "" : x.src, "media/f-xxxx.jpg"));
      get.pie = field(b, "Pie de foto", text(x.pie));
    }
    if (T === "galeria") {
      get.titulo = field(b, "Título", text(x.titulo));
      filePick(b, "Añadir fotos", "image/*", () => "", (rs) => { x.fotos = (x.fotos || []).concat(rs); b.querySelector(".adm-cnt").textContent = `${x.fotos.length} fotos`; }, true);
      b.append(h("small", "adm-help adm-cnt", `${(x.fotos || []).length} fotos`));
    }
    if (T === "audio") { get.titulo = field(b, "Título", text(x.titulo)); filePick(b, "Audio del móvil", "audio/*", () => x.src, (r) => Object.assign(x, r)); get.ruta = field(b, "o ruta ya subida", text(x._local ? "" : x.src, "media/a-xxxx.mp3")); }
    if (T === "video") { filePick(b, "Vídeo del móvil", "video/*", () => x.src, (r) => Object.assign(x, r)); get.ruta = field(b, "o ruta ya subida", text(x._local ? "" : x.src, "media/v-xxxx.mp4")); }
    if (T === "puzzle") { filePick(b, "Foto del puzzle", "image/*", () => x.src, (r) => Object.assign(x, r)); get.mensaje = field(b, "Mensaje al resolverlo", text(x.mensaje)); }
    if (T === "antes_despues") {
      filePick(b, "Foto «antes»", "image/*", () => x.antes, (r) => { x.antes = r.src; x._nameA = r._name; x._local = r._local; });
      filePick(b, "Foto «después»", "image/*", () => x.despues, (r) => { x.despues = r.src; x._nameB = r._name; x._local = r._local; });
    }
    if (T === "vale") {
      const s = h("select", "adm-in"); s.appendChild(new Option("Elige un vale…", ""));
      Object.keys(E.vales).forEach((k) => s.appendChild(new Option(`${E.vales[k].emoji} ${E.vales[k].t}`, k, false, k === x.id)));
      s.appendChild(new Option("➕ Crear un vale nuevo", "__new")); get.vale = field(b, "Vale", s);
      const nv = h("div", "adm-new"); nv.hidden = true;
      get.ne = field(nv, "Emoji", text("🎁")); get.nt = field(nv, "Título", text("")); get.nd = field(nv, "Descripción", text("", "", 3));
      const inf = h("input"); inf.type = "checkbox"; get.ni = inf; nv.append(h("label", "adm-l", ""), inf, h("small", "adm-help", " Se puede usar infinitas veces"));
      b.appendChild(nv); s.onchange = () => (nv.hidden = s.value !== "__new");
    }
    if (T === "quiz") {
      get.pre = field(b, "Una pregunta por línea: Pregunta | opción | opción* | opción  (la correcta lleva *)",
        text((x.preguntas || []).map((q) => [q.p].concat(q.o.map((o, k) => (k === q.c ? o + "*" : o))).join(" | ")).join("\n"), "", 8));
      get.premio = field(b, "Mensaje si acierta todo", text(x.premio));
    }
    if (T === "sobre_secreto") { get.boton = field(b, "Texto del sobre", text(x.boton)); get.carta = field(b, "Mensaje secreto", text(((x.bloques || [])[0] || {}).texto, "", 7)); }

    const row = h("div", "adm-row");
    const ok = h("button", "adm-b", "Guardar"); ok.type = "button";
    const no = h("button", "adm-b ghost", "Cancelar"); no.type = "button";
    const pv = h("button", "adm-b ghost", "Ver cómo queda"); pv.type = "button";
    const collect = () => {
      const o = clone(x), v = (k) => (get[k] ? get[k].value : "");
      if (T === "carta") o.texto = v("texto");
      if (T === "lista") { o.titulo = v("titulo"); o.items = v("items").split("\n").map((s) => s.trim()).filter(Boolean); }
      if (T === "cancion" || T === "playlist") { o.spotify = spotifyId(v("url")); o.texto = v("texto"); if (!o.spotify) return { err: "Pega un enlace de Spotify válido." }; }
      if (T === "foto") { o.pie = v("pie"); if (v("ruta").trim()) { o.src = v("ruta").trim(); delete o._local; } if (!o.src) return { err: "Elige una foto." }; }
      if (T === "galeria") { o.titulo = v("titulo"); if (!(o.fotos || []).length) return { err: "Añade al menos una foto." }; }
      if (T === "audio") { o.titulo = v("titulo"); if (v("ruta").trim()) { o.src = v("ruta").trim(); delete o._local; } if (!o.src) return { err: "Elige un audio." }; }
      if (T === "video") { if (v("ruta").trim()) { o.src = v("ruta").trim(); delete o._local; } if (!o.src) return { err: "Elige un vídeo." }; }
      if (T === "puzzle") { o.mensaje = v("mensaje"); if (!o.src) return { err: "Elige una foto." }; }
      if (T === "antes_despues" && !(o.antes && o.despues)) return { err: "Elige las dos fotos." };
      if (T === "vale") {
        if (get.vale.value === "__new") {
          if (!get.nt.value.trim()) return { err: "Ponle título al vale." };
          const id = "v" + Date.now().toString(36);
          E.vales[id] = { emoji: get.ne.value || "🎁", t: get.nt.value.trim(), d: get.nd.value.trim() }; if (get.ni.checked) E.vales[id].infinito = true;
          edits.vales[id] = E.vales[id]; o.id = id;
        } else { o.id = get.vale.value; if (!o.id) return { err: "Elige un vale." }; }
      }
      if (T === "quiz") {
        o.premio = v("premio");
        o.preguntas = v("pre").split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
          const p = l.split("|").map((s) => s.trim()), q = p.shift(); let c = p.findIndex((s) => s.endsWith("*")); const opts = p.map((s) => s.replace(/\*$/, "").trim());
          return { p: q, o: opts, c: c < 0 ? 0 : c };
        }).filter((q) => q.p && q.o.length >= 2);
        if (!o.preguntas.length) return { err: "Escribe al menos una pregunta con 2 opciones." };
      }
      if (T === "sobre_secreto") { o.boton = v("boton"); o.bloques = [{ tipo: "carta", texto: v("carta") }]; }
      if (T === "carta" && !o.texto.trim()) return { err: "Escribe la carta." };
      return { o };
    };
    ok.onclick = () => { const r = collect(); if (r.err) return app.toast(r.err); if (i < 0) day().b.push(r.o); else day().b[i] = r.o; saveDay(); state.editing = null; render(); app.toast("Guardado"); };
    no.onclick = () => { state.editing = null; render(); };
    pv.onclick = () => { const r = collect(); if (r.err) return app.toast(r.err); app.openModal(day().t, app.renderBlock(r.o)); };
    row.append(ok, pv, no); b.appendChild(row);
  }

  /* ---------- publicar ---------- */
  const GH = "e27_gh_token", REPO = "novuweb/enero-27";
  const clean = (o) => { // quita los campos internos (_name, _local…) antes de publicar
    if (Array.isArray(o)) return o.map(clean);
    if (o && typeof o === "object") { const r = {}; Object.keys(o).forEach((k) => { if (!k.startsWith("_")) r[k] = clean(o[k]); }); return r; }
    return o;
  };
  const b64utf8 = (str) => btoa(unescape(encodeURIComponent(str)));
  const rand = () => Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 4);
  function bytesToB64(buf) { let s = ""; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); }
  const EXT = { "image/jpeg": "jpg", "image/png": "png", "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/aac": "aac", "audio/wav": "wav", "audio/webm": "webm", "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };

  async function gh(path, opts) {
    const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${path}`, Object.assign({ headers: { Authorization: "Bearer " + localStorage.getItem(GH), Accept: "application/vnd.github+json", "Content-Type": "application/json" } }, opts));
    if (r.status === 401 || r.status === 403) throw new Error("GitHub no acepta la clave (¿caducada o sin permiso de escritura?). Crea otra y pégala de nuevo.");
    return r;
  }
  async function putFile(path, contentB64, sha, msg) {
    const r = await gh(path, { method: "PUT", body: JSON.stringify({ message: msg, content: contentB64, sha: sha || undefined }) });
    if (!r.ok) { const t = await r.text(); throw new Error(`No se pudo subir ${path} (${r.status}). ${t.slice(0, 120)}`); }
    return r.json();
  }

  async function publish(log) {
    const dias = clone(edits.dias), vales = clone(edits.vales || {});
    if (!Object.keys(dias).length && !Object.keys(vales).length) throw new Error("No hay cambios que publicar.");
    // 1) subir las fotos / audios / vídeos nuevos a media/
    const jobs = [];
    const walk = (o) => {
      if (Array.isArray(o)) return o.forEach(walk);
      if (o && typeof o === "object") Object.keys(o).forEach((k) => {
        const v = o[k];
        if (typeof v === "string" && (v.startsWith("data:") || v.startsWith("blob:"))) jobs.push({ o, k, v, name: o._name || o._nameA || o._nameB || "" });
        else walk(v);
      });
    };
    walk(dias);
    let n = 0;
    for (const j of jobs) {
      n++; log(`Subiendo archivo ${n} de ${jobs.length}…`);
      let b64, type;
      if (j.v.startsWith("data:")) { type = j.v.slice(5, j.v.indexOf(";")); b64 = j.v.slice(j.v.indexOf(",") + 1); }
      else {
        let res; try { res = await fetch(j.v); } catch (e) { res = null; }
        if (!res || !res.ok) throw new Error(`El archivo «${j.name || "sin nombre"}» ya no está en la memoria del móvil. Vuelve a elegirlo en su bloque y publica otra vez.`);
        const blob = await res.blob(); type = blob.type; b64 = bytesToB64(await blob.arrayBuffer());
      }
      const ext = EXT[type] || (j.name.split(".").pop() || "bin").toLowerCase();
      const pre = type.startsWith("audio") ? "a" : type.startsWith("video") ? "v" : "f";
      const path = `media/${pre}-${rand()}.${ext}`;
      await putFile(path, b64, null, "Admin: subir " + path);
      j.o[j.k] = path;
    }
    // 2) mezclar con lo ya publicado y guardar edits.json
    log("Guardando los cambios…");
    let base = { dias: {}, vales: {} }, sha;
    const cur = await gh("edits.json");
    if (cur.ok) { const d = await cur.json(); sha = d.sha; try { base = JSON.parse(decodeURIComponent(escape(atob(d.content.replace(/\n/g, ""))))); } catch (e) {} }
    const out = { v: Date.now(), dias: Object.assign({}, base.dias || {}, clean(dias)), vales: Object.assign({}, base.vales || {}, clean(vales)) };
    await putFile("edits.json", b64utf8(JSON.stringify(out, null, 1)), sha, "Admin: publicar cambios del calendario");
    // lo subido ya es definitivo: las rutas de media/ sustituyen a las temporales también en local
    Object.keys(dias).forEach((k) => { edits.dias[k] = dias[k]; E.dias[k] = clone(dias[k]); });
    persist(); app.renderCal();
    return out.v;
  }
  async function waitLive(v, log) {
    for (let i = 0; i < 30; i++) {
      try { const r = await fetch("edits.json?_=" + Date.now(), { cache: "no-store" }); if (r.ok && (await r.json()).v === v) return true; } catch (e) {}
      log(`Publicado en GitHub. Esperando a que la web lo muestre… (${i * 8}s)`);
      await new Promise((r) => setTimeout(r, 8000));
    }
    return false;
  }

  function exportData(withImages) {
    const out = { cambios: { dias: clone(edits.dias), vales: clone(edits.vales || {}) }, archivosPendientes: [] };
    const walk = (o, where) => {
      if (Array.isArray(o)) return o.forEach((v) => walk(v, where));
      if (o && typeof o === "object") {
        Object.keys(o).forEach((k) => {
          const v = o[k];
          if (typeof v === "string" && v.startsWith("data:") && !withImages) { out.archivosPendientes.push({ donde: where, tipo: "foto", nombre: o._name || "foto" }); o[k] = `[[foto: ${o._name || "foto"}]]`; }
          else if (typeof v === "string" && v.startsWith("blob:")) { out.archivosPendientes.push({ donde: where, tipo: "audio/vídeo", nombre: o._name || "archivo" }); o[k] = `[[archivo: ${o._name || "archivo"}]]`; }
          else walk(v, where);
        });
      }
    };
    Object.keys(out.cambios.dias).forEach((n) => walk(out.cambios.dias[n], "día " + n));
    return out;
  }
  function tabExport(b) {
    const ch = Object.keys(edits.dias), nv = Object.keys(edits.vales || {}).length;
    b.innerHTML = `<p class="adm-help">Lo que cambias aquí solo se ve en este móvil. «Publicar» lo sube a la web real y ella lo verá en 1–2 minutos.</p>
      <p><b>${ch.length}</b> día(s) con cambios${ch.length ? ": " + ch.sort((a, c) => a - c).join(", ") : ""} · <b>${nv}</b> vale(s) nuevo(s)</p>`;
    const log = h("p", "adm-help"); log.id = "adm-log"; log.setAttribute("role", "status");
    const say = (t) => { log.textContent = t; };
    if (!localStorage.getItem(GH)) {
      const box = h("div", "adm-new", `<p class="adm-help"><b>Antes de publicar (una sola vez):</b> crea una clave de GitHub solo para este calendario.<br>
        1) Abre <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">github.com/settings/personal-access-tokens/new</a><br>
        2) Nombre: «calendario». En <i>Repository access</i> elige <i>Only select repositories</i> → <b>enero-27</b>.<br>
        3) En <i>Permissions → Repository permissions</i>, pon <b>Contents: Read and write</b>.<br>
        4) Genera la clave, cópiala y pégala aquí. Solo se guarda en este móvil.</p>`);
      const inp = h("input", "adm-in"); inp.type = "password"; inp.placeholder = "Pega aquí la clave (github_pat_…)"; inp.autocomplete = "off";
      const sv = h("button", "adm-b", "Guardar clave"); sv.type = "button"; sv.style.marginTop = "10px";
      sv.onclick = () => { if (inp.value.trim().length < 20) return app.toast("Esa clave no parece válida."); localStorage.setItem(GH, inp.value.trim()); render(); };
      box.append(inp, sv); b.appendChild(box);
    } else {
      const row = h("div", "adm-row");
      const go = h("button", "adm-b", "Publicar ahora"); go.type = "button"; go.disabled = !ch.length && !nv;
      go.onclick = async () => {
        go.disabled = true;
        try { const v = await publish(say); const live = await waitLive(v, say); say(live ? "Ya está en la web real ✓" : "Publicado en GitHub. La web puede tardar un par de minutos más en mostrarlo."); app.toast(live ? "Publicado ✓" : "Publicado"); }
        catch (e) { say("Error: " + e.message); }
        go.disabled = false;
      };
      const ck = h("button", "adm-b ghost", "Cambiar clave"); ck.type = "button"; ck.onclick = () => { localStorage.removeItem(GH); render(); };
      row.append(go, ck); b.appendChild(row);
    }
    b.appendChild(log);
    const det = h("details", "adm-det", "<summary>Plan B: copiar los cambios a mano</summary>");
    const row2 = h("div", "adm-row");
    const c1 = h("button", "adm-b ghost", "Copiar cambios"); c1.type = "button";
    c1.onclick = async () => { const s2 = JSON.stringify(exportData(false), null, 1); try { await navigator.clipboard.writeText(s2); app.toast("Copiado ✓"); } catch (e) { prompt("Copia esto:", s2); } };
    const c2 = h("button", "adm-b ghost", "Descargar con fotos (.json)"); c2.type = "button";
    c2.onclick = () => { const a = h("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(exportData(true))], { type: "application/json" })); a.download = "cambios-calendario.json"; document.body.appendChild(a); a.click(); a.remove(); };
    row2.append(c1, c2); det.appendChild(row2); b.appendChild(det);
    const cl = h("button", "adm-b ghost", "Descartar los cambios de este móvil"); cl.type = "button";
    cl.onclick = () => { if (confirm("¿Borrar los cambios guardados en este móvil que NO hayas publicado?")) { localStorage.removeItem(KEY); location.reload(); } };
    b.append(h("hr"), cl);
  }
})();
