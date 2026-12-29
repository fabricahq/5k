view((data, kit) => {
  const { html, words } = kit;
  const level = { skip: ["Nothing to review", 0], skim: ["Skim it", 1], read: ["Read it", 2], study: ["Study it", 3] }[data.attention?.level] ?? ["Read it", 2];
  const sum = (kind) => kit.files.filter((f) => f.kind === kind).reduce((n, f) => n + f.added + f.removed, 0);
  const sizes = [["code", "code"], ["test", "tests"], ["generated", "generated"], ["docs", "docs"]].map(([k, name]) => ({ k, name, n: sum(k), files: kit.files.filter((f) => f.kind === k).length })).filter((s) => s.n);
  const [open, setOpen] = kit.state("look", 0);
  return html`<style>${css}</style>
    <div class="top"><div><p class="now">${words(data.now)}</p><ul class="points">${(data.points ?? []).map((p) => html`<li>${words(p)}</li>`)}</ul></div>
      <aside class="card pad"><div class="level"><span class="bars" aria-hidden="true">${[1, 2, 3].map((i) => html`<i class=${i <= level[1] ? "on" : ""}></i>`)}</span><strong>${level[0]}</strong>${data.attention?.minutes ? html`<span class="soft">about ${data.attention.minutes} min</span>` : null}</div><p>${words(data.attention?.why ?? "")}</p>
        ${sizes.length > 0 && html`<div class="size"><div class="bar">${sizes.map((s) => html`<i class=${s.k} style=${`flex-grow:${s.n}`}></i>`)}</div><ul>${sizes.map((s) => html`<li><i class=${s.k}></i>${s.n.toLocaleString("en-US")} lines of ${s.name}<span class="soft">${s.files} ${s.files === 1 ? "file" : "files"}</span></li>`)}</ul></div>`}</aside></div>
    ${data.look?.length > 0 && html`<section class="look"><h2>Read these first</h2><div class="card">${data.look.map((l, i) => html`<div class="item"><button type="button" class="head" data-focus=${`look-${i}`} aria-expanded=${l.file ? String(open === i) : false} onclick=${() => (l.file ? setOpen(open === i ? -1 : i) : kit.go(l.section))}><b class="num">${i + 1}</b><span><strong>${words(l.title)}</strong><span class="soft">${words(l.why)}</span></span><span class="soft end">${l.file ? l.file.split("/").pop() : "Open →"}</span></button>${l.file && open === i && kit.code(l)}</div>`)}</div></section>`}
    ${data.skim?.length > 0 && html`<section class="look"><h2>Safe to skim</h2><ul class="skim">${data.skim.map((s) => html`<li>${words(s)}</li>`)}</ul></section>`}`;
});
const css = `
.top { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 40px; align-items: start; }
.now { font-size: 20px; line-height: 1.4; font-weight: 550; letter-spacing: -0.01em; text-wrap: pretty; max-width: 40em; }
.points { list-style: disc; padding-left: 18px; margin-top: 14px; display: grid; gap: 6px; max-width: 68ch; }
.points li::marker { color: var(--soft); }
aside { display: grid; gap: 10px; }
.level { display: flex; align-items: center; gap: 9px; }
.level strong { font-size: 15px; }
.level .soft { margin-left: auto; font-variant-numeric: tabular-nums; }
.bars { display: inline-flex; gap: 2px; align-items: flex-end; }
.bars i { width: 4px; height: 7px; border-radius: 1px; background: var(--line); }
.bars i:nth-child(2) { height: 11px; } .bars i:nth-child(3) { height: 15px; }
.bars i.on { background: var(--ink); }
.size { border-top: 1px solid var(--line); padding-top: 12px; margin-top: 2px; }
.bar { display: flex; gap: 2px; height: 7px; margin-bottom: 9px; }
.bar i { border-radius: 2px; min-width: 3px; }
.size li { display: flex; align-items: center; gap: 8px; font-size: 13px; font-variant-numeric: tabular-nums; }
.size li i { width: 8px; height: 8px; border-radius: 2px; }
.size li span { margin-left: auto; }
i.code { background: var(--ink); } i.test { background: color-mix(in srgb, var(--ink) 48%, var(--card)); } i.generated { background: color-mix(in srgb, var(--ink) 22%, var(--card)); } i.docs { background: color-mix(in srgb, var(--ink) 12%, var(--card)); }
.look { margin-top: 32px; } .look h2 { margin-bottom: 10px; }
.item + .item { border-top: 1px solid var(--line); }
.head { width: 100%; display: grid; grid-template-columns: 18px minmax(0, 1fr) auto; gap: 12px; text-align: left; border: 0; background: none; padding: 12px 16px; cursor: pointer; border-radius: 12px; }
.head:hover { background: var(--wash); }
.head b { color: var(--soft); font-weight: 500; }
.head strong { display: block; font-weight: 550; }
.end { align-self: center; font-size: 13px; }
.item .k-code { margin: 0 16px 16px 46px; }
.skim { list-style: disc; padding-left: 18px; display: grid; gap: 4px; max-width: 80ch; }
.skim li::marker { color: var(--soft); }
@media (max-width: 900px) { .top { grid-template-columns: minmax(0, 1fr); gap: 22px; } .end { display: none; } .item .k-code { margin-left: 16px; } }
`;
