view((data, kit) => {
  const { html, words } = kit;
  return html`<style>${css}</style>${data.limits && html`<p class="soft limits">${words(data.limits)}</p>`}
    <div class="stack">${(data.screens ?? []).map((s, n) => {
      const [part, pick] = kit.state(`part-${n}`, null);
      const open = s.parts?.find((p) => p.name === part);
      const shots = [...(s.shots ?? [])].sort((a, b) => (b.side === "base") - (a.side === "base"));
      return html`<section class="screen"><div class="says"><h2>${s.title} ${kit.mark(s.status)}</h2><ul>${(s.says ?? []).map((x) => html`<li>${words(x)}</li>`)}</ul>${s.parts?.length > 0 && html`<p class="small soft drawn">Drawn by ${s.parts.map((p, i) => html`${i > 0 && ", "}<button type="button" class="k-link" data-focus=${`${n}-${p.name}`} aria-expanded=${String(p.name === part)} onclick=${() => pick(p.name === part ? null : p.name)}><code>${p.name}</code></button>`)}</p>`}</div>
        ${shots.length > 0 && html`<div class=${`shots n${Math.min(shots.length, 3)}`}>${shots.map((x) => html`<figure>${kit.media(x.name, x.about ?? s.title)}${(x.about || x.side === "base") && html`<figcaption class="small soft">${x.side === "base" && html`<strong>Before. </strong>`}${words(x.about ?? "")}</figcaption>`}</figure>`)}</div>`}
        ${open && kit.code(open)}</section>`;
    })}</div>`;
});
const css = `
.limits { margin-bottom: 20px; max-width: 74ch; }
.screen { display: grid; gap: 14px; } .screen + .screen { border-top: 1px solid var(--line); padding-top: 26px; }
.says { max-width: 78ch; } .says h2 .k-mark { margin-left: 8px; }
.says ul { list-style: disc; padding-left: 18px; margin-top: 6px; display: grid; gap: 3px; } .says li::marker { color: var(--soft); }
.drawn { margin-top: 8px; }
.shots { display: grid; gap: 18px; align-items: start; } .shots.n2 { grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); } .shots.n3 { grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
.shots.n1 { max-width: 860px; }
figcaption { margin-top: 6px; }
`;
