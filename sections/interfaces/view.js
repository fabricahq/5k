view((data, kit) => {
  const { html, words } = kit;
  const all = (data.groups ?? []).flatMap((g) => g.items);
  const breaks = all.filter((i) => i.breaks);
  return html`<style>${css}</style>
    <p class="sum">${breaks.length ? html`<strong>${breaks.length === 1 ? "One of these asks" : `${breaks.length} of these ask`} others to change.</strong>` : "Nothing here asks anyone else to change."}</p>
    <div class="stack">${(data.groups ?? []).map((g, gi) => html`<section><h2>${g.title}</h2><div class="card">${g.items.map((i, n) => item(i, `${gi}-${n}`))}</div></section>`)}</div>`;
  function item(i, key) {
    const [open, set] = kit.state(key, false);
    return html`<article><button type="button" class="head" data-focus=${key} aria-expanded=${String(open)} onclick=${() => set(!open)}><span class="name"><code>${i.name}</code>${kit.mark(i.status)}</span><span class="soft kind">${i.kind}</span><span class="what">${words(i.what)}</span>${i.breaks && html`<span class="breaks">${words(i.breaks)}</span>`}</button>
      ${open && html`<div class="more">
        ${i.fields?.length > 0 && html`<div class="k-wide"><table class="k-table"><tbody>${i.fields.map((f) => html`<tr><td><code>${f.name}</code></td><td><code class="soft">${f.type}</code></td><td>${words(f.means ?? "")}</td><td class="end">${i.status === "new" && f.status === "new" ? null : kit.mark(f.status)}</td></tr>`)}</tbody></table>${i.same > 0 && html`<p class="soft small same">and ${i.same} more that didn't change</p>`}</div>`}
        ${i.example !== undefined && html`<div class="card val"><h3>Such as</h3>${kit.value(i.example)}</div>`}
        ${i.file && kit.code(i)}
        ${i.used?.length > 0 && html`<h3>Who relies on it</h3>${i.used.map((u) => kit.code(u, { title: html`<span><b>${u.by}</b> <span class="soft">${u.file}</span></span>` }))}`}
        ${i.more > 0 && html`<p class="soft small">${i.used?.length ? "and " : "Used in "}${i.more} ${i.used?.length ? "more places" : "places"}</p>`}
      </div>`}</article>`;
  }
});
const css = `
.sum { margin-bottom: 22px; }
article + article { border-top: 1px solid var(--line); }
.head { width: 100%; text-align: left; border: 0; background: none; cursor: pointer; padding: 12px 16px; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 14px; border-radius: 12px; }
.head:hover { background: var(--wash); }
.name { display: flex; flex-wrap: wrap; gap: 2px 10px; align-items: baseline; } .name code { font-size: 13px; font-weight: 600; }
.kind { font-size: 13px; } .what, .breaks { grid-column: 1 / -1; } .breaks { color: var(--changed); }
.more { padding: 4px 16px 18px; display: grid; gap: 12px; }
.more h3 { font-weight: 500; font-size: 13px; color: var(--soft); }
.val { padding: 10px 0; overflow: hidden; } .val h3 { padding: 0 14px 4px; }
td.end { text-align: right; } .same { padding: 6px 14px; }
.k-code b { font-weight: 550; }
`;
