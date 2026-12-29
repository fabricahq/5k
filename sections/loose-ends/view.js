view((data, kit) => {
  const { html, words } = kit;
  const items = [...(data.items ?? [])].sort((a, b) => Boolean(b.now) - Boolean(a.now));
  const kind = { unused: "Unused", twice: "Defined twice", promised: "Left for later" };
  return html`<style>${css}</style>
    ${items.length > 0 && html`<p class="act"><button type="button" class="k-link" data-focus="ask" onclick=${() => { const now = items.some((x) => x.now) ? items.filter((x) => x.now) : items; kit.ask(`Please tidy up what this change left behind. Check each against the code first.\n\n${now.map((x, n) => `${n + 1}. ${x.title}: ${x.says} ${x.fix}`).join("\n")}`); }}>Ask the thread to tidy up${items.some((x) => x.now) ? " what matters before merging" : ""}</button></p>`}
    ${items.length ? html`<div class="card">${items.map((x, n) => {
      const [open, set] = kit.state(n, false), can = x.places?.length > 0;
      return html`<article><button type="button" class="row" data-focus=${`i${n}`} disabled=${!can} aria-expanded=${can ? String(open) : false} onclick=${() => set(!open)}><span class="soft small kind">${kind[x.kind] ?? x.kind}</span><span class="body"><strong>${words(x.title)}</strong><span>${words(x.says)}</span><span class="soft">${words(x.fix)}</span></span>${x.now && html`<span class="small changed">Before merging</span>`}</button>${open && html`<div class="more">${x.places.map((p) => kit.code(p))}</div>`}</article>`;
    })}</div>` : html`<p>Nothing was left behind.</p>`}
    ${data.looked?.length > 0 && html`<section class="looked"><h3>How this was looked for</h3><ul>${data.looked.map((l) => html`<li>${words(l)}</li>`)}</ul></section>`}`;
});
const css = `
.act { margin-bottom: 12px; }
article + article { border-top: 1px solid var(--line); }
.row { width: 100%; text-align: left; border: 0; background: none; padding: 13px 18px; display: grid; grid-template-columns: 104px minmax(0, 1fr) auto; gap: 14px; align-items: baseline; cursor: pointer; border-radius: 12px; }
.row:disabled { cursor: default; } .row:hover:not(:disabled) { background: var(--wash); }
.body { display: grid; gap: 2px; } .body strong { font-weight: 550; }
.more { padding: 0 18px 18px 136px; display: grid; gap: 10px; }
.looked { margin-top: 28px; } .looked h3 { font-weight: 500; font-size: 13px; color: var(--soft); margin-bottom: 6px; } .looked ul { display: grid; gap: 4px; color: var(--soft); max-width: 80ch; }
@media (max-width: 720px) { .row { grid-template-columns: minmax(0, 1fr); gap: 3px; } .more { padding-left: 18px; } }
`;
