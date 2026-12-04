// Fixed CSS only; no vault-provided HTML, images, CSS, URLs or fonts enter an artifact.
export const compositionCSS = `
body[data-composition]{background:var(--paper);color:var(--ink);min-height:100vh}
[data-composition] main{max-width:92rem;padding:0 clamp(1.25rem,5vw,5.5rem) 5rem}
[data-composition] header{min-height:4.5rem;border-color:currentColor}
[data-composition] header small{margin-left:auto}
[data-composition] .hero{min-width:0}
[data-composition] .hero p{max-width:39ch}
[data-composition] .band{border-color:currentColor}
[data-hierarchy="lead"] h1{max-width:10ch}
[data-scheme="dark"] .entry:before{color:#b7c4cd}
[data-scheme="dark"] :focus-visible{outline-color:#a9ddff}
[data-composition] .action{box-shadow:3px 3px 0 var(--ink);align-self:start}
[data-composition] .entry{padding-block:var(--row-space,1rem)}
[data-density="dense"]{--row-space:.6rem}
[data-density="quiet"]{--row-space:1.45rem}
[data-composition] .composition-index{padding:.65rem 0;border-bottom:1px solid;display:flex;gap:.5rem 1.25rem;align-items:flex-start;flex-wrap:wrap;font:.73rem/1.3 ui-monospace,monospace}
[data-composition] .composition-index[data-pattern="stack"]{display:grid}
[data-composition] .hero:has(.visual-motif){position:relative;display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);column-gap:clamp(1.25rem,5vw,5rem);grid-auto-flow:row}
[data-composition] .hero:has(.visual-motif)>:not(.visual-motif){grid-column:1}
[data-composition] .hero:has(.visual-motif)>.visual-motif{grid-column:2;grid-row:1/8;align-self:center}
[data-composition] .hero:has(.visual-motif) .contents{grid-area:auto;align-self:start}
.visual-motif{margin:0;background:var(--panel);color:var(--accent);min-width:0;position:relative;overflow:hidden;isolation:isolate}
.visual-motif span{display:block;position:absolute;inset:auto;pointer-events:none}
.visual-motif[data-frame="wide"]{aspect-ratio:1.45}
.visual-motif[data-frame="square"]{aspect-ratio:1.15}
.visual-motif[data-frame="tall"]{aspect-ratio:.8;max-height:27rem}
[data-contrast="strong"] .visual-motif{outline:1px solid var(--ink);outline-offset:-1px}
.visual-motif.orbit{border-radius:49% 49% 3% 3%;transform:rotate(-6deg);width:90%;justify-self:center}
.orbit span{width:85%;aspect-ratio:1;border:1px solid currentColor;border-radius:50%;top:17%;left:5%}
.orbit span:nth-child(2){width:53%;top:11%;left:24%;background:currentColor}
.orbit span:nth-child(3){width:50%;top:43%;left:48%;border:2px solid var(--ink)}
.visual-motif.shelves{border:1px solid currentColor}
.shelves span{width:41%;aspect-ratio:1;background:currentColor;left:11%;top:15%}
.shelves span:nth-child(2){left:48%;top:35%;background:var(--paper);border:1px solid var(--ink)}
.shelves span:nth-child(3){top:9%;left:63%;width:19%;border-radius:50%;background:var(--ink)}
.visual-motif.register{border-inline-start:8px solid currentColor;background:repeating-linear-gradient(0deg,var(--panel),var(--panel) 13%,var(--paper) 13.2%,var(--paper) 14%)}
.register span{left:12%;top:35%;width:40%;height:.48rem;background:currentColor}
.register span:nth-child(2){left:29%;top:57%;width:52%;background:var(--ink)}
.register span:nth-child(3){left:46%;top:79%;width:42%}
[data-composition="signal"] h1{font:800 clamp(3.2rem,9vw,9.2rem)/.86 system-ui,sans-serif;letter-spacing:-.09em}
[data-composition="signal"] .hero{padding-block:clamp(3rem,8vw,8rem)}
[data-composition="signal"] #entries{counter-reset:record;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1.1rem}
[data-composition="signal"] .entry{border-bottom:none;border-top:2px solid;padding:1rem 0}
[data-composition="gallery"] h1{font:400 clamp(3rem,7vw,8rem)/.86 Georgia,serif;letter-spacing:-.075em}
[data-composition="gallery"] .hero{padding-block:clamp(2.5rem,7vw,7rem)}
[data-composition="gallery"] .entry{background:var(--panel);padding:var(--row-space,1rem);border:none}
[data-composition="gallery"] #entries{display:grid;grid-template-columns:1.65fr 1fr;gap:.75rem}
[data-composition="gallery"] .entry:first-child{grid-row:span 2;min-height:8rem}
[data-composition="ledger"] h1{font:700 clamp(2.6rem,5vw,5.3rem)/.95 ui-monospace,monospace;letter-spacing:-.09em}
[data-composition="ledger"] .hero:has(.visual-motif){display:flex;flex-direction:column;align-items:flex-start;gap:0}
[data-composition="ledger"] .hero .visual-motif{width:100%;aspect-ratio:2.65;max-height:12rem;margin-top:1.3rem}
[data-composition="ledger"] #collection{background:var(--panel);padding:clamp(.7rem,2vw,1.4rem)}
[data-composition="ledger"] .entry button[aria-pressed=true],[data-scheme="dark"] .entry button[aria-pressed=true]{background:var(--ink);color:var(--paper)}
[data-composition="ledger"] .entry:nth-child(odd){background:var(--paper)}
[data-composition="ledger"] .entry{padding-inline:.55rem}
[data-composition="field"] .visual-motif{max-width:24rem}
[data-scheme="dark"]{color-scheme:dark}
@media(max-width:700px){
 [data-composition] #entries{grid-template-columns:1fr}
 [data-composition] .hero:has(.visual-motif){display:flex;flex-direction:column}
 [data-composition] .hero:has(.visual-motif)>.visual-motif{width:83%;aspect-ratio:2;max-height:12rem;margin-block:1.25rem 0}
 [data-composition] .hero .composition-index{display:flex}
 [data-composition="signal"] #entries,[data-composition="gallery"] #entries{grid-template-columns:1fr}
 [data-composition="gallery"] .entry:first-child{grid-row:auto;min-height:0}
 [data-composition="ledger"] #collection{margin-top:.4rem}
}

/* Spatial art direction: different templates change structure on both screen sizes. */
[data-composition] .art-lead{font-size:clamp(1.11rem,1.65vw,1.48rem);font-weight:600;margin:.95rem 0 0;line-height:1.25}
[data-composition] .art-lead+p{margin:.68rem 0 1.25rem}
[data-type="high-contrast"] h1{font-family:Iowan Old Style,Palatino,Georgia,serif;font-weight:400}
[data-type="bookish"] h1{font-family:Georgia,serif;font-weight:400;letter-spacing:-.054em}
[data-type="grotesk"] h1{font-family:system-ui,sans-serif;font-weight:850}
[data-type="mono"] h1{font-family:ui-monospace,monospace;font-weight:680}
[data-composition] :focus-visible{outline:3px solid var(--ink);outline-offset:4px}
[data-composition] .tools input:not([type=checkbox]),[data-composition] .compose input,[data-composition] textarea{background:var(--paper);color:var(--ink);border:1px solid var(--ink)}
[data-composition] .hero p,.entry details p{overflow-wrap:anywhere}
[data-hero="marquee"] .hero:has(.visual-motif){grid-template-columns:minmax(0,1fr) clamp(10rem,26vw,25rem);align-items:end;min-height:clamp(20rem,35vw,31rem);padding:clamp(2.4rem,6vw,6rem) 0;border-block-end:2px solid var(--ink)}
[data-hero="marquee"] .hero h1{font-size:clamp(3.5rem,10vw,10rem);line-height:.88;max-width:12ch;width:auto;overflow-wrap:break-word}
[data-hero="marquee"] .hero .visual-motif{border-radius:22% 22% 0 0;transform:rotate(7deg);width:85%;align-self:center}
[data-hero="marquee"] .band{border-top:0}
[data-hero="offset"] .hero:has(.visual-motif){grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:0 clamp(1.2rem,5vw,4.8rem)}
[data-hero="offset"] .hero .visual-motif{outline-offset:6px;aspect-ratio:1.13;width:100%;justify-self:end}
[data-hero="offset"] .hero h1{max-width:12ch;line-height:.84}
[data-hero="workbench"] .hero{padding-block:clamp(1.35rem,3.4vw,3.3rem);border-block-start:4px solid var(--accent)}
[data-hero="workbench"] .hero h1{font-size:clamp(2.3rem,4.7vw,4.9rem)}
[data-story="timeline"] #entries{display:block;border-block-start:1px solid var(--ink)}
[data-story="timeline"] .entry{padding:.8rem 0 1rem;border:0;border-block-end:1px solid var(--ink);font-variant-numeric:tabular-nums}
[data-story="timeline"] .entry details{width:100%}
[data-story="feature"] #entries{display:grid;grid-template-columns:1.55fr 1fr;gap:.85rem}
[data-story="feature"] .entry:first-child{grid-row:span 2;min-height:9rem}
[data-story="index"] #entries{display:block;border-top:1px solid var(--ink)}
[data-story="grid"] #entries{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.85rem}
@media(max-width:700px){
 [data-hero="marquee"] .hero:has(.visual-motif){min-height:0;padding:2.4rem 0 1.5rem}
 [data-hero="marquee"] .hero h1{font-size:clamp(3.2rem,13vw,5.15rem);width:auto;max-width:11ch}
 [data-hero="marquee"] .hero .visual-motif{width:72%;max-height:8.5rem;outline-offset:-1px;align-self:flex-end;margin:.4rem .4rem .65rem 0}
 [data-hero="offset"] .hero .visual-motif{order:-1;align-self:flex-start;aspect-ratio:2.1;width:100%;max-height:10rem;margin:.35rem 0 1.4rem}
 [data-hero="offset"] .hero h1{font-size:clamp(2.9rem,12vw,5rem)}
 [data-hero="workbench"] .hero{padding-block:1.25rem .55rem}
 [data-hero="workbench"] .hero p{margin:.6rem 0}
 [data-story="feature"] #entries,[data-story="grid"] #entries{grid-template-columns:1fr}
 [data-story="feature"] .entry:first-child{grid-row:auto;min-height:0}
}
`;
