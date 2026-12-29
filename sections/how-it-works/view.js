// Four ways to see the same change. "Follow it" comes first, because one real request going through the code explains
// more than any map of it.
view((data, kit) => {
  const { html, words } = kit;
  const layers = data.layers ?? [];
  const layer = (id) => layers.find((l) => l.id === id) ?? { id, name: id };
  const code = kit.files.filter((f) => f.kind !== "docs");
  const list = [
    data.flows?.length && ["follow", "Follow it", data.flows.length],
    data.shapes?.length && ["shapes", "Same data, layer by layer", data.shapes.length],
    data.map?.parts?.length && ["map", "Before and after"],
    code.length && layers.some((l) => l.paths) && ["code", "Where the code is", code.length],
  ].filter(Boolean);
  if (!list.length) return html`<p class="soft">Nothing in this change moves through the system.</p>`;
  const tabs = kit.tabs("tab", list);
  const body = { follow, shapes, map: beforeAfter, code: byLayer }[tabs.on];
  return html`<style>${css}</style>${tabs.bar}${body()}`;

  // One request, step by step: where it is, what it does there, what it carries, and the code that does it.
  function follow() {
    const [which, setWhich] = kit.state("flow", 0);
    const flow = data.flows[which] ?? data.flows[0];
    const [at, setAt] = kit.state(`step-${which}`, 0);
    const how = kit.choice("how", [["step", "One step"], ["all", "All the code"]]);
    const step = flow.steps[at];
    const to = (i) => () => i >= 0 && i < flow.steps.length && setAt(i);
    kit.keys({ ArrowRight: to(at + 1), ArrowLeft: to(at - 1) });
    // What was carried last, to tell what this step adds.
    const before = flow.steps.slice(0, at).findLast((s) => s.data && s.data.name === step.data?.name)?.data?.value;
    return html`<div>
      ${data.flows.length > 1 && html`<div class="flows" role="group" aria-label="What to follow">${data.flows.map((f, i) => html`<button type="button" data-focus=${`flow-${i}`} aria-pressed=${String(i === which)} onclick=${() => setWhich(i)}><strong>${f.title}</strong><span>${words(f.about ?? "")}</span></button>`)}</div>`}
      ${data.flows.length === 1 && html`<div class="lead"><h2>${flow.title}</h2><p class="soft">${words(flow.about ?? "")}</p></div>`}
      ${score(flow, at, setAt)}
      <div class="bar"><div class="walk"><button type="button" data-focus="prev" aria-label="Previous step" disabled=${at === 0} onclick=${to(at - 1)}>←</button><button type="button" data-focus="next" aria-label="Next step" disabled=${at === flow.steps.length - 1} onclick=${to(at + 1)}>→</button><span class="soft small num">Step ${at + 1} of ${flow.steps.length}</span></div>${how.bar}</div>
      ${how.on === "all" ? html`<ol class="all">${flow.steps.map((s, i) => html`<li><button type="button" class=${`no ${s.status ?? "same"}`} aria-label=${`Go to step ${i + 1}`} onclick=${() => setAt(i)}>${i + 1}</button><div><p>${words(s.does)} <span class="soft small">${layer(s.layer).name}</span></p>${s.file && kit.code(s, { onlyFocus: true })}</div></li>`)}</ol>`
      : html`<div class="step"><div class="says"><p class="soft small">${layer(step.layer).name} · ${step.part} ${kit.mark(step.status)}</p><h2>${words(step.does)}</h2>${step.why && html`<p>${words(step.why)}</p>`}
        ${flow.steps[at + 1] && html`<button type="button" class="then" data-focus="then" onclick=${to(at + 1)}><span class="small">Next</span> ${words(flow.steps[at + 1].does)}</button>`}
        ${step.data && html`<div class="card carries"><h3>${step.data.name}</h3>${kit.value(step.data.value, before)}</div>`}</div>
        ${step.file ? kit.code(step) : html`<p class="soft none">This happens outside this repository, so there is no code to show.</p>`}</div>`}
    </div>`;
  }

  // The path through the layers, read like a line of music: down is deeper into the system, right is later.
  function score(flow, at, setAt) {
    const used = layers.filter((l) => flow.steps.some((s) => s.layer === l.id));
    const n = flow.steps.length, row = 62, left = 118;
    const y = (s) => used.findIndex((l) => l.id === s.layer) * row + 29;
    const el = html`<div class="score" data-keep="score"><div class="sheet" style=${`height:${used.length * row}px;min-width:${left + n * 82}px`}>
      ${used.map((l, i) => html`<div class="lane" style=${`top:${i * row}px;height:${row}px`}><span title=${l.what ?? ""}>${l.name}</span></div>`)}
      <svg aria-hidden="true"></svg>
      ${flow.steps.map((s, i) => html`<button type="button" class=${`stop ${s.status ?? "same"}${i < at ? " past" : ""}`} data-focus=${`stop-${i}`} aria-current=${i === at ? "step" : false} style=${`top:${y(s)}px;left:calc(${left}px + (100% - ${left}px) * ${(i + 0.5) / n})`} onclick=${() => setAt(i)}><b>${i + 1}</b><span>${s.part}</span></button>`)}
      ${flow.steps.map((s, i) => s.wait && i > 0 && html`<span class="wait" style=${`top:${y(s) - 21}px;left:calc(${left}px + (100% - ${left}px) * ${(i + 0.5) / n})`}>${s.wait}</span>`)}
    </div></div>`.firstChild;
    const sheet = el.firstElementChild, svg = el.querySelector("svg");
    new ResizeObserver(() => {
      const w = sheet.clientWidth - left, x = (i) => left + (w * (i + 0.5)) / n;
      svg.innerHTML = flow.steps.slice(1).map((s, i) => {
        const x1 = x(i), y1 = y(flow.steps[i]), x2 = x(i + 1), y2 = y(s), mid = (x1 + x2) / 2;
        return `<path class="${i < at ? "past" : ""}${s.wait ? " later" : ""}" d="M${x1} ${y1}C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}"/>`;
      }).join("");
    }).observe(sheet);
    // Where the whole path doesn't fit, keep the current step in sight.
    requestAnimationFrame(() => { const s = el.querySelector("[aria-current]"); if (s && el.scrollWidth > el.clientWidth && (s.offsetLeft - 60 < el.scrollLeft + left || s.offsetLeft + 60 > el.scrollLeft + el.clientWidth)) el.scrollLeft = s.offsetLeft - el.clientWidth / 2; });
    return el;
  }

  // The same facts under the names each layer gives them.
  function shapes() {
    return html`<div class="stack">${data.shapes.map((s) => html`<section><h2>${s.name}</h2><p class="soft about">${words(s.about ?? "")}</p>
      <div class="card k-wide"><table class="k-table shape"><thead><tr><th></th>${s.at.map((c) => html`<th><b>${layer(c.layer).name}</b><code>${c.type ?? ""}</code></th>`)}</tr></thead>
      <tbody>${s.fields.map((f) => html`<tr><td>${words(f.name)} ${kit.mark(f.status)}${f.note && html`<p class="soft small">${words(f.note)}</p>`}</td>${s.at.map((c, i) => {
        const v = f.at?.[c.layer];
        const last = !v && s.at.slice(0, i).some((p) => f.at?.[p.layer]);
        const later = s.at.slice(i + 1).some((p) => f.at?.[p.layer]);
        return html`<td class=${v ? "has" : "none"}>${v ? html`<code>${v}</code>` : last && !later ? html`<span>stops here</span>` : "·"}</td>`;
      })}</tr>`)}</tbody></table></div></section>`)}</div>`;
  }

  // The same few parts, twice. What is gone shows on the left, what is new on the right.
  function beforeAfter() {
    const { parts, links = [], changes = [] } = data.map;
    const [on, pick] = kit.state("part", null);
    const side = (gone, add) => ({ layers, on: parts.some((p) => p.id === on && p.status !== add) ? on : null, pick,
      parts: parts.filter((p) => p.status !== add).map((p) => ({ ...p, status: p.status === gone ? p.status : p.status === "changed" && gone === "new" ? "changed" : "same" })),
      links: links.filter((l) => l.status !== add).map((l) => ({ ...l, status: l.status === gone ? l.status : "same" })) });
    const part = parts.find((p) => p.id === on);
    const mine = on ? links.filter((l) => l.from === on || l.to === on) : [];
    const name = (id) => parts.find((p) => p.id === id)?.name ?? id;
    return html`<div class="two"><section class="card pad"><h3>Before</h3>${kit.map(side("removed", "new"))}</section><section class="card pad"><h3>After</h3>${kit.map(side("new", "removed"))}</section></div>
      ${part ? html`<section class="detail"><h2>${part.name} ${kit.mark(part.status)}</h2><p>${words(part.does ?? "")}</p>${mine.length > 0 && html`<ul class="says-list">${mine.map((l) => html`<li><strong>${l.from === on ? `To ${name(l.to)}` : `From ${name(l.from)}`}</strong> ${words(l.says ?? "")} ${kit.mark(l.status)}</li>`)}</ul>`}${part.file && kit.code(part)}</section>`
      : html`<section class="detail"><h2>What is different</h2><ol class="diffs">${changes.map((c) => html`<li>${words(c)}</li>`)}</ol><p class="soft small">Pick a part to see what it does and what it talks to.</p></section>`}`;
  }

  // Every changed file, in the layer it belongs to and as wide as its change. Nothing is left out.
  function byLayer() {
    const [open, setOpen] = kit.state("file", null);
    // The most exact match wins, so a folder can be one layer and a folder inside it another.
    const home = (f) => layers.flatMap((l) => (l.paths ?? []).filter((p) => f.path.includes(p)).map((p) => [p.length, l.id])).sort((a, b) => b[0] - a[0])[0]?.[1] ?? "";
    const rows = [...layers, { id: "", name: "Elsewhere", what: "Files that belong to none of these layers." }].map((l) => ({ ...l, files: code.filter((f) => home(f) === l.id).sort((a, b) => size(b) - size(a)) })).filter((l) => l.files.length);
    const most = Math.max(...rows.map((l) => l.files.reduce((n, f) => n + size(f), 0)));
    const chosen = code.find((f) => f.path === open);
    return html`<p class="soft about">Each block is a changed file, as wide as its change. Solid is code, striped is tests, outlined is generated.</p>
      <div class="layers">${rows.map((l) => {
        const total = l.files.reduce((n, f) => n + size(f), 0), logic = l.files.filter((f) => f.kind === "code");
        return html`<div class="layer"><div><strong>${l.name}</strong><span class="soft small">${logic.length} code, ${l.files.length - logic.length} other</span></div><div class="blocks" style=${`width:${Math.max(6, (total / most) * 100)}%`}>${l.files.map((f) => html`<button type="button" class=${`${f.kind} ${f.status}`} style=${`flex-grow:${size(f)}`} title=${`${f.path}  +${f.added} −${f.removed}`} aria-label=${f.path} data-focus=${`file-${f.path}`} aria-pressed=${String(f.path === open)} onclick=${() => setOpen(f.path === open ? null : f.path)}><span>${f.path.split("/").pop()}</span></button>`)}</div></div>`;
      })}</div>
      ${chosen && html`<section class="detail"><div class="bar">${kit.file(chosen.path)}<span>${kit.mark(chosen.status)} ${kit.count(chosen.added, chosen.removed)}</span></div>${kit.diff(chosen)}</section>`}`;
  }
  function size(f) { return Math.max(1, f.added + f.removed); }
});

const css = `
.lead { margin-bottom: 14px; }
.flows { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin-bottom: 18px; }
.flows button { text-align: left; padding: 10px 14px; border: 1px solid var(--line); border-radius: 10px; background: none; cursor: pointer; display: grid; gap: 1px; align-content: start; }
.flows button strong { font-weight: 550; }
.flows button span { color: var(--soft); font-size: 13px; }
.flows button:hover { background: var(--wash); }
.flows button[aria-pressed="true"] { background: var(--card); border-color: var(--ink); }
.score { overflow-x: auto; border: 1px solid var(--line); border-radius: 12px; background: var(--card); padding: 4px 0; }
.sheet { position: relative; }
.lane { position: absolute; left: 0; right: 0; }
.lane + .lane { border-top: 1px solid var(--line); }
.lane span { position: sticky; left: 0; display: inline-block; width: 108px; padding: 18px 6px 0 16px; font-size: 13px; line-height: 1.3; color: var(--soft); }
.sheet svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.sheet path { fill: none; stroke: color-mix(in srgb, var(--soft) 45%, transparent); stroke-width: 1.6; }
.sheet path.past { stroke: var(--ink); }
.sheet path.later { stroke-dasharray: 3 5; }
.stop { position: absolute; transform: translate(-50%, -12px); width: 92px; border: 0; background: none; padding: 0; cursor: pointer; display: grid; justify-items: center; gap: 1px; }
.stop b, .no { display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; background: var(--card); border: 1.5px solid color-mix(in srgb, var(--soft) 60%, transparent); font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; }
.stop.new b, .no.new { border-color: var(--new); background: var(--new-wash); color: var(--new); }
.stop.changed b, .no.changed { border-color: var(--changed); background: var(--changed-wash); color: var(--changed); }
.stop.removed b, .no.removed { border-color: var(--gone); border-style: dashed; background: var(--gone-wash); color: var(--gone); }
.stop span { font-size: 11.5px; line-height: 1.2; color: var(--soft); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; background: var(--card); padding: 0 3px; }
.stop:hover span { color: var(--ink); }
.stop[aria-current] b { background: var(--ink); border-color: var(--ink); color: var(--paper); }
.stop[aria-current] span { color: var(--ink); font-weight: 600; }
.wait { position: absolute; transform: translate(-50%, -50%); font-size: 11px; line-height: 1.25; color: var(--soft); background: var(--card); padding: 0 4px; white-space: nowrap; }
.bar { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin: 14px 0; }
.walk { display: flex; align-items: center; gap: 6px; }
.walk button { width: 32px; height: 28px; border: 1px solid var(--line); border-radius: 7px; background: var(--card); cursor: pointer; }
.walk button:hover:not(:disabled) { background: var(--wash); }
.walk button:disabled { opacity: 0.4; cursor: default; }
.walk span { margin-left: 6px; }
.step { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 24px; align-items: start; }
.says { display: grid; gap: 8px; }
.says h2 { text-wrap: pretty; }
.then { text-align: left; border: 0; background: none; padding: 0; cursor: pointer; color: var(--soft); font: inherit; font-size: 14px; line-height: 1.4; text-wrap: pretty; }
.then span { margin-right: 4px; font-weight: 550; }
.then:hover { color: var(--ink); }
.carries { margin-top: 8px; padding: 10px 0; overflow: hidden; }
.carries h3 { padding: 0 14px 6px; font-size: 13px; font-weight: 500; color: var(--soft); }
.none { padding: 14px 0; }
.step .k-code pre { max-height: 340px; }
.all { display: grid; gap: 20px; }
.all li { display: grid; grid-template-columns: 24px minmax(0, 1fr); gap: 14px; }
.all li p { margin: 2px 0 8px; }
.no { padding: 0; cursor: pointer; }
.about { margin-bottom: 12px; max-width: 74ch; }
.shape th b { display: block; font-weight: 500; color: var(--ink); }
.shape th code { color: var(--soft); font-weight: 400; }
.shape td:first-child { min-width: 170px; }
.shape td.none { color: var(--soft); font-size: 13px; }
.shape td.has code { white-space: nowrap; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
.detail { margin-top: 24px; display: grid; gap: 10px; }
.diffs { list-style: decimal; padding-left: 20px; display: grid; gap: 6px; max-width: 80ch; }
.says-list { display: grid; gap: 4px; }
.says-list strong { font-weight: 550; margin-right: 4px; }
.layers { display: grid; }
.layer { display: grid; grid-template-columns: 170px minmax(0, 1fr); gap: 16px; padding: 12px 0; border-top: 1px solid var(--line); align-items: center; }
.layer > div:first-child { display: grid; }
.layer strong { font-weight: 550; }
.blocks { display: flex; gap: 2px; height: 40px; }
.blocks button { min-width: 5px; flex-basis: 0; padding: 0; border: 0; border-radius: 4px; background: var(--changed-wash); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--changed) 45%, transparent); cursor: pointer; overflow: hidden; container-type: inline-size; }
.blocks button.new { background: var(--new-wash); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--new) 45%, transparent); }
.blocks button.removed { background: var(--gone-wash); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gone) 45%, transparent); }
.blocks button.test { background-image: repeating-linear-gradient(135deg, transparent 0 5px, color-mix(in srgb, var(--soft) 16%, transparent) 5px 7px); }
.blocks button.generated { background: none; box-shadow: inset 0 0 0 1px var(--line); }
.blocks button span { display: none; font-size: 11.5px; padding: 0 7px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@container (min-width: 74px) { .blocks button span { display: block; } }
.blocks button:hover { filter: brightness(0.96); }
.blocks button[aria-pressed="true"] { box-shadow: inset 0 0 0 2px var(--ink); }
@media (max-width: 900px) { .step, .two { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 720px) { .layer { grid-template-columns: minmax(0, 1fr); gap: 6px; } .bar { flex-wrap: wrap; } .lane span { width: 96px; padding-left: 12px; } }
`;
