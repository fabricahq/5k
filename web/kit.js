// What a section's view.js may use. It runs in a frame with no network and no way out: code comes from the page around
// it, by asking. sections/KIT.md describes everything here.
"use strict";
(() => {
  const root = document.getElementById("root");
  const data = JSON.parse(document.getElementById("data").textContent);
  const around = JSON.parse(document.getElementById("around").textContent);
  const nothing = (v) => v === null || v === undefined || v === false || v === true || v === "";

  // html`<p class=${name} onclick=${fn}>${anything}</p>`: text is always text, never markup.
  function html(strings, ...values) {
    let out = "", inTag = false;
    strings.forEach((s, i) => {
      out += s;
      const open = s.lastIndexOf("<"), close = s.lastIndexOf(">");
      if (open !== close) inTag = open > close;
      if (i < values.length) out += inTag ? `~k${i}~` : `<!--k${i}-->`;
    });
    const t = document.createElement("template");
    t.innerHTML = out;
    const walker = document.createTreeWalker(t.content, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_COMMENT);
    const holes = [];
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (n.nodeType === 8) { const m = /^k(\d+)$/.exec(n.data); if (m) holes.push([n, values[m[1]]]); continue; }
      // A style element holds text, where a comment is not a comment.
      if (n.tagName === "STYLE") { n.textContent = n.textContent.replace(/<!--k(\d+)-->/g, (_, i) => values[i] ?? ""); continue; }
      for (const a of [...n.attributes]) {
        const only = /^~k(\d+)~$/.exec(a.value);
        if (only) {
          const v = values[only[1]];
          if (a.name.startsWith("on")) { n.removeAttribute(a.name); if (typeof v === "function") n.addEventListener(a.name.slice(2), v); }
          else if (v === false || v === null || v === undefined) n.removeAttribute(a.name);
          else n.setAttribute(a.name, v === true ? "" : v);
        } else if (a.value.includes("~k")) n.setAttribute(a.name, a.value.replace(/~k(\d+)~/g, (_, i) => (nothing(values[i]) ? "" : values[i])));
      }
    }
    for (const [n, v] of holes) n.replaceWith(node(v));
    return t.content;
  }
  function node(v) {
    if (v instanceof Node) return v;
    const f = document.createDocumentFragment();
    if (Array.isArray(v)) for (const x of v) f.append(node(x));
    else if (!nothing(v)) f.append(String(v));
    return f;
  }

  // `code` and **strong** inside a sentence.
  function words(text) {
    const f = document.createDocumentFragment();
    for (const p of String(text ?? "").split(/(`[^`]+`|\*\*[^*]+\*\*)/)) {
      if (!p) continue;
      const tag = p.startsWith("`") && p.length > 2 ? "code" : p.startsWith("**") && p.length > 4 ? "strong" : "";
      if (!tag) { f.append(p); continue; }
      const e = document.createElement(tag);
      e.textContent = tag === "code" ? p.slice(1, -1) : p.slice(2, -2);
      f.append(e);
    }
    return f;
  }

  // Asking the page for code.
  let asked = 0;
  const waiting = new Map(), known = new Map();
  addEventListener("message", (e) => { if (e.source !== parent) return; const done = waiting.get(e.data?.id); if (done) { waiting.delete(e.data.id); done(e.data.answer); } });
  function ask(what, about) {
    const key = JSON.stringify([what, about]);
    if (!known.has(key)) known.set(key, new Promise((done) => { const id = ++asked; waiting.set(id, done); parent.postMessage({ id, ask: what, ...about }, "*"); }).then((a) => { known.set(key, a); return a; }));
    return known.get(key);
  }

  const WORDS = new Set("abstract as async await bool boolean break case catch chan class const continue def default defer del do elif else enum export extends extern fail fails false finally fn for from func function go goto if impl implements import in interface is lambda let loop map match module mut namespace needs new nil none None null number of package pass private protected provide pub public raise range readonly return select self service static str string struct super switch test this throw throws trait true try type typeof undefined union unknown use var void where while with yield True False create table alter add column primary key references not index on insert into values update set delete constraint check policy begin commit".split(" "));
  function paint(text, file = "") {
    const ext = file.split(".").pop();
    const hash = /^(py|ya?ml|sh|bash|rb|toml|tf|hcl)$/.test(ext) || /Dockerfile|Makefile/.test(file);
    const sql = ext === "sql";
    const comment = hash ? "#[^\\n]*" : sql ? "--[^\\n]*|/\\*[\\s\\S]*?\\*/" : "//[^\\n]*|/\\*[\\s\\S]*?\\*/";
    const plain = ext === "md" || ext === "txt";
    const re = plain ? /$^/g : new RegExp(`(${comment})|("(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\`(?:\\\\.|[^\`\\\\])*\`)|(\\b\\d[\\w.]*\\b)|([A-Za-z_$][\\w$]*)(?=\\s*:(?!:|=))|([A-Za-z_][\\w]*)`, "g");
    const lines = [document.createDocumentFragment()];
    const put = (s, kind) => s.split("\n").forEach((piece, i) => {
      if (i) lines.push(document.createDocumentFragment());
      if (!piece) return;
      if (!kind) { lines.at(-1).append(piece); return; }
      const e = document.createElement("span"); e.className = kind; e.textContent = piece; lines.at(-1).append(e);
    });
    let at = 0;
    for (const m of text.matchAll(re)) {
      if (!m[0]) continue;
      if (m.index > at) put(text.slice(at, m.index));
      put(m[0], m[1] ? "t-c" : m[2] ? "t-s" : m[3] ? "t-n" : m[4] ? (WORDS.has(m[4]) && !/^(json|ya?ml|tsx?|jsx?)$/.test(ext) ? "t-k" : "t-p") : WORDS.has(sql ? m[5].toLowerCase() : m[5]) ? "t-k" : "");
      at = m.index + m[0].length;
    }
    put(text.slice(at));
    return lines;
  }

  const file = (path) => { const i = path.lastIndexOf("/"); return html`<span class="k-file"><b>${path.slice(i + 1)}</b>${i > 0 && html`<span>${path.slice(0, i)}</span>`}</span>`; };

  // code({ file, from, to, focus, side }) reads the repository. With `text` it shows that instead, for examples.
  function code(c, { title, plain, onlyFocus } = {}) {
    const f = html`<figure class="k-code"><figcaption>${title ?? file(c.file ?? "")}${c.from && html`<span class="where">${c.side === "base" ? "before, " : ""}line${c.to > c.from ? "s" : ""} ${c.from}${c.to > c.from ? `-${c.to}` : ""}</span>`}</figcaption><pre></pre></figure>`.firstChild;
    if (title === null) f.querySelector("figcaption").remove();
    const pre = f.querySelector("pre");
    const focus = new Set((c.focus ?? []).flatMap((x) => (Array.isArray(x) ? Array.from({ length: x[1] - x[0] + 1 }, (_, i) => x[0] + i) : [x])));
    const draw = (a) => {
      if (!a.ok) { pre.replaceChildren(html`<div class="trouble">${a.message}</div>`); return; }
      const painted = paint(a.lines.map((l) => l.text).join("\n"), c.file);
      const some = a.lines.some((l) => focus.has(l.n)) && !plain;
      f.classList.toggle("has-focus", some && !onlyFocus);
      const shown = [];
      let cut = false;
      a.lines.forEach((l, i) => {
        if (some && onlyFocus && !focus.has(l.n)) { cut = true; return; }
        if (cut && shown.length) shown.push(html`<div class="cut">⋯</div>`);
        cut = false;
        shown.push(html`<div class=${`l${l.added ? (c.side === "base" ? " minus" : " plus") : ""}${focus.has(l.n) && some && !onlyFocus ? " focus" : ""}`}><i>${l.n}</i><span>${painted[i]}</span></div>`);
      });
      pre.replaceChildren(...shown);
      // Where the code is taller than its place, start at the lines that matter.
      const first = pre.querySelector(".focus");
      if (first) requestAnimationFrame(() => { if (pre.scrollHeight > pre.clientHeight + 1) pre.scrollTop = first.offsetTop - 60; });
    };
    if (c.text !== undefined) { const n = c.from ?? 1; draw({ ok: true, lines: c.text.split("\n").map((text, i) => ({ n: n + i, text, added: (c.added ?? []).includes(n + i) })) }); }
    else {
      const a = ask("code", { file: c.file, from: c.from, to: c.to, side: c.side });
      if (a instanceof Promise) { pre.style.minHeight = `${((c.to ?? 10) - (c.from ?? 1) + 1) * 20 + 16}px`; a.then((x) => { pre.style.minHeight = ""; draw(x); }); } else draw(a);
    }
    return f;
  }

  // A file's whole change. `f` is a path, or one of kit.files.
  function diff(f) {
    const about = typeof f === "string" ? (around.files.find((x) => x.path === f) ?? { path: f }) : f;
    const el = html`<figure class="k-code"><pre><div class="trouble">Reading the change…</div></pre></figure>`.firstChild;
    const pre = el.querySelector("pre");
    const draw = ({ text }) => {
      const rows = [];
      let a = 0, b = 0, first = true;
      const body = text.slice(text.indexOf("\n@@") + 1).split("\n");
      if (!text.includes("\n@@")) { pre.replaceChildren(html`<div class="trouble">${about.status === "moved" ? "Moved without changing a line." : "Nothing to show as text."}</div>`); return; }
      const painted = paint(body.map((l) => l.slice(1)).join("\n"), about.path);
      body.forEach((l, i) => {
        const h = /^@@ -(\d+)(?:,\d+)? \+(\d+)/.exec(l);
        if (h) { a = +h[1]; b = +h[2]; if (!first) rows.push(html`<div class="cut">⋯</div>`); first = false; return; }
        if (l.startsWith("\\") || (l === "" && i === body.length - 1)) return;
        const kind = l[0] === "+" ? "add plus" : l[0] === "-" ? "del minus" : "";
        rows.push(html`<div class=${`l ${kind}`}><i>${l[0] === "-" ? a : b}</i><span>${painted[i]}</span></div>`);
        if (l[0] !== "+") a++;
        if (l[0] !== "-") b++;
      });
      pre.replaceChildren(...rows);
    };
    const got = ask("diff", { file: about.path, was: about.was });
    if (got instanceof Promise) got.then(draw); else draw(got);
    return el;
  }

  // value(now, before): JSON, with what `before` didn't have standing out.
  function value(now, before) {
    const rows = [];
    const has = before !== undefined && before !== null;
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const line = (deep, key, text, fresh, kind) => rows.push(html`<div class=${fresh ? "fresh" : ""}>${"  ".repeat(deep)}${key !== null && html`<span class="t-p">${key}</span>: `}${kind ? html`<span class=${kind}>${text}</span>` : text}</div>`);
    const go = (v, was, deep, key, tail, fresh) => {
      const isNew = has && (fresh || (typeof v !== "object" || v === null ? !same(v, was) : was === undefined));
      if (v && typeof v === "object") {
        const list = Array.isArray(v), keys = Object.keys(v);
        if (!keys.length) { line(deep, key, (list ? "[]" : "{}") + tail, isNew || (has && !same(v, was))); return; }
        line(deep, key, list ? "[" : "{", isNew);
        keys.forEach((k, i) => go(v[k], was && typeof was === "object" ? was[k] : undefined, deep + 1, list ? null : k, i < keys.length - 1 ? "," : "", isNew));
        line(deep, null, (list ? "]" : "}") + tail, isNew);
      } else line(deep, key, JSON.stringify(v) + tail, isNew, typeof v === "string" ? "t-s" : typeof v === "number" ? "t-n" : "t-k");
    };
    if (typeof now === "string") now.split("\n").forEach((l) => rows.push(html`<div>${l || " "}</div>`));
    else go(now, has && typeof before === "object" ? before : undefined, 0, null, "", false);
    return html`<div class="k-value">${rows}</div>`;
  }

  const NAMES = { new: "New", changed: "Changed", renamed: "Renamed", removed: "Removed", moved: "Moved", same: "" };
  const mark = (status) => (NAMES[status] ? html`<span class=${`k-mark ${status}`}>${NAMES[status]}</span>` : null);
  const count = (added, removed) => html`<span class="k-count"><b>+${added}</b><i>−${removed}</i></span>`;

  // fields([{ name, type, status, was, ref, means }]): columns or fields, read like a diff. What happened to each shows
  // as a sign, a tint and, where there was something before, the old name or type.
  const SIGNS = { new: "+", changed: "~", renamed: "→", removed: "−" };
  const ORDER = ["new", "changed", "renamed", "removed"];
  function fields(list, { key = "fields", same = 0 } = {}) {
    const [open, set] = state(`${key}-same`, false);
    const rows = [];
    const quiet = (f) => !SIGNS[f.status];
    // A long run of unchanged ones folds away, so it can't bury the ones that did change.
    const some = list.some((f) => !quiet(f));
    for (let i = 0; i < list.length; ) {
      let j = i;
      while (j < list.length && quiet(list[j])) j++;
      if (some && !open && j - i > 4) { rows.push(html`<tr class="fold"><td></td><td colspan="3"><button type="button" class="k-link" data-focus=${`${key}-${i}`} onclick=${() => set(true)}>${j - i} that didn't change</button></td></tr>`); i = j; continue; }
      const f = list[i++], kind = quiet(f) ? "same" : f.status;
      rows.push(html`<tr class=${`f-${kind}`}><td class="sign" title=${NAMES[f.status] || "Not changed"} aria-label=${NAMES[f.status] || "Not changed"}>${SIGNS[f.status] ?? ""}</td><td><code class="name">${f.name}</code>${f.status === "renamed" && f.was && html`<span class="was">was <code>${f.was}</code></span>`}${f.ref && html`<span class="ref">→ <code>${f.ref}</code></span>`}</td><td class="type">${f.status === "changed" && f.was && html`<s><code>${f.was}</code></s> `}<code>${f.type ?? ""}</code></td><td>${words(f.means ?? "")}</td></tr>`);
    }
    if (same > 0) rows.push(html`<tr class="fold"><td></td><td colspan="3">and ${same} more that didn't change</td></tr>`);
    return html`<div class="k-wide"><table class="k-fields"><tbody>${rows}</tbody></table></div>`;
  }
  // How many of each, with the word for each sign: "+ 5 new  − 1 removed".
  const tally = (list, { words: named = true } = {}) => html`<span class="k-tally">${ORDER.map((s) => [s, list.filter((f) => f.status === s).length]).filter(([, n]) => n).map(([s, n]) => html`<span class=${`f-${s}`} title=${`${n} ${NAMES[s].toLowerCase()}`}><b>${SIGNS[s]}</b>${n}${named && ` ${NAMES[s].toLowerCase()}`}</span>`)}</span>`;

  // Remembering a choice while the page is open: const [tab, setTab] = kit.state("tab", "first").
  const kept = new Map();
  const state = (key, first) => [kept.has(key) ? kept.get(key) : first, (v) => { kept.set(key, v); render(); }];
  const tabs = (key, list) => {
    const [on, set] = state(key, list[0]?.[0]);
    const bar = html`<div class="k-tabs" role="tablist">${list.map(([id, label, n]) => html`<button type="button" role="tab" data-focus=${`${key}-${id}`} aria-selected=${String(id === on)} onclick=${() => set(id)}>${label}${n !== undefined && html`<span>${n}</span>`}</button>`)}</div>`;
    return { on, bar };
  };
  const choice = (key, list) => {
    const [on, set] = state(key, list[0][0]);
    return { on, bar: html`<div class="k-seg" role="group">${list.map(([id, label]) => html`<button type="button" data-focus=${`${key}-${id}`} aria-pressed=${String(id === on)} onclick=${() => set(id)}>${label}</button>`)}</div>` };
  };

  // map({ layers, parts, links, on, pick }): parts in the layers they belong to, joined by arrows.
  function map({ layers, parts, links, on, pick }) {
    const near = new Set(on ? [on, ...links.filter((l) => l.from === on || l.to === on).flatMap((l) => [l.from, l.to])] : []);
    const el = html`<div class="k-map"><svg aria-hidden="true"></svg>${layers.filter((l) => parts.some((p) => p.layer === l.id)).map((l) => html`<div class="band"><span>${l.name}</span><div>${parts.filter((p) => p.layer === l.id).map((p) => html`<button type="button" data-part=${p.id} data-focus=${`part-${p.id}`} class=${`${p.status ?? "same"}${on && !near.has(p.id) ? " dim" : ""}`} aria-pressed=${String(p.id === on)} onclick=${() => pick?.(p.id === on ? null : p.id)}>${p.name}</button>`)}</div></div>`)}</div>`.firstChild;
    const svg = el.querySelector("svg");
    const draw = () => {
      const box = el.getBoundingClientRect();
      if (!box.width) return;
      const at = (id) => { const b = el.querySelector(`[data-part="${CSS.escape(id)}"]`)?.getBoundingClientRect(); return b && { x: b.left - box.left, y: b.top - box.top, w: b.width, h: b.height }; };
      let out = "";
      // Several lines at one edge are spread along it, so each can be followed.
      const used = new Map();
      const slot = (id, edge, total) => { const k = `${id}|${edge}`; const n = used.get(k) ?? 0; used.set(k, n + 1); return (n + 1) / (total + 1); };
      const plan = links.map((l) => { const a = at(l.from), b = at(l.to); if (!a || !b) return null; const level = Math.abs(a.y - b.y) < 20; return { l, a, b, level, down: a.y < b.y }; }).filter(Boolean);
      const total = (id, edge) => plan.filter((p) => !p.level && ((p.l.from === id && (p.down ? "b" : "t") === edge) || (p.l.to === id && (p.down ? "t" : "b") === edge))).length;
      for (const { l, a, b, level, down } of plan) {
        let d, tip;
        if (level) {
          const right = a.x < b.x, x1 = right ? a.x + a.w : a.x, x2 = right ? b.x : b.x + b.w, y = a.y + a.h / 2, y2 = b.y + b.h / 2;
          const far = parts.some((p) => { const c = at(p.id); return c && Math.abs(c.y - a.y) < 20 && c.x > Math.min(a.x, b.x) + 2 && c.x < Math.max(a.x, b.x) - 2; });
          if (far) { const ax = a.x + a.w * (right ? 0.82 : 0.18), bx = b.x + b.w * (right ? 0.35 : 0.65); d = `M${ax} ${a.y}C${ax} ${a.y - 26} ${bx} ${b.y - 26} ${bx} ${b.y - 2}`; tip = [bx, b.y - 1, 90]; }
          else { d = `M${x1} ${y}C${(x1 + x2) / 2} ${y} ${(x1 + x2) / 2} ${y2} ${x2 + (right ? -2 : 2)} ${y2}`; tip = [x2 + (right ? -1 : 1), y2, right ? 0 : 180]; }
        } else {
          const x1 = a.x + a.w * slot(l.from, down ? "b" : "t", total(l.from, down ? "b" : "t")), x2 = b.x + b.w * slot(l.to, down ? "t" : "b", total(l.to, down ? "t" : "b"));
          const y1 = down ? a.y + a.h : a.y, y2 = down ? b.y : b.y + b.h, bend = Math.max(18, Math.abs(y2 - y1) / 2);
          d = `M${x1} ${y1}C${x1} ${y1 + (down ? bend : -bend)} ${x2} ${y2 - (down ? bend : -bend)} ${x2} ${y2 + (down ? -2 : 2)}`;
          tip = [x2, y2 + (down ? -1 : 1), down ? 90 : 270];
          // A line that would run behind a part it has nothing to do with goes around it.
          const top = Math.min(y1, y2), bottom = Math.max(y1, y2);
          const between = parts.map((p) => ({ id: p.id, ...at(p.id) })).filter((c) => c.id !== l.from && c.id !== l.to && c.y > top && c.y + c.h < bottom);
          const blocked = (x, room) => between.some((c) => x > c.x - room && x < c.x + c.w + room);
          if (between.some((c) => Math.min(x1, x2) < c.x + c.w + 6 && Math.max(x1, x2) > c.x - 6)) {
            const mid = (x1 + x2) / 2, gaps = between.flatMap((c) => [c.x - 13, c.x + c.w + 13]).concat(mid).filter((x) => !blocked(x, 10)).sort((p, q) => Math.abs(p - mid) - Math.abs(q - mid));
            const side = gaps[0] ?? mid, first = Math.min(...between.map((c) => c.y)), last = Math.max(...between.map((c) => c.y + c.h)), [ya, yb] = down ? [first - 4, last + 4] : [last + 4, first - 4];
            d = `M${x1} ${y1}C${x1} ${(y1 + ya) / 2} ${side} ${(y1 + ya) / 2} ${side} ${ya}L${side} ${yb}C${side} ${(yb + y2) / 2} ${x2} ${(yb + y2) / 2} ${x2} ${y2 - (down ? 2 : -2)}`;
          }
        }
        const cls = `${l.status ?? "same"}${on && l.from !== on && l.to !== on ? " dim" : ""}`;
        out += `<path class="${cls}" d="${d}"/><path class="${cls}" d="M-6 -4L0 0L-6 4" style="stroke-dasharray:none" transform="translate(${tip[0]} ${tip[1]}) rotate(${tip[2]})"/>`;
      }
      svg.innerHTML = out;
    };
    new ResizeObserver(draw).observe(el);
    return el;
  }

  const media = (name, about = "") => (/\.(mp4|webm)$/.test(name) ? html`<video class="k-media" controls preload="metadata" src=${around.media + name} title=${about}></video>` : html`<img class="k-media" src=${around.media + name} alt=${about}>`);
  const go = (section) => parent.postMessage({ open: section }, "*");
  const link = (section, label) => (around.sections.includes(section) || around.example ? html`<button type="button" class="k-link" onclick=${() => go(section)}>${label}</button>` : node(label));

  // For a section without a view of its own: { blocks: [...] }.
  function blocks({ blocks: list = [] }) {
    const one = {
      text: (b) => b.text.split(/\n\n+/).map((p) => html`<p>${words(p)}</p>`),
      list: (b) => html`<ul>${b.items.map((x) => html`<li class="k-row">${words(x.text ?? x)}</li>`)}</ul>`,
      table: (b) => html`<div class="k-wide"><table class="k-table"><thead><tr>${b.columns.map((c) => html`<th>${c}</th>`)}</tr></thead><tbody>${b.rows.map((r) => html`<tr>${r.map((c) => html`<td>${words(c)}</td>`)}</tr>`)}</tbody></table></div>`,
      code: (b) => code(b),
      media: (b) => media(b.name, b.about),
    };
    return html`<div class="stack">${list.filter((b) => one[b.kind]).map((b) => html`<section>${b.title && html`<h2>${b.title}</h2>`}${one[b.kind](b)}${b.note && html`<p class="soft small">${words(b.note)}</p>`}</section>`)}</div>`;
  }

  let draw = null, keys = {};
  function trouble(err) { root.replaceChildren(html`<div class="k-trouble"><strong>This section's view has a mistake.</strong><pre>${err?.stack ?? String(err)}</pre></div>`); parent.postMessage({ trouble: String(err?.message ?? err) }, "*"); }
  function render() {
    if (!draw) return;
    const y = scrollY, x = [...document.querySelectorAll("[data-keep]")].map((e) => [e.dataset.keep, e.scrollLeft, e.scrollTop]);
    const had = document.activeElement?.dataset?.focus;
    keys = {};
    try { root.replaceChildren(node(draw(data, kit))); } catch (err) { trouble(err); return; }
    for (const [k, l, t] of x) { const e = document.querySelector(`[data-keep="${CSS.escape(k)}"]`); if (e) { e.scrollLeft = l; e.scrollTop = t; } }
    if (had) document.querySelector(`[data-focus="${CSS.escape(had)}"]`)?.focus({ preventScroll: true });
    scrollTo(0, y);
  }
  addEventListener("keydown", (e) => { if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; const f = keys[e.key]; if (f) { e.preventDefault(); f(); } });
  addEventListener("error", (e) => trouble(e.error ?? e.message));

  const verb = around.thread ? "Ask the thread" : "Copy a message asking an agent";
  const kit = { verb, html, words, code, diff, value, fields, tally, map, mark, count, file, tabs, choice, state, media, go, link, blocks, keys: (k) => { keys = { ...keys, ...k }; }, copy: (text) => parent.postMessage({ copy: text }, "*"), ask: (text) => parent.postMessage({ thread: text }, "*"), files: around.files, review: around };
  // After the whole file has run, so a view can keep its styles and helpers below it.
  window.view = (fn) => { draw = fn; queueMicrotask(render); };
})();
