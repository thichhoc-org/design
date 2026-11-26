/* ============================================================
   deck.js — the thichhoc slide deck runtime. No framework, no build:
   this file is inlined into the deck's index.html as it is.

   Audience view (index.html):
     → ↓ Space PageDown Enter   next step / slide
     ← ↑ PageUp Backspace       previous
     Home End, <number> Enter   first, last, go to slide
     F  fullscreen · S  presenter view · B or .  black screen · ?  help
   Presenter view (index.html#presenter, opened with S): the current and
   next slide, the speaker notes, a timer (T pause, R reset) and the
   clock. The two windows follow each other through postMessage, which
   also works when the deck is opened from disk (file://).

   The position lives in the URL hash (#7 or #7.1 for a step), so a link
   or a reload lands on the same slide.
   ============================================================ */
(() => {
  "use strict";
  const doc = document;
  const deck = doc.querySelector(".th-deck");
  const slides = [...deck.querySelectorAll(":scope > .th-slide")];
  const meta = JSON.parse(doc.getElementById("th-deck-meta")?.textContent || "{}");
  const presenter = /^#presenter/.test(location.hash);
  const MSG = "thichhoc-deck";
  const n = slides.length;
  let index = 0;
  let step = 0;
  let typed = "";
  let peer = null;

  const steps = (i) => Number(slides[i]?.dataset.steps) || 0;
  const clamp = (i) => Math.max(0, Math.min(n - 1, i));
  const pad2 = (x) => String(x).padStart(2, "0");
  const el = (tag, cls, text) => {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };

  /* ---------- position ---------- */

  function fromHash() {
    const m = /^#(\d+)(?:\.(\d+))?$/.exec(location.hash);
    if (!m) return false;
    index = clamp(Number(m[1]) - 1);
    step = Math.min(Number(m[2] || 0), steps(index));
    return true;
  }

  const live = el("p", "th-live");
  live.setAttribute("aria-live", "polite");
  live.className = "sr-only";
  doc.body.append(live);

  const progress = el("div", "th-progress");
  progress.setAttribute("aria-hidden", "true");
  doc.body.append(progress);

  function render({ silent = false } = {}) {
    slides.forEach((s, i) => {
      const on = i === index;
      s.classList.toggle("is-current", on);
      s.classList.toggle("is-revealed", on && steps(i) > 0 && step >= steps(i));
      s.toggleAttribute("inert", !on);
      s.setAttribute("aria-hidden", on ? "false" : "true");
    });
    const title = slides[index].querySelector("h1, h2, .stat-number, .quote")?.textContent.trim() ?? "";
    live.textContent = `Trang chiếu ${index + 1} / ${n}${title ? `: ${title}` : ""}`;
    progress.style.setProperty("--progress", n > 1 ? String(index / (n - 1)) : "1");
    const hash = `#${presenter ? "presenter" : index + 1}${presenter ? "" : step ? `.${step}` : ""}`;
    if (location.hash !== hash) history.replaceState(null, "", hash);
    if (presenter) renderPresenter();
    if (!silent) send({ type: "state", index, step });
  }

  function go(i, s = 0) {
    index = clamp(i);
    step = Math.max(0, Math.min(s, steps(index)));
    render();
  }
  function next() {
    if (step < steps(index)) go(index, step + 1);
    else if (index < n - 1) go(index + 1, 0);
  }
  function prev() {
    if (step > 0) go(index, step - 1);
    else if (index > 0) go(index - 1, steps(index - 1));
  }

  /* ---------- the other window ---------- */

  function send(message) {
    const target = presenter ? window.opener : peer && !peer.closed ? peer : null;
    if (target) target.postMessage({ [MSG]: true, ...message }, "*");
  }
  window.addEventListener("message", (e) => {
    const d = e.data;
    if (!d || !d[MSG]) return;
    // The audience window adopts a presenter window that survived its reload.
    if (!presenter && (!peer || peer.closed)) peer = e.source;
    if (e.source !== window.opener && e.source !== peer) return;
    if (d.type === "hello") return send({ type: "state", index, step });
    if (d.type === "state") {
      index = clamp(d.index);
      step = Math.max(0, Math.min(d.step, steps(index)));
      render({ silent: true });
    }
    if (d.type === "black" && !presenter) doc.body.classList.toggle("is-black");
  });

  function openPresenter() {
    if (presenter) return;
    if (peer && !peer.closed) return peer.focus();
    const url = location.href.replace(/#.*$/, "") + "#presenter";
    peer = window.open(url, "thichhoc-presenter", "popup,width=1280,height=800");
  }

  /* ---------- audience view: scale the 16:9 stage to the window ---------- */

  function fit() {
    const w = slides[0].offsetWidth;
    const h = slides[0].offsetHeight;
    deck.style.setProperty("--fit-scale", String(Math.min(innerWidth / w, innerHeight / h)));
  }

  /* ---------- presenter view ---------- */

  let pv = null;
  let started = Date.now();
  let paused = null;

  function frame(cls, label) {
    const box = el("div", `pv-frame ${cls}`);
    box.setAttribute("role", "img");
    box.setAttribute("aria-label", label);
    const stage = el("div", "th-deck pv-deck");
    box.append(stage);
    return { box, stage };
  }

  function buildPresenter() {
    doc.body.classList.add("is-presenter");
    doc.title = `Người trình bày — ${meta.title || doc.title}`;
    const root = el("div", "pv");
    const current = frame("pv-current", "Trang chiếu hiện tại");
    const nextF = frame("pv-next", "Trang chiếu tiếp theo");
    const side = el("aside", "pv-side");
    const clock = el("div", "pv-clock");
    const timer = el("div", "pv-timer");
    const elapsed = el("span", "pv-elapsed", "00:00");
    const remain = el("span", "pv-remain");
    const pause = el("button", "pv-btn", "Tạm dừng");
    const reset = el("button", "pv-btn", "Đặt lại");
    pause.type = reset.type = "button";
    pause.addEventListener("click", togglePause);
    reset.addEventListener("click", resetTimer);
    timer.append(elapsed, remain, pause, reset);
    const counter = el("div", "pv-counter");
    const notes = el("div", "pv-notes");
    notes.tabIndex = 0;
    notes.setAttribute("aria-label", "Ghi chú của người trình bày");
    const nextLabel = el("p", "pv-label", "Tiếp theo");
    side.append(timer, clock, nextLabel, nextF.box, counter);
    const main = el("div", "pv-main");
    main.append(current.box, notes);
    root.append(main, side);
    doc.body.append(root);
    pv = { current, next: nextF, notes, counter, elapsed, remain, clock, pause, nextLabel };
    setInterval(tick, 500);
    tick();
    if (window.opener) send({ type: "hello" });
  }

  function show(stage, i, s) {
    stage.replaceChildren();
    if (i == null) return;
    const clone = slides[i].cloneNode(true);
    clone.removeAttribute("id");
    clone.removeAttribute("inert");
    clone.setAttribute("aria-hidden", "true");
    clone.classList.add("is-current");
    clone.classList.toggle("is-revealed", steps(i) > 0 && s >= steps(i));
    stage.append(clone);
  }

  function scaleFrames() {
    if (!pv) return;
    const w = slides[0].offsetWidth;
    for (const f of [pv.current, pv.next]) f.stage.style.setProperty("--fit-scale", String(f.box.clientWidth / w));
  }

  function renderPresenter() {
    if (!pv) return;
    show(pv.current.stage, index, step);
    // "next" is the next step when the slide has one left: the answer.
    const nextStep = step < steps(index);
    show(pv.next.stage, nextStep ? index : index + 1 < n ? index + 1 : null, nextStep ? step + 1 : 0);
    pv.nextLabel.textContent = nextStep ? "Bước tiếp theo: hiện đáp án" : index + 1 < n ? "Tiếp theo" : "Hết bài";
    pv.counter.textContent = `${pad2(index + 1)} / ${pad2(n)}${steps(index) ? ` · bước ${step}/${steps(index)}` : ""}`;
    const notes = slides[index].querySelector(".notes");
    pv.notes.innerHTML = notes ? notes.innerHTML : "";
    pv.notes.classList.toggle("is-empty", !notes);
    if (!notes) pv.notes.textContent = "Không có ghi chú cho trang này.";
    scaleFrames();
  }

  const mmss = (ms) => {
    const t = Math.floor(Math.abs(ms) / 1000);
    const h = Math.floor(t / 3600);
    const m = Math.floor((t % 3600) / 60);
    return `${h ? `${h}:` : ""}${pad2(m)}:${pad2(t % 60)}`;
  };
  function tick() {
    const now = Date.now();
    const ms = (paused ?? now) - started;
    pv.elapsed.textContent = mmss(ms);
    if (meta.duration) {
      const left = meta.duration * 60000 - ms;
      pv.remain.textContent = left >= 0 ? `còn ${mmss(left)}` : `quá ${mmss(left)}`;
      pv.remain.classList.toggle("is-over", left < 0);
    }
    const d = new Date(now);
    pv.clock.textContent = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }
  function togglePause() {
    if (paused == null) paused = Date.now();
    else {
      started += Date.now() - paused;
      paused = null;
    }
    pv.pause.textContent = paused == null ? "Tạm dừng" : "Tiếp tục";
    tick();
  }
  function resetTimer() {
    started = Date.now();
    if (paused != null) paused = started;
    tick();
  }

  /* ---------- help ---------- */

  const HELP = [
    ["→  Space  Enter", "Bước / trang tiếp theo"],
    ["←  Backspace", "Quay lại"],
    ["Home  End", "Trang đầu, trang cuối"],
    ["số + Enter", "Đến trang chiếu số đó"],
    ["F", "Toàn màn hình"],
    ["S", "Màn hình người trình bày: ghi chú, đồng hồ"],
    ["B  .", "Màn hình đen"],
    ["T  R", "Tạm dừng / đặt lại đồng hồ (người trình bày)"],
    ["Esc", "Đóng"],
  ];
  let help = null;
  function toggleHelp(force) {
    if (!help) {
      help = el("div", "th-help");
      help.setAttribute("role", "dialog");
      help.setAttribute("aria-label", "Phím tắt");
      const box = el("div", "th-help-box");
      box.append(el("h2", null, "Phím tắt"));
      const dl = el("dl");
      for (const [k, v] of HELP) dl.append(el("dt", null, k), el("dd", null, v));
      box.append(dl);
      help.append(box);
      help.addEventListener("click", () => toggleHelp(false));
      help.hidden = true;
      doc.body.append(help);
    }
    help.hidden = force === undefined ? !help.hidden : !force;
  }

  /* ---------- input ---------- */

  doc.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest?.("button, input, textarea, select") && e.key !== "Escape") return;
    const k = e.key;
    if (/^[0-9]$/.test(k)) {
      typed += k;
      return;
    }
    if (k === "Enter" && typed) {
      go(Number(typed) - 1);
      typed = "";
      e.preventDefault();
      return;
    }
    typed = "";
    switch (k) {
      case "ArrowRight":
      case "ArrowDown":
      case "PageDown":
      case "Enter":
      case "n":
      case "j":
      case "l":
        next();
        break;
      case " ":
        e.shiftKey ? prev() : next();
        break;
      case "ArrowLeft":
      case "ArrowUp":
      case "PageUp":
      case "Backspace":
      case "h":
      case "k":
        prev();
        break;
      case "Home":
        go(0);
        break;
      case "End":
        go(n - 1, steps(n - 1));
        break;
      case "f":
      case "F":
        if (!doc.fullscreenElement) doc.documentElement.requestFullscreen?.().catch(() => {});
        else doc.exitFullscreen?.();
        break;
      case "s":
      case "S":
      case "p":
      case "P":
        openPresenter();
        break;
      case "b":
      case "B":
      case ".":
        if (presenter) send({ type: "black" });
        else doc.body.classList.toggle("is-black");
        break;
      case "t":
      case "T":
        if (pv) togglePause();
        break;
      case "r":
      case "R":
        if (pv) resetTimer();
        break;
      case "?":
        toggleHelp();
        break;
      case "Escape":
        toggleHelp(false);
        doc.body.classList.remove("is-black");
        break;
      default:
        return;
    }
    e.preventDefault();
  });

  let touch = null;
  doc.addEventListener("touchstart", (e) => (touch = e.touches.length === 1 ? e.touches[0] : null), { passive: true });
  doc.addEventListener("touchend", (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) (dx < 0 ? next : prev)();
    touch = null;
  });

  window.addEventListener("hashchange", () => {
    if (!presenter && fromHash()) render();
  });
  window.addEventListener("resize", () => {
    fit();
    scaleFrames();
  });

  /* ---------- start ---------- */

  if (presenter) buildPresenter();
  else fromHash();
  fit();
  render();
  doc.body.classList.add("is-ready");
})();
