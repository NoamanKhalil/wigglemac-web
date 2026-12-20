/*
  The two demo films, drawn from Wiggle's real interface (see wiggle-ui.css).
  Each film builds its DOM once and draws any moment from the time alone, so it can be seeked
  in any order: build(root) returns render(seconds). HyperFrames (shake) and Remotion (ask) both use it.
  Nothing here sends, captures, or listens.
*/
(function () {
  "use strict";

  // Timing helpers.
  const seg = (t, a, b) => (t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a));
  const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const easeOut = (p) => 1 - Math.pow(1 - p, 3);
  const lerp = (a, b, p) => a + (b - a) * p;
  const within = (t, a, b) => t >= a && t < b;

  /** Seconds spent inside `spans` ([start, end] pairs) up to `t`. */
  const timeIn = (t, spans) => spans.reduce((sum, [a, b]) => sum + Math.max(0, Math.min(t, b) - a), 0);

  const make = (html) => {
    const template = document.createElement("template");
    template.innerHTML = html.trim();
    return template.content.firstElementChild;
  };
  const icon = (name, extra = "") => `<i class="wg-i i-${name} ${extra}"></i>`;
  const button = (name, extra = "") => `<span class="wg-btn ${extra}">${icon(name)}</span>`;

  /** Center of `el` in screen points, ignoring transforms. */
  function centerOf(el, screen) {
    let x = el.offsetWidth / 2, y = el.offsetHeight / 2, node = el;
    while (node && node !== screen) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent;
    }
    return [x, y];
  }

  /** Pointer position: from `start`, each move eases to its point over its duration. */
  function pointerAt(t, start, moves) {
    let [x, y] = start;
    for (const move of moves) {
      if (t < move.at) break;
      const p = easeInOut(seg(t, move.at, move.at + (move.dur ?? 0.5)));
      const [tx, ty] = typeof move.to === "function" ? move.to() : move.to;
      x = lerp(x, tx, p);
      y = lerp(y, ty, p);
    }
    return [x, y];
  }

  /** Wraps every word of `el` in a span, so a reply can stream in word by word. */
  function splitWords(el) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    for (const text of texts) {
      const parts = text.textContent.split(/(\s+)/);
      const fragment = document.createDocumentFragment();
      for (const part of parts) {
        if (!part) continue;
        if (/^\s+$/.test(part)) fragment.appendChild(document.createTextNode(part));
        else {
          const span = document.createElement("span");
          span.className = "wg-w";
          span.textContent = part;
          fragment.appendChild(span);
        }
      }
      text.parentNode.replaceChild(fragment, text);
    }
    const words = Array.from(el.querySelectorAll(".wg-w"));
    const blocks = Array.from(el.querySelectorAll("p, li")).map((block) => ({
      el: block,
      first: words.indexOf(block.querySelector(".wg-w")),
    }));
    return {
      count: words.length,
      show(n) {
        words.forEach((word, i) => { word.hidden = i >= n; });
        blocks.forEach((block) => { block.el.hidden = block.first >= n; });
      },
    };
  }

  // Shared pieces of the screen.

  const POINTER_SVG =
    '<svg viewBox="0 0 17 25" aria-hidden="true"><path d="M1.5 1.5v18l4.1-3.9 3 7 3-1.3-2.9-6.9h5.8z" fill="#000" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>';

  const SPINNER = `<span class="wg-spinner">${Array.from({ length: 8 }, (_, i) => `<i style="transform: rotate(${i * 45}deg)"></i>`).join("")}</span>`;

  function drawSpinners(root, t) {
    const step = Math.floor(t * 12) % 8;
    root.querySelectorAll(".wg-spinner").forEach((spinner) => {
      spinner.querySelectorAll("i").forEach((spoke, i) => {
        spoke.style.opacity = String(0.25 + 0.75 * (((i - step + 8) % 8) / 7));
      });
    });
  }

  function menubar(app) {
    return `
      <div class="wg-menubar">
        <b>${app}</b><span>File</span><span>Edit</span><span>View</span><span>Window</span><span>Help</span>
        <span class="wg-sp"></span>
        <span class="wg-status">${icon("motion")}${icon("wifi")}<i class="wg-i i-battery" style="width:20px"></i><span>Fri 9:41</span></span>
      </div>`;
  }

  function stage(root, app) {
    root.innerHTML = "";
    const film = make(`
      <div class="wg-film">
        <div class="wg-strip"></div>
        <div class="wg-screen">${menubar(app)}</div>
        <div class="wg-caption"></div>
      </div>`);
    root.appendChild(film);
    const screen = film.querySelector(".wg-screen");
    const pointer = make(`<div class="wg-pointer">${POINTER_SVG}</div>`);
    const ring = make('<div class="wg-ring"><div class="wg-glow"></div><div class="wg-band"></div></div>');
    return { film, screen, pointer, ring, caption: film.querySelector(".wg-caption") };
  }

  function captions(container, list) {
    container.innerHTML = list.map(([, , text]) => `<p>${text}</p>`).join("");
    const lines = Array.from(container.children);
    return (t) => {
      list.forEach(([start, end], i) => {
        const fade = Math.min(start === 0 ? 1 : seg(t, start, start + 0.25), 1 - seg(t, end - 0.2, end));
        lines[i].style.opacity = String(fade);
        lines[i].style.transform = `translateY(${start === 0 ? 0 : (1 - easeOut(seg(t, start, start + 0.3))) * 14}px)`;
      });
    };
  }

  /** The pointer, with the ring around it while Wiggle is open. */
  function drawPointer(parts, t, [x, y], ring) {
    const press = ring.clicks.some((c) => within(t, c, c + 0.14)) ? 0.86 : 1;
    parts.pointer.style.transform = `translate(${x - 1.5}px, ${y - 1.5}px) scale(${press})`;
    parts.pointer.style.transformOrigin = "1.5px 1.5px";

    // Appear: fade in, spring from 0.3. Disappear: shrink to 0.3 and fade over 0.2 s.
    let scale = 0, opacity = 0;
    for (const [shown, hidden] of ring.visible) {
      if (t < shown) continue;
      if (t < hidden) {
        const since = t - shown;
        opacity = seg(t, shown, shown + 0.15);
        scale = 1 - 0.7 * Math.exp(-9 * since) * Math.cos(14 * since);
      } else if (t < hidden + 0.2) {
        const p = seg(t, hidden, hidden + 0.2);
        opacity = 1 - p;
        scale = lerp(1, 0.3, p);
      }
    }
    // One turn every 2 s, three times as fast while busy, when it also breathes.
    const busyFor = timeIn(t, ring.busy);
    const spin = (t * 180 + busyFor * 360) % 360;
    const busySpan = ring.busy.find(([a, b]) => within(t, a, b));
    const breathe = busySpan ? 1 + 0.06 * (1 - Math.cos(((t - busySpan[0]) / 0.52) * Math.PI)) : 1;
    parts.ring.style.opacity = String(opacity);
    parts.ring.style.transform = `translate(${x + 6}px, ${y + 10}px) scale(${scale * breathe})`;
    parts.ring.style.setProperty("--spin", `${spin}deg`);
  }

  /** The panel's border: it spins only while busy, and keeps its angle when it stops. */
  function drawBorder(card, t, busySpans) {
    const busy = busySpans.some(([a, b]) => within(t, a, b));
    card.classList.toggle("wg-busy", busy);
    card.style.setProperty("--spin", `${(timeIn(t, busySpans) * 240) % 360}deg`);
  }

  function chatCard() {
    const card = make(`
      <div class="wg-card wg-chat">
        <div class="wg-transcript" hidden>
          <div class="wg-turn">
            <div class="wg-turn-head"><span class="wg-turn-thumb" hidden></span><span class="wg-prompt"></span></div>
            <div class="wg-waiting">${SPINNER}</div>
            <div class="wg-md"></div>
            <div class="wg-copy-row"><span class="wg-copy">${icon("doc")}Copy answer</span></div>
          </div>
        </div>
        <div class="wg-divider wg-after-transcript" hidden></div>
        <div class="wg-chip" hidden>
          <span class="wg-thumb"></span><span class="wg-label">Screenshot</span><span style="flex:1"></span>
          ${button("save")}${button("xfill")}
        </div>
        <div class="wg-input">
          ${icon("sparkle", "wg-spectrum")}
          <div class="wg-field"><span class="wg-ph"></span><span class="wg-text"></span><span class="wg-caret"></span></div>
          <span class="wg-capturing" hidden>${SPINNER}</span>
          ${button("camera", "wg-camera")}
          ${button("mic", "wg-mic")}
          <span class="wg-meter" hidden><span></span><span></span><span></span><span></span></span>
          ${button("list", "wg-list")}
          ${button("stopfill", "wg-stop")}
        </div>
        <div class="wg-autosend" hidden>
          <span class="wg-bar"><span></span></span><span class="wg-secondary">Sending… esc to edit</span><span style="flex:1"></span><span class="wg-link">Don't Send</span>
        </div>
        <div class="wg-footer">
          <span class="wg-model">Apple Intelligence${icon("updown")}</span>
          <span style="flex:1"></span>
          ${button("compose", "wg-new")}
          ${button("pin")}
          <span>↩ send · esc to close</span>
        </div>
      </div>`);
    const q = (selector) => card.querySelector(selector);
    return {
      card,
      transcript: q(".wg-transcript"),
      divider: q(".wg-after-transcript"),
      turnThumb: q(".wg-turn-thumb"),
      prompt: q(".wg-prompt"),
      waiting: q(".wg-waiting"),
      md: q(".wg-md"),
      copy: q(".wg-copy-row"),
      chip: q(".wg-chip"),
      chipThumb: q(".wg-chip .wg-thumb"),
      placeholder: q(".wg-ph"),
      text: q(".wg-text"),
      caret: q(".wg-caret"),
      capturing: q(".wg-capturing"),
      camera: q(".wg-camera"),
      mic: q(".wg-mic"),
      meter: q(".wg-meter"),
      meterBars: Array.from(card.querySelectorAll(".wg-meter span")),
      list: q(".wg-list"),
      stop: q(".wg-stop"),
      autosend: q(".wg-autosend"),
      autosendBar: q(".wg-bar > span"),
      newChat: q(".wg-new"),
    };
  }

  /** Typed text, a character at a time from `start` to `end`. */
  const typed = (text, t, start, end) => text.slice(0, Math.round(text.length * seg(t, start, end)));

  function drawField(chat, t, { text, placeholder, focused = true, typing = false }) {
    chat.text.textContent = text;
    chat.placeholder.textContent = placeholder;
    chat.placeholder.hidden = text.length > 0;
    chat.caret.classList.toggle("wg-at-start", text.length === 0);
    // The caret holds still while typing, then blinks.
    chat.caret.hidden = !focused || (!typing && Math.floor(t / 0.53) % 2 === 1);
  }

  /** The card fades and grows from 0.96 as it appears, like the app's stage transition. */
  function drawCardPresence(card, t, shownAt, hiddenAt) {
    const visible = t >= shownAt && t < hiddenAt + 0.1;
    card.hidden = !visible;
    if (!visible) return;
    const p = easeOut(seg(t, shownAt, shownAt + 0.2));
    const out = seg(t, hiddenAt, hiddenAt + 0.1);
    card.style.opacity = String(p * (1 - out));
    card.style.transform = `scale(${lerp(0.96, 1, p)})`;
  }

  // Film 1: shake to open, attach the screen, ask about it.

  const TRIALS = [46, 49, 52, 55, 57, 61, 41, 50, 62, 65, 69, 71];
  const PAID = [72, 74, 75, 79, 80, 84, 70, 76, 85, 87, 88, 91];
  const TARGET = 45;

  function chartSVG() {
    const x0 = 64, x1 = 736, top = 52, bottom = 296;
    const x = (i) => x0 + (i * (x1 - x0)) / 11;
    const y = (v) => bottom - (v / 100) * (bottom - top);
    const line = (values) => values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
    const grid = [0, 25, 50, 75, 100]
      .map((v) => `<line x1="${x0}" x2="${x1}" y1="${y(v)}" y2="${y(v)}" stroke="#E8E8E8"/><text x="${x0 - 10}" y="${y(v) + 4}" text-anchor="end">${v}</text>`)
      .join("");
    const labels = TRIALS.map((_, i) => `<text x="${x(i)}" y="${bottom + 22}" text-anchor="middle">W${i + 1}</text>`).join("");
    const dots = (values, color) => values.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="3" fill="#fff" stroke="${color}" stroke-width="2"/>`).join("");
    return `
      <svg viewBox="0 0 760 338" width="760" height="338" style="position:absolute;left:0;top:28px;font:11px -apple-system,BlinkMacSystemFont,Inter,sans-serif;fill:#8A8A8E">
        <g transform="translate(24 24)">
          <line x1="0" x2="16" y1="0" y2="0" stroke="#3B76E0" stroke-width="2.5"/><text x="22" y="4" fill="#3C3C43">Trials</text>
          <line x1="78" x2="94" y1="0" y2="0" stroke="#E8B931" stroke-width="2.5"/><text x="100" y="4" fill="#3C3C43">Paid</text>
          <line x1="146" x2="162" y1="0" y2="0" stroke="#3F9A62" stroke-width="1.6" stroke-dasharray="4 3"/><text x="168" y="4" fill="#3C3C43">Target</text>
        </g>
        ${grid}${labels}
        <line x1="${x0}" x2="${x1}" y1="${y(TARGET)}" y2="${y(TARGET)}" stroke="#3F9A62" stroke-width="1.6" stroke-dasharray="6 5"/>
        <polyline points="${line(PAID)}" fill="none" stroke="#E8B931" stroke-width="2.5" stroke-linejoin="round"/>
        <polyline points="${line(TRIALS)}" fill="none" stroke="#3B76E0" stroke-width="2.5" stroke-linejoin="round"/>
        ${dots(PAID, "#E8B931")}${dots(TRIALS, "#3B76E0")}
      </svg>`;
  }

  /** A tiny picture of the screen, for the screenshot chip and the sent question. */
  function miniScreen(fill) {
    return `<svg viewBox="0 0 840 420" preserveAspectRatio="xMidYMid ${fill ? "slice" : "meet"}" style="display:block;width:100%;height:100%">
      <defs><linearGradient id="wg-wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4C9B8"/><stop offset=".5" stop-color="#E6E1EC"/><stop offset="1" stop-color="#B9CCF2"/></linearGradient></defs>
      <rect width="840" height="420" fill="url(#wg-wall)"/>
      <rect width="840" height="24" fill="#fff" opacity=".6"/>
      <rect x="40" y="40" width="760" height="366" rx="10" fill="#fff"/>
      <rect x="40" y="40" width="760" height="28" rx="10" fill="#F2F2F2"/>
      <g transform="translate(40 68)">
        <polyline points="${PAID.map((v, i) => `${64 + i * 61},${296 - v * 2.44}`).join(" ")}" fill="none" stroke="#E8B931" stroke-width="7"/>
        <polyline points="${TRIALS.map((v, i) => `${64 + i * 61},${296 - v * 2.44}`).join(" ")}" fill="none" stroke="#3B76E0" stroke-width="7"/>
      </g>
    </svg>`;
  }

  const shake = {
    duration: 18,
    build(root) {
      const parts = stage(root, "Reports");
      const { screen } = parts;
      const win = make(`<div class="wg-win" style="left:40px;top:40px;width:760px;height:366px">
          <div class="wg-titlebar"><span class="wg-lights"><span></span><span></span><span></span></span>Signups by week</div>
          ${chartSVG()}
        </div>`);
      screen.appendChild(win);
      const chat = chatCard();
      screen.appendChild(chat.card);
      screen.appendChild(parts.ring);
      screen.appendChild(parts.pointer);
      chat.chipThumb.innerHTML = miniScreen(true);
      chat.turnThumb.innerHTML = miniScreen(false);
      chat.turnThumb.style.cssText = "width:48px;height:24px;border-radius:3px;overflow:hidden;flex:none";
      chat.md.innerHTML = `
        <p>Trials fell by about a third in week 7, from <b>61</b> to <b>41</b>, then recovered by week 9.</p>
        <ul>
          <li><span><b>Paid</b> (yellow) dipped less, from 84 to 70.</span></li>
          <li><span>Week 7 is the only week below the dashed <b>target</b> line.</span></li>
        </ul>`;
      const reply = splitWords(chat.md);

      // Where the pointer is when Wiggle opens: the panel sits 14 pt below-right, the card 8 pt inside it.
      const anchor = [280, 96];
      chat.card.style.left = `${anchor[0] + 22}px`;
      chat.card.style.top = `${anchor[1] + 22}px`;

      const T = {
        shakeStart: 2.4, shakeEnd: 3.4, open: 3.5,
        toCamera: 4.5, click: 5.2, captured: 5.8,
        typeStart: 6.3, typeEnd: 8.1, send: 8.4,
        streamStart: 9.3, streamEnd: 12.3, close: 14.6,
      };
      const question = "What happened after week 6?";
      const busy = [[T.click, T.captured], [T.send, T.streamEnd]];
      const ring = { visible: [[T.open - 0.05, T.close]], busy, clicks: [T.click] };
      const drawCaption = captions(parts.caption, [
        [0, 2.3, "You're stuck on something on screen."],
        [2.3, 3.6, "Shake the pointer."],
        [3.6, 5.0, "Wiggle opens right at the cursor."],
        [5.0, 8.3, "The camera button attaches this screen."],
        [8.3, 12.4, "Ask about it. The answer streams in."],
        [12.4, 14.6, "Copy it, or ask a follow-up."],
        [14.6, 16.3, "Esc, or another wiggle, closes it."],
        [16.3, 18, "Wiggle for Mac. Early access."],
      ]);

      function drawUI(t) {
        drawCardPresence(chat.card, t, T.open, T.close);
        drawBorder(chat.card, t, busy);
        const capturing = within(t, T.click, T.captured);
        const attached = within(t, T.captured, T.send);
        const sent = t >= T.send;
        chat.capturing.hidden = !capturing;
        chat.camera.hidden = capturing;
        chat.chip.hidden = !attached;
        chat.transcript.hidden = !sent;
        chat.divider.hidden = !sent;
        chat.newChat.hidden = !sent;
        chat.stop.hidden = !within(t, T.send, T.streamEnd);
        chat.turnThumb.hidden = !sent;
        chat.prompt.textContent = question;
        chat.waiting.hidden = !within(t, T.send, T.streamStart);
        reply.show(Math.round(reply.count * seg(t, T.streamStart, T.streamEnd)));
        chat.md.hidden = t < T.streamStart;
        chat.copy.hidden = t < T.streamEnd;
        const placeholder = capturing ? "Capturing…" : attached ? "Ask about this screen…" : sent ? "Ask a follow-up…" : "Ask anything…";
        drawField(chat, t, {
          text: attached ? typed(question, t, T.typeStart, T.typeEnd) : "",
          placeholder,
          typing: within(t, T.typeStart, T.typeEnd + 0.1),
        });
        drawSpinners(chat.card, t);
      }

      let targets = null;
      // Text widths change once web fonts load; measure again then.
      document.fonts?.ready.then(() => { targets = null; });
      function measure() {
        drawUI(T.toCamera);
        targets = { camera: centerOf(chat.camera, screen) };
      }

      return (t) => {
        if (!targets && screen.offsetWidth > 0) measure();
        drawUI(t);
        drawCaption(t);
        let [x, y] = pointerAt(t, [232, 150], [
          { at: 0.6, to: anchor, dur: 1.6 },
          { at: T.toCamera, to: () => (targets ? targets.camera : anchor), dur: 0.6 },
          { at: T.captured + 0.2, to: [anchor[0] - 6, anchor[1] + 4], dur: 0.7 },
        ]);
        // Five quick strokes.
        const p = seg(t, T.shakeStart, T.shakeEnd);
        if (p > 0 && p < 1) x += 30 * Math.sin(p * 5 * Math.PI) * Math.min(1, Math.sin(p * Math.PI) * 2.5);
        drawPointer(parts, t, [x, y], ring);
      };
    },
  };

  // Film 2: ask out loud, then replay a workflow.

  const SHEET = {
    left: 40, top: 40,
    rowHead: 34, col: 140, colHead: 20, row: 24,
    columns: ["A", "B", "C", "D", "E"],
    rows: [
      ["Week", "Region", "Sales", "Tax (18%)"],
      ["W1", "North", "2,180", "392.40"],
      ["W2", "South", "1,940", "349.20"],
      ["W3", "East", "2,310", "415.80"],
      ["W4", "North", "2,060", "370.80"],
    ],
  };
  /** Center of a cell (column 0 = A, row 1 = the header row) in screen points. */
  const cellCenter = (col, row) => [
    SHEET.left + SHEET.rowHead + col * SHEET.col + SHEET.col / 2,
    SHEET.top + 28 + SHEET.colHead + (row - 1) * SHEET.row + SHEET.row / 2,
  ];

  function sheetHTML() {
    const cells = [];
    const at = (col, row, text, cls = "") => {
      const x = SHEET.rowHead + col * SHEET.col, y = SHEET.colHead + (row - 1) * SHEET.row;
      cells.push(`<div class="wg-cell ${cls}" data-cell="${col},${row}" style="left:${x}px;top:${y}px;width:${SHEET.col}px">${text}</div>`);
    };
    cells.push(`<div class="wg-cell wg-colhead" style="left:0;top:0;width:${SHEET.rowHead}px"></div>`);
    SHEET.columns.forEach((letter, col) => {
      cells.push(`<div class="wg-cell wg-colhead" style="left:${SHEET.rowHead + col * SHEET.col}px;top:0;width:${SHEET.col}px">${letter}</div>`);
    });
    for (let row = 1; row <= 12; row++) {
      cells.push(`<div class="wg-cell wg-rowhead" style="left:0;top:${SHEET.colHead + (row - 1) * SHEET.row}px;width:${SHEET.rowHead}px">${row}</div>`);
      for (let col = 0; col < SHEET.columns.length; col++) {
        const text = SHEET.rows[row - 1]?.[col] ?? "";
        const numeric = col >= 2;
        at(col, row, text, `${row === 1 ? "wg-label" : ""} ${numeric && row > 1 ? "wg-num" : ""}`);
      }
    }
    return `<div class="wg-sheet">${cells.join("")}<div class="wg-sel"></div></div>`;
  }

  function workflowCard() {
    const rows = [
      ["Fill weekly totals", "14 steps · 4 s"],
      ["Out-of-office reply", "6 steps · 8 s"],
      ["Rename screenshots", "9 steps · 12 s"],
    ];
    const card = make(`
      <div class="wg-card wg-workflows">
        <div class="wg-wf-head">
          ${button("back")}
          ${icon("list", "wg-spectrum")}
          <span class="wg-title">Workflows</span>
          <span style="flex:1"></span>
          <span class="wg-record">${icon("record")}Record</span>
        </div>
        <div class="wg-divider"></div>
        <div class="wg-wf-list">
          ${rows.map(([name, summary]) => `
            <div class="wg-wf-row">
              <div><div class="wg-name">${name}</div><div class="wg-sum">${summary}</div></div>
              <span style="flex:1"></span>
              <span class="wg-tools">${button("pencil")}${button("bubble")}${button("trash")}</span>
              ${button("play", "wg-run")}
            </div>`).join("")}
        </div>
        <div class="wg-divider"></div>
        <div class="wg-wf-foot">
          <span>Run 1×</span>
          <span class="wg-stepper"><i class="wg-i i-updown" style="height:15px"></i></span>
          <span style="flex:1"></span>
          <span class="wg-secondary">esc pauses · wiggle stops</span>
        </div>
      </div>`);
    return { card, rows: Array.from(card.querySelectorAll(".wg-wf-row")), runs: Array.from(card.querySelectorAll(".wg-run")) };
  }

  function controlBar() {
    const card = make(`
      <div class="wg-card wg-control">
        <i class="wg-i i-playcircle wg-spectrum wg-symbol"></i>
        <div style="min-width:0"><div class="wg-title">Fill weekly totals</div><div class="wg-detail"></div></div>
        <span style="flex:1"></span>
        <span class="wg-cbtn wg-pause">${icon("pause")}</span>
        <span class="wg-cbtn wg-stopbtn">${icon("stop")}</span>
      </div>`);
    return {
      card,
      symbol: card.querySelector(".wg-symbol"),
      detail: card.querySelector(".wg-detail"),
      pause: card.querySelector(".wg-pause"),
      stop: card.querySelector(".wg-stopbtn"),
    };
  }

  const ask = {
    duration: 23.5,
    build(root) {
      const parts = stage(root, "Sheets");
      const { screen } = parts;
      const win = make(`<div class="wg-win" style="left:${SHEET.left}px;top:${SHEET.top}px;width:760px;height:366px">
          <div class="wg-titlebar"><span class="wg-lights"><span></span><span></span><span></span></span>Weekly sales</div>
          ${sheetHTML()}
        </div>`);
      screen.appendChild(win);
      const cell = (col, row) => win.querySelector(`[data-cell="${col},${row}"]`);
      const selection = win.querySelector(".wg-sel");
      const chat = chatCard();
      const flows = workflowCard();
      const bar = controlBar();
      screen.append(chat.card, flows.card, bar.card, parts.ring, parts.pointer);
      chat.md.innerHTML = "<p><b>441.</b> That's 2,450 × 0.18.</p>";
      const reply = splitWords(chat.md);

      const anchor = [300, 70];
      for (const card of [chat.card, flows.card]) {
        card.style.left = `${anchor[0] + 22}px`;
        card.style.top = `${anchor[1] + 22}px`;
      }
      // Bottom center of the screen, 12 pt in, as the app places it when the workflow doesn't click there.
      bar.card.style.left = `${(840 - 304) / 2}px`;
      bar.card.style.top = `${420 - 12 - 62 + 8}px`;

      const T = {
        open: -1, toMic: 0.9, micClick: 1.5,
        speakStart: 2.0, speakEnd: 4.3, heard: 4.6, send: 6.6,
        streamStart: 7.2, streamEnd: 8.4,
        toList: 9.4, listClick: 10.1,
        toRow: 10.8, toPlay: 11.6, playClick: 12.2,
        countdown: 12.75, runStart: 15.75, finished: 19.3, barHidden: 21.8,
      };
      const question = "What's 18% of 2450";
      const spoken = ["What's", "What's 18%", "What's 18% of", "What's 18% of 2450"];

      // The replay: click A6, type W5, click B6, type West, click C6, type 2450, Return. 14 steps.
      const steps = [];
      const addStep = (at, kind, value) => steps.push({ at, kind, value });
      addStep(16.0, "click", [0, 6]);
      ["W", "5"].forEach((c, i) => addStep(16.25 + i * 0.15, "key", c));
      addStep(16.8, "click", [1, 6]);
      ["W", "e", "s", "t"].forEach((c, i) => addStep(17.05 + i * 0.13, "key", c));
      addStep(17.9, "click", [2, 6]);
      ["2", "4", "5", "0"].forEach((c, i) => addStep(18.15 + i * 0.13, "key", c));
      addStep(18.85, "return");
      const clickTimes = steps.filter((s) => s.kind === "click").map((s) => s.at);

      const chatBusy = [[T.micClick, T.heard], [T.send, T.streamEnd]];
      const barBusy = [[T.countdown - 0.35, T.finished]];
      const ring = {
        visible: [[T.open, T.playClick + 0.2]],
        busy: chatBusy,
        clicks: [T.micClick, T.listClick, T.playClick, ...clickTimes],
      };
      const drawCaption = captions(parts.caption, [
        [0, 1.4, "Ask out loud."],
        [1.4, 4.6, "Click the mic and talk. It's transcribed on your Mac."],
        [4.6, 6.6, "After a pause it sends. Esc lets you edit first."],
        [6.6, 9.4, "The answer appears at the cursor."],
        [9.4, 12.3, "Workflows replay clicks and typing you recorded."],
        [12.3, 15.7, "A run starts after a 3-second countdown."],
        [15.7, 19.3, "A small bar shows each step. Esc pauses; a wiggle stops."],
        [19.3, 21.8, "It clicks the same spots you did."],
        [21.8, 23.5, "Wiggle for Mac. Early access."],
      ]);

      function drawSheet(t) {
        // What each cell holds at time t.
        const typedInto = new Map();
        let selected = [3, 5], editing = null;
        for (const step of steps) {
          if (t < step.at) break;
          if (step.kind === "click") {
            selected = step.value;
            editing = selected;
          } else if (step.kind === "key") {
            const key = editing.join();
            typedInto.set(key, (typedInto.get(key) ?? "") + step.value);
          } else if (step.kind === "return") {
            selected = [2, 7];
            editing = null;
          }
        }
        const entries = { "0,6": "W5", "1,6": "West", "2,6": "2450" };
        for (const key of Object.keys(entries)) {
          const [col, row] = key.split(",").map(Number);
          let text = typedInto.get(key) ?? "";
          if (col === 2 && !editing && text === "2450") text = "2,450";
          cell(col, row).textContent = text;
          cell(col, row).classList.toggle("wg-num", col === 2 && text === "2,450");
        }
        const done = t >= steps[steps.length - 1].at;
        cell(3, 6).textContent = done ? "441.00" : "";
        cell(3, 6).classList.add("wg-num");
        const x = SHEET.rowHead + selected[0] * SHEET.col, y = SHEET.colHead + (selected[1] - 1) * SHEET.row;
        selection.style.cssText = `left:${x - 1}px;top:${y - 1}px;width:${SHEET.col + 1}px;height:${SHEET.row + 1}px`;
      }

      function drawChat(t) {
        drawCardPresence(chat.card, t, T.open, T.listClick);
        drawBorder(chat.card, t, chatBusy);
        const listening = within(t, T.micClick, T.heard);
        const waitingToSend = within(t, T.heard, T.send);
        const sent = t >= T.send;
        chat.mic.hidden = listening;
        chat.meter.hidden = !listening;
        chat.capturing.hidden = true;
        chat.chip.hidden = true;
        chat.turnThumb.hidden = true;
        chat.transcript.hidden = !sent;
        chat.divider.hidden = !sent;
        chat.newChat.hidden = !sent;
        chat.stop.hidden = !within(t, T.send, T.streamEnd);
        chat.prompt.textContent = question;
        chat.waiting.hidden = !within(t, T.send, T.streamStart);
        reply.show(Math.round(reply.count * seg(t, T.streamStart, T.streamEnd)));
        chat.md.hidden = t < T.streamStart;
        chat.copy.hidden = t < T.streamEnd;
        chat.autosend.hidden = !waitingToSend;
        chat.autosendBar.style.width = `${(1 - seg(t, T.heard, T.send)) * 100}%`;

        // Partial transcripts arrive as you speak.
        const heardWords = Math.floor(seg(t, T.speakStart, T.speakEnd) * spoken.length + 0.0001);
        const text = listening || waitingToSend ? (heardWords > 0 ? spoken[Math.min(heardWords, spoken.length) - 1] : "") : "";
        drawField(chat, t, {
          text,
          placeholder: listening ? "Listening on this Mac… (start with “screenshot” to attach one)" : sent ? "Ask a follow-up…" : "Ask anything…",
          typing: listening,
        });

        // The level meter follows the voice: the middle bars move most.
        const talking = within(t, T.speakStart - 0.1, T.speakEnd + 0.1);
        const level = talking ? 0.35 + 0.65 * Math.abs(Math.sin(t * 11.3) * Math.sin(t * 4.1 + 1)) : 0.04;
        [0.55, 0.85, 1.0, 0.7].forEach((weight, i) => {
          chat.meterBars[i].style.height = `${4 + 12 * level * weight}px`;
        });
        drawSpinners(chat.card, t);
      }

      function drawWorkflows(t) {
        drawCardPresence(flows.card, t, T.listClick, T.playClick);
        flows.rows.forEach((row, i) => row.classList.toggle("wg-hover", i === 0 && within(t, T.toRow + 0.4, T.playClick + 0.1)));
      }

      function drawBar(t) {
        const shown = t >= T.countdown - 0.35 && t < T.barHidden + 0.25;
        bar.card.hidden = !shown;
        if (!shown) return;
        const appear = easeOut(seg(t, T.countdown - 0.35, T.countdown - 0.15));
        const leave = seg(t, T.barHidden, T.barHidden + 0.25);
        bar.card.style.opacity = String(appear * (1 - leave));
        drawBorder(bar.card, t, barBusy);
        const finished = t >= T.finished;
        bar.pause.hidden = finished || t < T.runStart;
        bar.stop.hidden = finished;
        bar.symbol.className = finished ? "wg-i i-checkcircle wg-symbol" : "wg-i i-playcircle wg-spectrum wg-symbol";
        bar.symbol.style.color = finished ? "#34C759" : "";
        if (finished) bar.detail.textContent = "Finished · 14 steps";
        else if (t < T.runStart) bar.detail.textContent = `Starting in ${3 - Math.floor(t - T.countdown)}… · esc cancels`;
        else {
          const done = steps.filter((s) => t >= s.at).length;
          bar.detail.textContent = `Step ${Math.min(done + 1, 14)} of 14`;
        }
      }

      function drawUI(t) {
        drawSheet(t);
        drawChat(t);
        drawWorkflows(t);
        drawBar(t);
      }

      let targets = null;
      // Text widths change once web fonts load; measure again then.
      document.fonts?.ready.then(() => { targets = null; });
      function measure() {
        drawUI(T.toMic);
        const mic = centerOf(chat.mic, screen);
        drawUI(T.toList);
        const list = centerOf(chat.list, screen);
        drawUI(T.toRow + 0.5);
        const row = centerOf(flows.rows[0], screen);
        const play = centerOf(flows.runs[0], screen);
        targets = { mic, list, row: [row[0] - 90, row[1] + 4], play };
      }
      const target = (name) => () => (targets ? targets[name] : anchor);

      return (t) => {
        if (!targets && screen.offsetWidth > 0) measure();
        drawUI(t);
        drawCaption(t);
        const moves = [
          { at: T.toMic, to: target("mic"), dur: 0.55 },
          { at: T.micClick + 0.3, to: [anchor[0] - 4, anchor[1] + 2], dur: 0.7 },
          { at: T.toList, to: target("list"), dur: 0.6 },
          { at: T.toRow, to: target("row"), dur: 0.5 },
          { at: T.toPlay, to: target("play"), dur: 0.5 },
        ];
        // During the run the pointer moves on its own: to each cell just before it's clicked.
        for (const at of clickTimes) {
          const step = steps.find((s) => s.at === at);
          moves.push({ at: at - 0.3, to: cellCenter(step.value[0], step.value[1]), dur: 0.28 });
        }
        moves.push({ at: T.finished + 0.3, to: [560, 300], dur: 0.8 });
        drawPointer(parts, t, pointerAt(t, anchor, moves), ring);
      };
    },
  };

  globalThis.WiggleFilms = { shake, ask };
})();
