view((data, kit) => {
  const { html, words } = kit;
  const list = data.choices ?? [];
  const simpler = list.filter((c) => c.simpler).length;
  return html`<style>${css}</style>
    <p class="sum">${simpler ? html`<strong>${simpler === 1 ? "One of these" : `${simpler} of these`} could be simpler.</strong>` : "These hold up. Nothing simpler would clearly do."}</p>
    <div class="card">${list.map((c, n) => {
      const [open, set] = kit.state(n, n === 0);
      return html`<article><button type="button" class="head" data-focus=${`c${n}`} aria-expanded=${String(open)} onclick=${() => set(!open)}><h2>${words(c.title)}</h2><span class="soft small">${{ hard: "Hard to undo", "some work": "Some work to undo", easy: "Easy to undo" }[c.undo] ?? ""}</span>${c.simpler && !open && html`<span class="simpler small">Something simpler may do</span>`}</button>
        ${open && html`<div class="more"><dl><dt>The problem</dt><dd>${words(c.problem)}</dd><dt>Instead of</dt><dd>${words(c.instead)}</dd><dt>It buys</dt><dd>${words(c.gain)}</dd><dt>It costs</dt><dd>${words(c.cost)}</dd>${c.simpler && html`<dt class="simpler">Simpler</dt><dd>${words(c.simpler)}</dd>`}</dl>${c.file && kit.code(c)}${c.source && html`<p class="soft small">From: ${words(c.source)}</p>`}</div>`}</article>`;
    })}</div>`;
});
const css = `
.sum { margin-bottom: 14px; }
article + article { border-top: 1px solid var(--line); }
.head { width: 100%; text-align: left; border: 0; background: none; cursor: pointer; padding: 13px 18px; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 16px; align-items: baseline; border-radius: 12px; }
.head:hover { background: var(--wash); } .head h2 { font-size: 15px; }
.simpler { color: var(--changed); } .head .simpler { grid-column: 1 / -1; }
.more { padding: 2px 18px 20px; display: grid; gap: 14px; }
dl { margin: 0; display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: 6px 14px; max-width: 86ch; } dt { color: var(--soft); } dd { margin: 0; } dt.simpler { color: var(--changed); }
@media (max-width: 560px) { dl { grid-template-columns: minmax(0, 1fr); gap: 0; } dd { margin-bottom: 8px; } .head { grid-template-columns: minmax(0, 1fr); } }
`;
