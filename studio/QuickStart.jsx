import React from 'react';

const tutorialKey = 'iris.studio.quick-start.v1';
export const exampleBrief = 'Build an app called "Reading Room" for a book club. Add search and a shortlist filter.';

export function initialTutorial(initial) {
  if (initial.versions.length || initial.pending || initial.guideQuestion || initial.clarification) return null;
  try { if (localStorage.getItem(tutorialKey) === 'closed') return null; } catch { /* The tutorial still works in this session. */ }
  return 'intro';
}
export function rememberTutorial() {
  try { localStorage.setItem(tutorialKey,'closed'); } catch { /* The tutorial still works in this session. */ }
}

export function QuickStart({ busy, blocked, existing, onTry, onBrief, onClose }) {
  return <section className="quick-start" aria-labelledby="quick-title">
    <div className="quick-start-top"><span>QUICK START</span><button type="button" className="quick-link" onClick={onClose} disabled={busy}>Skip tutorial</button></div>
    <div className="quick-start-copy">
      <h2 id="quick-title" tabIndex={-1}>From a brief to<br className="quick-break"/> a working design.</h2>
      <p>Build a page or a small app, try it on the canvas, then download the working HTML.</p>
    </div>
    <div className="quick-start-prompt">
      <div className="quick-kicker">EXAMPLE BRIEF</div>
      <p>{exampleBrief}</p>
      <small>Runs locally. No account keys or reference uploads needed.{existing ? ' Saves a new version and keeps your current one.' : ''}</small>
    </div>
    <div className="quick-actions">
      <button type="button" className="quick-primary" onClick={onTry} disabled={busy || blocked}>{busy ? 'Building example…' : 'Try an example'}</button>
      <button type="button" className="quick-secondary" onClick={onBrief} disabled={busy || blocked}>Write a brief</button>
    </div>
    <p className="quick-feedback" role="status">
      {busy ? 'Planning, building and checking the example.' : blocked ? 'Finish or cancel the current run before starting a new one.' : ''}
    </p>
    <dl className="quick-modes">
      <div><dt>Guide Me</dt><dd>Review and approve a plan before it builds.</dd></div>
      <div><dt>Build end-to-end</dt><dd>Builds automatically once the brief is clear.</dd></div>
    </dl>
  </section>;
}

export function ExampleReady({ onPractice, onClose }) {
  return <section className="example-ready" aria-labelledby="example-ready-title">
    <div className="example-ready-copy">
      <h2 id="example-ready-title" tabIndex={-1}>Your example is ready.</h2>
      <p>Search, add or shortlist an entry in the preview. Use <strong>Download HTML</strong> to keep a copy.</p>
    </div>
    <div className="quick-actions">
      <button type="button" className="quick-secondary" onClick={onPractice}>Practice a revision</button>
      <button type="button" className="quick-link" onClick={onClose}>Close tutorial</button>
    </div>
  </section>;
}
