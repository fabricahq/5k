view((data, kit) => {
  const { html, words } = kit;
  const cell = (v) => (v === null || v === undefined ? html`<span class="soft">empty</span>` : typeof v === "object" ? JSON.stringify(v) : String(v));
  return html`<style>${css}</style><div class="stack">
    ${(data.undo || data.limits) && html`<div>${data.undo && html`<p class="undo">${words(data.undo)}</p>`}${data.limits && html`<p class="soft small">${words(data.limits)}</p>`}</div>`}
    ${(data.tables ?? []).map((t) => {
      const names = t.rows?.length ? [...new Set(t.rows.flatMap((r) => Object.keys(r)))] : [];
      const fresh = new Set(t.columns.filter((c) => c.status !== "same").map((c) => c.name));
      return html`<section><h2><code>${t.name}</code> ${kit.mark(t.status)}</h2><p class="soft row">${words(t.row ?? "")}</p>
        <div class="card k-wide"><table class="k-table"><tbody>${t.columns.map((c) => html`<tr class=${c.status}><td><code>${c.name}</code>${c.was && html`<div class="soft small">was <code>${c.was}</code></div>`}</td><td><code class="soft">${c.type}</code></td><td>${words(c.means ?? "")}</td><td class="end">${t.status === "new" && c.status === "new" ? null : kit.mark(c.status)}</td></tr>`)}</tbody></table></div>
        ${t.rules?.length > 0 && html`<ul class="rules">${t.rules.map((r) => html`<li>${words(r)}</li>`)}</ul>`}
        ${names.length > 0 && html`<h3>What rows look like</h3><div class="card k-wide"><table class="k-table rows"><thead><tr>${names.map((n) => html`<th class=${fresh.has(n) && t.status !== "new" ? "new" : ""}><code>${n}</code></th>`)}</tr></thead><tbody>${t.rows.map((r) => html`<tr>${names.map((n) => html`<td><code>${cell(r[n])}</code></td>`)}</tr>`)}</tbody></table></div>`}
        ${t.file && html`<details><summary>The migration</summary>${kit.code(t)}</details>`}</section>`;
    })}
    ${data.existing?.length > 0 && html`<section><h2>Rows already stored</h2>${data.existing.map((x) => html`<div class="was"><p><code>${x.table}</code> ${words(x.note ?? "")}</p><div class="pair"><div class="card">${kit.value(x.before)}</div><span class="soft">→</span><div class="card">${kit.value(x.after, x.before)}</div></div></div>`)}</section>`}
  </div>`;
});
const css = `
.undo { max-width: 74ch; }
h2 code { font-size: 15px; } h2 .k-mark { margin-left: 8px; }
.row { margin: -6px 0 10px; }
h3 { margin: 18px 0 8px; font-weight: 500; color: var(--soft); font-size: 13px; }
td.end { text-align: right; } tr.removed code:first-child { text-decoration: line-through; }
.rules { list-style: disc; padding-left: 18px; margin-top: 12px; display: grid; gap: 3px; }
.rows code { white-space: nowrap; }
details { margin-top: 12px; } details > summary { color: var(--soft); } details .k-code { margin-top: 8px; }
.pair { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); gap: 12px; align-items: center; margin-top: 8px; } .pair .card { padding: 10px 0; overflow: hidden; }
.was + .was { margin-top: 18px; }
@media (max-width: 640px) { .pair { grid-template-columns: minmax(0, 1fr); } .pair > span { transform: rotate(90deg); justify-self: center; } }
`;
