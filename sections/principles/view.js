view((data, kit) => {
  const { html, words } = kit;
  const items = data.items ?? [], of = (s) => items.filter((i) => i.state === s);
  const open = of("attention"), met = of("met"), na = of("na");
  // Everything that needs attention is chosen until the reader says otherwise.
  const [out, setOut] = kit.state("left out", []);
  const chosen = open.filter((i) => !out.includes(i.name));
  const ask = () => kit.ask(`Please address ${chosen.length === 1 ? "this design point" : `these ${chosen.length} design points`} in the change. Check each against the code first, and say so if you disagree with one rather than changing it.\n\n${chosen.map((i, n) => `${n + 1}. ${i.name}${i.rule ? ` (rule ${i.rule})` : ""}: ${i.problem}\n   Fix: ${i.fix}${i.places?.length ? `\n   Where: ${i.places.map((p) => `${p.file}:${p.from}`).join(", ")}` : ""}`).join("\n\n")}`);
  return html`<style>${css}</style>
    <div class="sum"><p class="big"><strong>${met.length} of ${met.length + open.length}</strong> met${open.length ? html`, <strong>${open.length}</strong> to address` : ""}.</p>
      <div class="bar" aria-hidden="true">${[...met, ...open].map((i) => html`<i class=${i.state}></i>`)}</div></div>
    <div class="stack">
    ${open.length > 0 && html`<section><div class="top"><h2>To address</h2><button type="button" class="act" data-focus="ask" disabled=${!chosen.length} onclick=${ask}>${kit.verb} to address ${chosen.length === open.length ? (open.length === 1 ? "it" : "them") : chosen.length}</button></div>
      <div class="card">${open.map((i) => html`<article><label><input type="checkbox" data-focus=${`pick-${i.name}`} checked=${!out.includes(i.name)} aria-label=${`Include ${i.name}`} onchange=${() => setOut(out.includes(i.name) ? out.filter((x) => x !== i.name) : [...out, i.name])}></label><div>
        <h3>${i.name}${tag(i)}</h3><p>${words(i.problem)}</p><p class="fix"><span class="soft">Fix</span> ${words(i.fix)}${i.size && html` <span class="soft small">${i.size} change</span>`}</p>
        ${i.places?.length > 0 && html`<details><summary>${i.places.length === 1 ? "The code" : `The code, in ${i.places.length} places`}</summary>${i.places.map((p) => kit.code(p))}</details>`}</div></article>`)}</div></section>`}
    ${met.length > 0 && html`<section><h2>Met</h2>${rows(met)}</section>`}
    ${na.length > 0 && html`<section><h2>Nothing to check here</h2>${rows(na)}</section>`}
    </div>`;
  // Where a principle comes from, when it isn't simply one of the rules the change was built by.
  function tag(i) { return i.new ? html`<span class="tag" title="Newer than the release this project builds by">New rule</span>` : !i.rule && items.some((x) => x.rule) ? html`<span class="tag" title="Checked here, but agents aren't told it when they build">Not a rule yet</span>` : null; }
  function rows(list) { return html`<div class="card">${list.map((i) => html`<div class="k-row line"><span class=${`dot ${i.state}`} aria-hidden="true">${i.state === "met" ? "✓" : "–"}</span><strong>${i.name}${tag(i)}</strong><span class="soft">${words(i.says)}</span></div>`)}</div>`; }
});
const css = `
.sum { margin-bottom: 24px; } .big { font-size: 16px; }
.bar { display: flex; gap: 3px; margin-top: 10px; max-width: 520px; } .bar i { flex: 1; height: 7px; border-radius: 2px; background: var(--new); } .bar i.attention { background: var(--changed); }
.top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px 16px; margin-bottom: 10px; }
.act { border: 0; border-radius: 8px; padding: 7px 14px; font-weight: 550; background: var(--ink); color: var(--paper); cursor: pointer; } .act:disabled { opacity: 0.4; cursor: default; }
article { display: grid; grid-template-columns: 16px minmax(0, 1fr); gap: 14px; padding: 14px 16px; } article + article { border-top: 1px solid var(--line); }
article > div { display: grid; gap: 5px; } article input { margin: 3px 0 0; accent-color: var(--ink); width: 15px; height: 15px; }
article p { max-width: 86ch; } .tag { font-weight: 400; font-size: 12px; color: var(--soft); margin-left: 8px; white-space: nowrap; }
.fix > .soft:first-child { margin-right: 6px; }
details > summary { color: var(--soft); } details .k-code { margin-top: 8px; }
.line { grid-template-columns: 14px minmax(220px, 4fr) 6fr; align-items: baseline; } .line strong { font-weight: 550; } .dot { color: var(--soft); } .dot.met { color: var(--new); }
@media (max-width: 720px) { .line { grid-template-columns: 14px minmax(0, 1fr); } .line > span:last-child { grid-column: 2; } }
`;
