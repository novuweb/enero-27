(function () {
  "use strict";
  const E = window.E27;
  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pad = (n) => String(n).padStart(2, "0");

  /* ---------------- hora (servidor, Madrid) ---------------- */
  let offset = 0;
  const probar = new URLSearchParams(location.search).get("probar"); // ?probar=2026-12-10 (solo para ti, ver README)
  async function syncTime() {
    try {
      const r = await fetch(location.pathname + "?_=" + Date.now(), { method: "HEAD", cache: "no-store" });
      const d = r.headers.get("Date");
      if (d) offset = Date.parse(d) - Date.now();
    } catch (e) {}
  }
  function madrid(d) {
    return new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23" })
      .formatToParts(d).reduce((a, x) => ((a[x.type] = +x.value), a), {});
  }
  // "reloj de pared" de Madrid expresado como UTC: restar dos de estos da la diferencia real sin líos de horario de verano
  function wall() {
    const m = madrid(new Date(Date.now() + offset));
    if (probar && /^\d{4}-\d{2}-\d{2}$/.test(probar)) return Date.UTC(+probar.slice(0, 4), +probar.slice(5, 7) - 1, +probar.slice(8, 10), m.hour, m.minute, m.second);
    return Date.UTC(m.year, m.month - 1, m.day, m.hour, m.minute, m.second);
  }
  // día desbloqueado: 0 antes del 1/12/2026, N durante diciembre, 31 desde el 1/1/2027
  let sim = null; // solo modo admin: día simulado (0–31). Para ella siempre es null
  function today() {
    if (sim !== null) return sim;
    const w = new Date(wall()), y = w.getUTCFullYear(), mo = w.getUTCMonth() + 1, d = w.getUTCDate();
    if (y < 2026 || (y === 2026 && mo < 12)) return 0;
    if (y === 2026 && mo === 12) return d;
    return 31;
  }
  const inDec = () => { const w = new Date(wall()); return w.getUTCFullYear() === 2026 && w.getUTCMonth() === 11; };

  /* ---------------- acceso ---------------- */
  const gate = $("#gate"), cal = $("#cal");
  $("#gate-title").textContent = E.bienvenida;
  async function sha(t) {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t.trim().toLowerCase()));
    return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
  }
  $("#gate-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    let ok = false, hs = "";
    try { hs = await sha($("#gate-pass").value); ok = hs === E.passHash; } catch (err) { ok = false; }
    if (hs === ADMIN_HASH && window.E27ADMIN) { store.set("e27_admin", true); route(); return; } // contraseña de admin (solo Olmo)
    if (ok) { store.set("e27_ok", E.passHash); route(); }
    else { $("#gate-err").hidden = false; $("#gate-pass").select(); }
  });
  const ADMIN_HASH = "49d180ecf56132819571bf39d9b7b342522a2ac6d23c1418d3338251bfe469c8"; // SHA-256 de la contraseña de admin
  function route() {
    const admin = store.get("e27_admin", false) === true && !!window.E27ADMIN;
    const ok = admin || store.get("e27_ok", "") === E.passHash;
    gate.hidden = ok; cal.hidden = !ok;
    if (admin) window.E27ADMIN.start(api);
    if (ok) renderCal();
  }

  /* ---------------- calendario de adviento ---------------- */
  // Orden fijo y mezclado (como en un calendario real) + tamaños. Probado sin huecos en 4, 6 y 8 columnas.
  const ORDER = [14, 6, 22, 1, 17, 9, 30, 4, 12, 27, 19, 3, 24, 21, 10, 16, 8, 29, 25, 2, 13, 26, 31, 5, 18, 20, 7, 23, 11, 28, 15];
  const BIG = [1, 14, 24, 25, 31];
  const CYCLE = [0, 1, 2, 3, 4, 5, 8, 9, 10];
  const ICON = { foto: "📷", galeria: "📷", audio: "🎧", video: "🎬", carta: "💌", cancion: "🎵", playlist: "🎵", vale: "🎟️", lista: "💗", quiz: "✨", puzzle: "🧩", antes_despues: "📷", sobre_secreto: "💌", mapa: "🗺️" };
  const wrapOf = (n) => { if (BIG.includes(n)) return 11; if (n === 8) return 6; if (n === 19) return 7; let k = 0; for (const m of ORDER) { if (m === n) break; if (!BIG.includes(m) && m !== 8 && m !== 19) k++; } return CYCLE[k % CYCLE.length]; };
  const sizeOf = (n) => (BIG.includes(n) ? "big" : n === 8 ? "wide" : n === 19 ? "tall" : "one");
  const opened = () => store.get("e27_abiertos", {});
  const LOCK = '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="#C9A96E"/><path d="M8 11V8a4 4 0 018 0v3" fill="none" stroke="#C9A96E" stroke-width="2.2"/></svg>';

  function sizeGrid() {
    const g = $("#grid");
    const cs = getComputedStyle(g), cols = cs.gridTemplateColumns.split(" ").length, gap = parseFloat(cs.columnGap) || 10;
    g.style.setProperty("--row", (g.clientWidth - gap * (cols - 1)) / cols + "px");
  }
  function renderCal() {
    const day = today(), op = opened(), g = $("#grid");
    g.innerHTML = "";
    ORDER.forEach((n) => {
      const w = window.WRAPS[wrapOf(n)], locked = n > day, isToday = (sim !== null ? sim >= 1 && sim <= 31 : inDec()) && n === day, done = !locked && op[n];
      const b = el("button", "day " + sizeOf(n) + (w.dark ? " dark" : ""));
      b.type = "button"; b.dataset.n = n;
      b.style.background = w.bg;
      b.style.setProperty("--rot", (((n * 73) % 41) / 41 * 4 - 2).toFixed(2) + "deg");
      b.classList.add(locked ? "locked" : isToday ? "today" : done ? "done" : "ready");
      const first = E.dias[n].b[0];
      const label = locked ? `Se abre el ${n} dic` : isToday ? "¡Hoy! ✨" : done ? (first ? ICON[first.tipo] || "💌" : "💌") : "¡Ábreme!";
      b.innerHTML = `<svg class="art" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${w.svg}</svg><span class="num">${n}</span><span class="lab">${label}</span>` + (locked ? LOCK : "") + (done ? '<span class="chk">✓</span>' : "");
      b.setAttribute("aria-label", locked ? `Día ${n}, se abre el ${n} de diciembre` : `Día ${n}, ${done ? "abierto" : "disponible"}`);
      b.addEventListener("click", () => openDay(n, b));
      g.appendChild(b);
    });
    $("#vales-btn").hidden = !Object.keys(op).some((k) => today() >= +k && E.dias[k] && E.dias[k].b.some((x) => x.tipo === "vale"));
    sizeGrid();
  }
  addEventListener("resize", () => { if (!cal.hidden) sizeGrid(); });
  let lastDay = null;
  setInterval(() => { const d = today(); if (lastDay !== null && d !== lastDay && !cal.hidden) renderCal(); lastDay = d; }, 20000);

  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast.t);
    toast.t = setTimeout(() => (t.hidden = true), 2400);
  }
  function rain() {
    if (reduce) return;
    for (let i = 0; i < 16; i++) {
      const s = el("span", "rain", i % 3 ? "💗" : "✨");
      s.style.left = 10 + Math.random() * 80 + "vw"; s.style.animationDelay = Math.random() * 0.25 + "s"; s.style.fontSize = 14 + Math.random() * 14 + "px";
      document.body.appendChild(s); setTimeout(() => s.remove(), 1500);
    }
  }

  /* ---------------- modal de contenido ---------------- */
  const modal = $("#modal"), body = $("#m-body");
  let lastFocus = null;
  function openModal(title, node) {
    lastFocus = document.activeElement;
    $("#m-title").textContent = title;
    body.replaceChildren(node);
    modal.hidden = false;
    document.body.classList.add("locked");
    requestAnimationFrame(() => modal.classList.add("open"));
    $("#sheet").scrollTop = 0;
    $("#m-close").focus({ preventScroll: true });
  }
  function closeModal() {
    modal.classList.remove("open");
    document.body.classList.remove("locked");
    body.querySelectorAll("audio,video").forEach((m) => m.pause());
    setTimeout(() => { modal.hidden = true; body.replaceChildren(); }, 280);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  $("#m-close").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { if (!modal.hidden) closeModal(); closeLock(); } });

  /* día bloqueado: modal con cuenta atrás en directo (sin ninguna pista del contenido) */
  let lockTimer = null;
  function closeLock() { const l = $(".lockmodal"); if (l) l.remove(); clearInterval(lockTimer); }
  function lockModal(n) {
    closeLock();
    const w = window.WRAPS[wrapOf(n)];
    const m = el("div", "lockmodal", `<div class="lockcard" role="dialog" aria-modal="true" aria-labelledby="lk-t">
      <div class="mini" style="background:${w.bg}"><svg viewBox="0 0 100 100" aria-hidden="true">${w.svg}</svg></div>
      <h3 id="lk-t">Todavía no, mi amor 🙈</h3><p class="muted">El día ${n} se abre en:</p><div class="count" id="lk-count"></div>
      <button class="btn" type="button" id="lk-ok">Vale, esperaré 💕</button></div>`);
    m.addEventListener("click", (e) => { if (e.target === m) closeLock(); });
    document.body.appendChild(m);
    m.querySelector("#lk-ok").onclick = closeLock; m.querySelector("#lk-ok").focus();
    const tick = () => {
      let diff = Date.UTC(2026, 11, n) - wall(); if (diff < 0) diff = 0;
      const d = Math.floor(diff / 864e5), h = Math.floor((diff % 864e5) / 36e5), mi = Math.floor((diff % 36e5) / 6e4), s = Math.floor((diff % 6e4) / 1e3);
      const c = $("#lk-count"); if (!c) return;
      c.innerHTML = [["días", d], ["horas", h], ["min", mi], ["seg", s]].map(([l, v]) => `<div>${pad(v)}<small>${l}</small></div>`).join("");
      if (diff <= 0) { closeLock(); renderCal(); }
    };
    tick(); lockTimer = setInterval(tick, 1000);
  }

  function openDay(n, btn) {
    if (n > today()) {
      if (btn && !reduce) { btn.classList.remove("shake"); void btn.offsetWidth; btn.classList.add("shake"); }
      try { if (navigator.vibrate) navigator.vibrate(40); } catch (e) {}
      setTimeout(() => lockModal(n), reduce ? 0 : 300);
      return;
    }
    const go = () => {
      const day = E.dias[n];
      const wrap = el("div");
      if (!day.b.length) wrap.appendChild(el("div", "card pending", `<p class="big">💌</p><p class="script">Esta sorpresa se está terminando de envolver…</p><p class="muted">vuelve un poquito más tarde</p>`));
      else day.b.forEach((b) => wrap.appendChild(renderBlock(b)));
      if (day.b.length) { const op = opened(); op[n] = new Date().toISOString(); store.set("e27_abiertos", op); renderCal(); }
      openModal(day.t, wrap);
    };
    if (reduce || !btn) { go(); return; }
    btn.classList.add("unwrapping"); rain();
    setTimeout(go, 700);
  }

  /* ---------------- bloques ---------------- */
  function renderBlock(b) {
    const w = el("div", "block");
    const fn = R[b.tipo];
    try { if (fn) fn(w, b); else w.textContent = ""; } catch (e) { w.appendChild(el("p", "muted", "No se pudo cargar esta parte.")); }
    return w;
  }
  const R = {
    foto(w, b) { w.innerHTML = `<img loading="lazy" alt="${b.pie || "Foto"}" src="${b.src}">` + (b.pie ? `<p class="cap">${b.pie}</p>` : ""); },
    galeria(w, b) {
      if (b.titulo) w.appendChild(el("h3", null, b.titulo));
      const g = el("div", "gallery");
      b.fotos.forEach((f, i) => { const fg = el("figure", null, `<img loading="lazy" alt="Foto ${i + 1}" src="${f.src}">${f.pie ? `<p class="cap">${f.pie}</p>` : ""}`); g.appendChild(fg); });
      const dots = el("div", "dots", b.fotos.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join(""));
      g.addEventListener("scroll", () => {
        const i = Math.round(g.scrollLeft / g.clientWidth);
        dots.querySelectorAll("i").forEach((d, k) => d.classList.toggle("on", k === i));
      }, { passive: true });
      w.append(g, dots);
    },
    audio(w, b) {
      if (b.titulo) w.appendChild(el("h3", null, b.titulo));
      const a = new Audio(b.src); a.preload = "metadata";
      const box = el("div", "aud", `<button type="button" aria-label="Reproducir">▶</button><div class="bar" role="progressbar"><i></i></div><time>0:00</time>`);
      const btn = box.querySelector("button"), bar = box.querySelector(".bar"), fill = bar.querySelector("i"), tm = box.querySelector("time");
      const fmt = (t) => `${Math.floor(t / 60)}:${pad(Math.floor(t % 60))}`;
      btn.addEventListener("click", () => { if (a.paused) a.play().catch(() => toast("No se pudo reproducir el audio")); else a.pause(); });
      a.addEventListener("play", () => (btn.textContent = "❚❚"));
      a.addEventListener("pause", () => (btn.textContent = "▶"));
      a.addEventListener("ended", () => { btn.textContent = "▶"; fill.style.width = "0"; });
      a.addEventListener("timeupdate", () => { fill.style.width = (a.currentTime / (a.duration || 1)) * 100 + "%"; tm.textContent = fmt(a.currentTime); });
      a.addEventListener("loadedmetadata", () => (tm.textContent = fmt(a.duration || 0)));
      bar.addEventListener("click", (e) => { const r = bar.getBoundingClientRect(); if (a.duration) a.currentTime = ((e.clientX - r.left) / r.width) * a.duration; });
      w.appendChild(box);
      a.hidden = true; w.appendChild(a);
    },
    video(w, b) {
      const v = document.createElement("video");
      v.controls = true; v.playsInline = true; v.preload = "metadata"; v.src = b.src; if (b.poster) v.poster = b.poster;
      w.appendChild(v);
    },
    carta(w, b) { const l = el("div", "letter"); l.textContent = b.texto; w.appendChild(l); },
    cancion(w, b) { embed(w, b); },
    playlist(w, b) { embed(w, b); },
    lista(w, b) {
      if (b.titulo) w.appendChild(el("h3", null, b.titulo));
      const ul = el("ul", "list");
      b.items.forEach((t, i) => { const li = el("li"); li.textContent = t; li.style.animationDelay = i * 0.35 + "s"; ul.appendChild(li); });
      w.appendChild(ul);
    },
    vale(w, b) { w.appendChild(valeNode(b.id)); },
    antes_despues(w, b) {
      const box = el("div", "ba", `<img alt="Antes" src="${b.antes}"><img class="top-img" alt="Después" src="${b.despues}"><div class="line"></div><input type="range" min="0" max="100" value="50" aria-label="Comparar">`);
      const top = box.querySelector(".top-img"), line = box.querySelector(".line");
      box.querySelector("input").addEventListener("input", (e) => { top.style.clipPath = `inset(0 ${100 - e.target.value}% 0 0)`; line.style.left = e.target.value + "%"; });
      w.appendChild(box);
    },
    quiz(w, b) {
      const box = el("div", "quiz"); let ok = 0, done = 0;
      b.preguntas.forEach((q) => {
        const qq = el("div", "q"); qq.appendChild(el("strong", null, q.p));
        q.o.forEach((o, i) => {
          const bt = el("button", "opt"); bt.type = "button"; bt.textContent = o;
          bt.addEventListener("click", () => {
            if (qq.dataset.done) return; qq.dataset.done = 1; done++;
            if (i === q.c) { bt.classList.add("ok"); ok++; } else { bt.classList.add("bad"); qq.querySelectorAll(".opt")[q.c].classList.add("ok"); }
            if (done === b.preguntas.length) box.appendChild(el("p", "cap", ok === done ? (b.premio || "¡Todas bien! 💗") : `Has acertado ${ok} de ${done} 💌`));
          });
          qq.appendChild(bt);
        });
        box.appendChild(qq);
      });
      w.appendChild(box);
    },
    puzzle(w, b) {
      const N = 3, box = el("div", "puzzle"); let order = [...Array(N * N).keys()], sel = null;
      do { order.sort(() => Math.random() - 0.5); } while (order.every((v, i) => v === i));
      const draw = () => {
        box.innerHTML = "";
        order.forEach((p, i) => {
          const t = el("button"); t.type = "button"; t.setAttribute("aria-label", "Pieza");
          t.style.backgroundImage = `url(${b.src})`; t.style.backgroundSize = `${N * 100}% ${N * 100}%`;
          t.style.backgroundPosition = `${((p % N) / (N - 1)) * 100}% ${(Math.floor(p / N) / (N - 1)) * 100}%`;
          if (sel === i) t.classList.add("sel");
          t.addEventListener("click", () => {
            if (sel === null) sel = i; else { [order[sel], order[i]] = [order[i], order[sel]]; sel = null; }
            draw();
            if (order.every((v, k) => v === k)) { w.appendChild(el("p", "cap", b.mensaje || "¡Lo has resuelto! 💗")); }
          });
          box.appendChild(t);
        });
      };
      draw(); w.appendChild(box);
    },
    sobre_secreto(w, b) {
      const bt = el("button", "btn secret"); bt.type = "button"; bt.textContent = b.boton || "Ábrelo solo cuando estés triste 💌";
      bt.addEventListener("click", () => { const c = el("div"); b.bloques.forEach((x) => c.appendChild(renderBlock(x))); w.replaceChildren(c); });
      w.appendChild(bt);
    }
  };
  function embed(w, b) {
    if (b.texto) w.appendChild(el("p", "cap", b.texto));
    const f = document.createElement("iframe");
    f.src = `https://open.spotify.com/embed/${b.spotify}?utm_source=generator`;
    f.width = "100%"; f.height = b.spotify.startsWith("playlist") ? 352 : 152; f.loading = "lazy"; f.style.cssText = "border:0;border-radius:14px;margin-top:10px";
    f.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
    f.title = "Spotify";
    w.appendChild(f);
  }

  /* ---------------- vales ---------------- */
  const vstate = () => store.get("e27_vales", {});
  function valeNode(id) {
    const v = E.vales[id];
    const wrap = el("div", "vwrap");
    if (!v) return wrap;
    const st = vstate()[id] || { n: 0, hist: [] };
    const used = !v.infinito && st.n > 0;
    const serial = "Nº " + String(id.split("").reduce((a, c) => a + c.charCodeAt(0), 0) * 137).padStart(6, "0");
    const t = el("div", "ticket");
    t.innerHTML = `<div class="em">${v.emoji}</div><h3>${v.t}</h3><p>${v.d}</p>
      <div class="meta"><span>Válido para: ${E.nombre}</span><span>De parte de: ${E.de}</span></div>
      <div class="serial">${serial} · ♥</div>${used ? '<div class="stamp">CANJEADO</div>' : ""}`;
    wrap.appendChild(t);
    const row = el("div", "vbtns");
    if (!used) {
      const c = el("button", "btn", "Canjear"); c.type = "button";
      c.addEventListener("click", () => confirmCanje(id, () => { wrap.replaceWith(valeNode(id)); }));
      row.appendChild(c);
    }
    const png = el("button", "btn ghost", "Descargar imagen"); png.type = "button";
    const pdf = el("button", "btn ghost", "Descargar PDF"); pdf.type = "button";
    png.addEventListener("click", () => exportVale(t, id, "png", png));
    pdf.addEventListener("click", () => exportVale(t, id, "pdf", pdf));
    row.append(png, pdf);
    wrap.appendChild(row);
    if (v.infinito) wrap.appendChild(el("p", "used", st.n ? `Usado ${st.n} ${st.n === 1 ? "vez" : "veces"} · último: ${fecha(st.hist[st.hist.length - 1])}` : "Aún sin usar"));
    else if (used) wrap.appendChild(el("p", "used", "Canjeado el " + fecha(st.hist[st.hist.length - 1])));
    return wrap;
  }
  const fecha = (iso) => { try { return new Date(iso).toLocaleString("es-ES", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Madrid" }); } catch (e) { return ""; } };
  function confirmCanje(id, done) {
    const v = E.vales[id];
    const c = el("div", "confirm", `<div class="card" role="alertdialog" aria-modal="true"><p class="script">¿Canjear este vale?</p><p>${v.emoji} ${v.t}</p>${v.infinito ? "" : '<p class="muted" style="margin-top:8px">Es de un solo uso.</p>'}<div class="row"><button class="btn ghost" type="button" data-no>Ahora no</button><button class="btn" type="button" data-si>Sí, canjear</button></div></div>`);
    c.querySelector("[data-no]").onclick = () => c.remove();
    c.querySelector("[data-si]").onclick = () => {
      const s = vstate(); const o = s[id] || { n: 0, hist: [] };
      o.n++; o.hist.push(new Date().toISOString()); s[id] = o; store.set("e27_vales", s);
      c.remove(); toast("¡Vale canjeado! 💗"); done();
    };
    document.body.appendChild(c);
    c.querySelector("[data-si]").focus();
  }
  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  async function exportVale(node, id, kind, btn) {
    const old = btn.textContent; btn.textContent = "Preparando…"; btn.disabled = true;
    try {
      if (!window.html2canvas) await loadScript("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js");
      const canvas = await window.html2canvas(node, { scale: 3, backgroundColor: "#FFF8F3" });
      if (kind === "png") {
        const a = document.createElement("a"); a.href = canvas.toDataURL("image/png"); a.download = `vale-${id}.png`; document.body.appendChild(a); a.click(); a.remove();
      } else {
        if (!window.jspdf) await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");
        const pdf = new window.jspdf.jsPDF({ orientation: "portrait", unit: "mm", format: "a5" });
        const w = 110, h = (canvas.height / canvas.width) * w;
        pdf.setFillColor(255, 248, 243); pdf.rect(0, 0, 148, 210, "F");
        pdf.addImage(canvas.toDataURL("image/png"), "PNG", (148 - w) / 2, 30, w, h);
        pdf.save(`vale-${id}.pdf`);
      }
    } catch (e) { toast("No se pudo descargar. Haz una captura de pantalla 💌"); }
    btn.textContent = old; btn.disabled = false;
  }
  $("#vales-btn").addEventListener("click", () => {
    const dayNow = today();
    const w = el("div");
    const ids = Object.keys(E.dias).map(Number).filter((n) => n <= dayNow && opened()[n]).flatMap((n) => E.dias[n].b.filter((b) => b.tipo === "vale").map((b) => b.id));
    if (!ids.length) w.appendChild(el("div", "card pending", `<p class="big">🎟️</p><p class="muted">Aún no tienes vales. Los irás encontrando en el calendario.</p>`));
    ids.forEach((id) => w.appendChild(valeNode(id)));
    openModal("Mis vales", w);
  });

  /* ---------------- partículas suaves: corazones y copos ---------------- */
  (function fx() {
    if (reduce) return;
    const c = $("#fx"), x = c.getContext("2d"); let W, H, ps = [];
    const size = () => { W = c.width = innerWidth; H = c.height = innerHeight; };
    size(); addEventListener("resize", size);
    for (let i = 0; i < 30; i++) ps.push({ x: Math.random() * W, y: Math.random() * H, r: 3 + Math.random() * 6, v: 0.15 + Math.random() * 0.35, k: i % 3, o: 0.1 + Math.random() * 0.18, d: Math.random() * 6 });
    function heart(px, py, s) { x.beginPath(); x.moveTo(px, py + s / 4); x.bezierCurveTo(px, py - s / 2, px - s, py - s / 2, px - s, py + s / 4); x.bezierCurveTo(px - s, py + s, px, py + s * 1.2, px, py + s * 1.6); x.bezierCurveTo(px, py + s * 1.2, px + s, py + s, px + s, py + s / 4); x.bezierCurveTo(px + s, py - s / 2, px, py - s / 2, px, py + s / 4); x.fill(); }
    let t = 0;
    (function loop() {
      t += 0.01; x.clearRect(0, 0, W, H);
      ps.forEach((p) => {
        p.y += p.v; p.x += Math.sin(t + p.d) * 0.25; if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; }
        x.globalAlpha = p.o;
        if (p.k === 0) { x.fillStyle = "#E8A0A8"; heart(p.x, p.y, p.r); }
        else { x.fillStyle = p.k === 1 ? "#fff" : "#C9A96E"; x.shadowColor = "#E8A0A8"; x.shadowBlur = p.k === 1 ? 4 : 0; x.beginPath(); x.arc(p.x, p.y, p.r / 2, 0, 7); x.fill(); x.shadowBlur = 0; }
      });
      requestAnimationFrame(loop);
    })();
  })();

  /* interfaz para el panel admin (admin.js) */
  const api = { E, renderCal, renderBlock, openModal, closeModal, toast, store,
    setSim(n) { sim = n; renderCal(); }, getSim: () => sim };

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  /* cambios publicados desde el panel admin: edits.json (si no existe o falla, se ignora y queda days.js tal cual) */
  async function loadPublished() {
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 4000);
      const r = await fetch("edits.json?_=" + Date.now(), { cache: "no-store", signal: ctl.signal }); clearTimeout(t);
      if (!r.ok) return;
      const d = await r.json();
      Object.entries(d.dias || {}).forEach(([n, v]) => { if (E.dias[n] && v && Array.isArray(v.b)) E.dias[n] = v; });
      if (d.vales && typeof d.vales === "object") Object.assign(E.vales, d.vales);
    } catch (e) {}
  }
  syncTime().then(loadPublished).finally(route);
})();
