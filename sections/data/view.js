view((data, kit) => {
  const { html, words } = kit;
  const cell = (v) => (v === null || v === undefined ? html`<span class="soft">empty</span>` : typeof v === "object" ? JSON.stringify(v) : String(v));
  // Tables that already hold something come first: that is where a mistake costs most.
  const rank = { changed: 0, renamed: 0, removed: 1, new: 2 };
  const tables = [...(data.tables ?? [])].sort((a, b) => (rank[a.status] ?? 3) - (rank[b.status] ?? 3));
  const id = (t) => `table-${t.name}`;
  return html`<style>${css}</style><div class="stack">
    <div>${tables.length > 1 && html`<div class="card glance">${tables.map((t) => html`<button type="button" class=${`t-${t.status}`} data-focus=${`go-${t.name}`} onclick=${() => document.getElementById(id(t))?.scrollIntoView({ behavior: "smooth", block: "start" })}><code>${t.name}</code>${kit.mark(t.status)}${kit.tally(t.columns ?? [])}</button>`)}</div>`}
      ${data.undo && html`<p class="undo">${words(data.undo)}</p>`}${data.limits && html`<p class="soft small undo">${words(data.limits)}</p>`}</div>
    ${tables.map((t) => {
      const names = t.rows?.length ? [...new Set(t.rows.flatMap((r) => Object.keys(r)))] : [];
      const how = Object.fromEntries((t.columns ?? []).map((c) => [c.name, c.status]));
      return html`<section id=${id(t)}><div class=${`card table t-${t.status}`}><header><h2><code>${t.name}</code></h2>${kit.mark(t.status)}<span class="soft">${words(t.row ?? "")}</span>${tables.length < 2 || t.status === "changed" ? kit.tally(t.columns ?? []) : null}</header>
        ${kit.fields(t.columns ?? [], { key: t.name })}</div>
        ${t.rules?.length > 0 && html`<ul class="rules">${t.rules.map((r) => html`<li>${words(r)}</li>`)}</ul>`}
        ${names.length > 0 && html`<h3>What rows look like</h3><div class="card k-wide"><table class="k-table rows"><thead><tr>${names.map((n) => html`<th class=${t.status !== "new" && how[n] && how[n] !== "same" ? (how[n] === "new" ? "new" : "changed") : ""}><code>${t.status !== "new" ? { new: "+ ", changed: "~ ", renamed: "→ " }[how[n]] ?? "" : ""}${n}</code></th>`)}</tr></thead><tbody>${t.rows.map((r) => html`<tr>${names.map((n) => html`<td><code>${cell(r[n])}</code></td>`)}</tr>`)}</tbody></table></div>`}
        ${t.file && html`<details><summary>The migration</summary>${kit.code(t)}</details>`}</section>`;
    })}
    ${data.existing?.length > 0 && html`<section><h2>Rows already stored</h2>${data.existing.map((x) => html`<div class="was"><p><code>${x.table}</code> ${words(x.note ?? "")}</p><div class="pair"><div class="card">${kit.value(x.before)}</div><span class="soft">→</span><div class="card">${kit.value(x.after, x.before)}</div></div></div>`)}</section>`}
  </div>`;
});
const css = `
.undo { max-width: 74ch; margin-top: 14px; } .undo:first-child { margin-top: 0; }
.glance { overflow: hidden; }
.glance button { width: 100%; display: grid; grid-template-columns: minmax(120px, max-content) 80px 1fr; gap: 14px; align-items: baseline; text-align: left; border: 0; background: none; padding: 9px 16px; cursor: pointer; }
.glance button + button { border-top: 1px solid var(--line); }
.glance button:hover { background: var(--wash); }
.glance button > code { font-weight: 600; font-size: 13px; }
.glance button.t-removed > code, .table.t-removed h2 { text-decoration: line-through; }
.table { overflow: hidden; }
.table header { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 12px; padding: 11px 16px; border-bottom: 1px solid var(--line); }
.table header h2 code { font-size: 14px; }
.table header .k-tally { margin-left: auto; }
.table.t-new { border-color: color-mix(in srgb, var(--new) 55%, var(--line)); }
.table.t-changed, .table.t-renamed { border-color: color-mix(in srgb, var(--changed) 45%, var(--line)); }
.table.t-removed { border-color: color-mix(in srgb, var(--gone) 50%, var(--line)); }
h3 { margin: 18px 0 8px; font-weight: 500; color: var(--soft); font-size: 13px; }
.rules { list-style: disc; padding-left: 18px; margin-top: 12px; display: grid; gap: 3px; }
.rows code { white-space: nowrap; } .rows th.new { color: var(--new); } .rows th.changed { color: var(--changed); }
details { margin-top: 12px; } details > summary { color: var(--soft); } details .k-code { margin-top: 8px; }
.pair { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); gap: 12px; align-items: center; margin-top: 8px; } .pair .card { padding: 10px 0; overflow: hidden; }
.was + .was { margin-top: 18px; }
section { scroll-margin-top: 16px; }
@media (max-width: 640px) { .pair { grid-template-columns: minmax(0, 1fr); } .pair > span { transform: rotate(90deg); justify-self: center; } .glance button { grid-template-columns: minmax(0, 1fr) auto; } .glance .k-tally { grid-column: 1 / -1; } .table header .k-tally { margin-left: 0; width: 100%; } }
`;
