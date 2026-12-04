import { CanvasScope, DeviceFrame, readCanvasSettings, writeCanvasSettings } from './StudioCanvasControls.jsx';
import { normalizeScope, requestedPage, reviseSitePage, scopePlan, siteRoutes } from './site-pages.mjs';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { retrieve } from './retrieve.mjs';
import Library from './Library.jsx';
import Companion from './Companion.jsx';
import { ExampleReady, QuickStart, exampleBrief, initialTutorial, rememberTutorial } from './QuickStart.jsx';
import { localSession, studioRequest, withLocalRecovery } from './session.mjs';
import Archive from './Archive.jsx';
import ProjectTools from './ProjectTools.jsx';
import Review from './Review.jsx';
import Voice from './Voice.jsx';
import { importFiles, resolveReferenceVisual, saveReferences } from './vault.mjs';
import { compileArtifact, planBuild, verifyArtifact, withComposition } from './compiler.mjs';
import { currentArtifact, projectController } from './project.mjs';
import { loadProject, saveProject } from './store.mjs';
import { inspectPreview } from './check-preview.mjs';
import desktopShot from '../design-vault/assets/after-hours-desktop.png';
import mobileShot from '../design-vault/assets/after-hours-mobile.png';
import './studio.css';

const ElevenAgent = React.lazy(() => import('./ElevenAgent.jsx'));

async function makePlan(options, key, useModel) {
  const {brief, refs, direction, signal, pinned = []} = options;
  const scope = normalizeScope(options.scope);
  const scopedEdit = reviseSitePage(options.previous, brief, direction, scope);
  if (scopedEdit) return { ...scopedEdit, planningMode:'local', ...(options.guide ? {guide:options.guide} : {}) };
  const previous = options.previous?.siteHomeDirection
    ? {...options.previous, direction:options.previous.siteHomeDirection, siteHomeDirection:undefined, pageTitle:undefined}
    : options.previous;
  const visualRefs = refs.map(ref => ({ ...ref, pinned: pinned.includes(ref.id) }));
  // Older snapshots and assets beyond the import budget are sampled only if considered for this brief.
  const traitCandidates = visualRefs.filter(ref => !ref.visual && ref.images?.length);
  const shortlist = [...traitCandidates.filter(ref => ref.pinned), ...traitCandidates.filter(ref => !ref.pinned)].slice(0, 8);
  for (const ref of shortlist) {
    signal?.throwIfAborted();
    const visual = await resolveReferenceVisual(ref);
    if (visual) ref.visual = visual;
  }
  signal?.throwIfAborted();
  if (!useModel || options.guide) return scopePlan({
    ...planBuild({...options, previous, refs:visualRefs}), planningMode:'local',
    ...(options.guide ? {guide:options.guide} : {})
  },scope,previous);
  const references = refs.map(({id,title,tags,observation,adaptation}) => ({id,title,tags,observation,adaptation}));
  const plan = await studioRequest(key, '/studio-plan', {brief, references, previous, direction, pageCount:scope.pageCount, runId:options.runId}, signal);
  return scopePlan(withComposition(plan,visualRefs,previous),scope,previous);
}


function ask(text, mode) {
  window.dispatchEvent(new CustomEvent('studio:ask', { detail: { text, mode } }));
}

function download(artifact) {
  const url = URL.createObjectURL(new Blob([artifact.html], { type: 'text/html' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = (artifact.plan.title.replace(/[^a-z0-9]+/gi, '-').slice(0, 64) || 'studio') + '-v' + artifact.version + '.html';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function Tasks({ run, onCancel, onRetry }) {
  if (!run) return null;
  return <section className="task-log" aria-label="Execution record">
    <header><h2>Execution</h2><small>Local tools</small></header>
    <ol>{run.tasks.map(task => <li key={task.id} data-state={task.status}>
      <span className="marker" aria-hidden="true">{task.status === 'running' ? '➤' : task.status === 'succeeded' ? '✓' : '·'}</span>
      <span>{task.label}<small>{task.artifact}</small></span><b>{task.status}</b>
    </li>)}</ol>
    {run.error && <p role="alert">{run.error}</p>}
    {['queued', 'running'].includes(run.status) && <button onClick={onCancel}>Cancel run</button>}
    {['failed', 'cancelled'].includes(run.status) && <button onClick={onRetry}>Retry run</button>}
  </section>;
}

function Studio({ initial }) {
  const [project, setProject] = useState(initial);
  const [tutorial, setTutorial] = useState(() => initialTutorial(initial));
  const [exampleBusy, setExampleBusy] = useState(false);
  const exampleLock = useRef(false);
  const [refs, setRefs] = useState([]);
  const [libraryRevision,refreshLibrary] = useState(0);
  async function addNote({title,tags,source,provider,observation,adaptation}) {
    const note = ['---','title: '+JSON.stringify(title),'features: '+JSON.stringify(tags),'source_url: '+JSON.stringify(source),
      'author: '+JSON.stringify(provider),'---','# '+title,'','## Observation',observation,'','## Adaptation',adaptation].join('\n');
    const {refs:imported,errors} = await importFiles([new File([note],provider+'-research.md')], undefined, refs);
    if (!imported.length) throw Error(errors[0]?.message || 'Could not import research.');
    await saveReferences(imported);
    await studio.select([...new Set([...studio.read().selectedIds,imported[0].id])]);
    setSelectedIds(studio.read().selectedIds);
    refreshLibrary(v=>v+1);
  }
  const [selectedIds, setSelectedIds] = useState(initial.selectedIds);
  const selectionChange = useRef(0);
  const [problem, setProblem] = useState('');
  const [studyView, setStudyView] = useState('Compare');
  const [canvas, setCanvas] = useState(readCanvasSettings);
  const canvasRef = useRef(canvas);
  canvasRef.current = canvas;
  const [previewLoad, setPreviewLoad] = useState(null);
  useEffect(() => { writeCanvasSettings(canvas); }, [canvas]);
  const [key] = useState(localSession);
  function posterLink(brief) {
    const params=new URLSearchParams();
    if(key) params.set('key',key);
    if(brief) params.set('studio-brief',brief);
    return 'poster.html'+(params.size ? '#'+params : '');
  }
  const [services, setServices] = useState({});
  const [useModel,setUseModel] = useState(false);
  const modelMode = useRef(false);
  const tracing = useRef(false);
  tracing.current = services.sponsors?.some(s=>s.id==='traceroot' && s.configured);
  const session = useRef('');
  session.current = key;
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    fetch('/studio-status', {signal:controller.signal, headers:{Authorization:'Bearer '+key}})
      .then(async response => {
        if (!response.ok) throw Error('Session expired. Open the studio link printed by the server.');
        const status = await response.json();
        setServices(status);
      }).catch(e => { if (!controller.signal.aborted) setProblem(e.message); });
    return () => controller.abort();
  }, [key]);
  // A configured provider is not consent to send the brief and reference notes.
  modelMode.current = Boolean(useModel && services.design && key);
  const controller = useRef(null);
  if (!controller.current) controller.current = projectController(initial, { save: saveProject, notify: setProject,
    retrieve: (items, brief, pinned, runId, signal, {guide}={}) => {
      if (guide || !session.current || !tracing.current) return retrieve(items,brief,pinned);
      const sources = items.map(({id,title,tags,observation,adaptation})=>({id,title,tags,observation,adaptation}));
      const data = {refs:sources,brief,pinned,runId};
      if (new Blob([JSON.stringify(data)]).size > 170000) return retrieve(items,brief,pinned);
      return withLocalRecovery(() => studioRequest(session.current,'/reference-search',data,signal).then(r=>r.matches),
        () => retrieve(items,brief,pinned), reason => setProblem('Ranked references locally. ' + reason), { allowExpiredSession: true });
    }, planBuild: options => withLocalRecovery(() => makePlan({...options,scope:options.scope || canvasRef.current}, key, modelMode.current),
      () => makePlan({...options,scope:options.scope || canvasRef.current}, key, false), reason => setProblem('Planned locally. ' + reason), { allowExpiredSession: true }), compile: async (plan, signal) => session.current && !plan.guide
      ? await withLocalRecovery(() => studioRequest(session.current, '/artifact-build', {plan}, signal).then(r=>r.html),
        () => compileArtifact(plan), reason => setProblem('Compiled locally. ' + reason), { allowExpiredSession: true }) : compileArtifact(plan), async verify(html, plan, signal) {
      const checks = verifyArtifact(html, plan);
      for (const pageId of siteRoutes(plan)) {
        const document = pageId === 'home' ? html : compileArtifact(plan,{previewPage:pageId});
        for (const width of [390, 1024]) {
          const result = await inspectPreview(document,width,signal);
          checks.push(pageId === 'home' ? result : pageId + ': ' + result);
        }
      }
      return checks;
    } });
  const studio = controller.current;
  const error = e => setProblem(e?.message || String(e));
  useEffect(() => { studio.resume().catch(error); }, [studio]);
  function select(ids) {
    const change = ++selectionChange.current;
    setSelectedIds(ids);
    studio.select(ids).catch(e => {
      if (change === selectionChange.current) setSelectedIds(studio.read().selectedIds);
      error(e);
    });
  }
  const current = currentArtifact(project);
  const plan = project.pending || current?.plan;
  const pageId = project.startFresh ? 'home' : requestedPage(current?.plan,canvas.pageId);
  const currentScope = {...canvas,pageId};
  const previewRoutes = siteRoutes(current?.plan);
  const previousLoad = previewLoad?.artifactId === current?.id ? previewLoad : null;
  const previewPage = previousLoad ? requestedPage(current?.plan,previousLoad.pageId) : pageId;
  const previewGeneration = previousLoad?.generation ?? 0;
  const previewChannel = current?.id + ':' + previewGeneration + ':' + previewPage;
  const setCanvasOptions = update => {
    if (update.pageId !== undefined || update.device !== undefined) {
      setPreviewLoad(p => ({artifactId:current?.id,pageId:update.pageId ?? pageId,
        generation:(p?.artifactId === current?.id ? p?.generation ?? 0 : 0) + 1}));
    }
    setCanvas(p => normalizeScope({...p,...update}));
  };
  function navigatePreview(route) {
    if (!current || project.startFresh) return;
    // The preview already displayed this route. Keep its existing srcdoc,
    // preserving keyboard focus, form state, and the route's scroll position.
    setPreviewLoad(p => p?.artifactId === current.id ? p
      : {artifactId:current.id,pageId:previewPage,generation:previewGeneration});
    setCanvas(p => p.pageId === route ? p : normalizeScope({...p,pageId:route}));
  }
  const onBrief = async (text, ids = [], options = {}) => {
    if (!/^\/repo(?:\s|$)/i.test(text)) {
      if (tutorial === 'intro') closeTutorial();
      return studio.brief(text,ids,refs,{...options,scope:options.scope || currentScope});
    }
    const question = text.slice(5).trim();
    if (!question) return {message:'What would you like to know about Festyve/iris?'};
    const data = await studioRequest(key,'/repo/question',{question});
    const source = data.citations.map(c => c.path+' line '+c.line+' · '+c.commit).join('\n');
    const trace = data.trace && data.trace.destination+' trace '+data.trace.id;
    return {message:[data.answer,source,trace].filter(Boolean).join('\n\n')};
  };
  const onBuild = direction => studio.build(direction, refs);
  const onCancel = () => studio.cancel().catch(error);
  const onRetry = async () => {
    try {
      const state = studio.read();
      const { plan } = await onBrief(state.run.brief, state.run.pinned || state.pending?.pinned || [], {mode:state.run.guide ? 'guide' : undefined, scope:state.run.scope});
      if (plan) return await onBuild(state.run.approvedDirection || plan.direction);
    } catch (e) { error(e); }
  };
  const sample = !current;
  function focusTutorial(id) {
    requestAnimationFrame(() => document.getElementById(id)?.focus());
  }
  function closeTutorial() {
    rememberTutorial();
    setTutorial(null);
  }
  function openTutorial() {
    setTutorial('intro');
    focusTutorial('quick-title');
  }
  function writeBrief() {
    if (current && !project.startFresh) return begin();
    closeTutorial();
    ask();
  }
  const runActive = ['queued','running'].includes(project.run?.status);
  async function tryExample() {
    if (exampleLock.current || ['queued','running'].includes(studio.read().run?.status)) return;
    exampleLock.current = true;
    setExampleBusy(true);
    setProblem('');
    try {
      await studio.fresh();
      setCanvasOptions({pageId:'home'});
      // Guide planning deliberately keeps model, trace ranking and compilation
      // local. The click approves only this disclosed sample, not future plans.
      const {plan} = await studio.brief(exampleBrief,[],[],{mode:'guide',
        scope:{device:canvas.device,pageCount:1,pageId:'home'}});
      if (!plan) throw Error('The example plan did not finish.');
      const artifact = await studio.build(plan.direction,[]);
      if (!artifact) throw Error('The example did not finish. Try again when you’re ready.');
      rememberTutorial();
      setTutorial('result');
      focusTutorial('example-ready-title');
    } catch (e) { error(e); }
    finally { exampleLock.current = false; setExampleBusy(false); }
  }
  const quickStart = tutorial === 'intro' && <QuickStart busy={exampleBusy} blocked={runActive}
    existing={Boolean(current)} onTry={tryExample} onBrief={writeBrief} onClose={closeTutorial}/>;
  const canvasScope = <CanvasScope options={currentScope} setOptions={setCanvasOptions}
    artifact={project.startFresh ? null : current}/>;
  const begin = async () => {
    try { await studio.fresh(); setCanvasOptions({pageId:'home'}); closeTutorial(); ask(''); } catch (e) { error(e); }
  };
  return <>
    <header className="mast"><a className="wordmark" href="#canvas"><i aria-hidden="true"/>Iris Studio</a>
      <nav aria-label="Workspace"><a href="#canvas">Canvas</a><a href="#library">Library</a><button className="mast-help" type="button" onClick={openTutorial}>Tutorial</button><a href={posterLink()} target="_blank" rel="noreferrer">Poster editor</a></nav></header>
    <main className="workspace">
      {problem && <div className="notice" role="alert">{problem} <button onClick={() => setProblem('')}>Dismiss</button></div>}
      <section className="canvas-section" id="canvas">
        <div className="section-title"><h1>Design studio</h1><span className="local-dot">Local workspace</span></div>
        {!sample && quickStart}
        {tutorial === 'result' && current && <ExampleReady onClose={closeTutorial} onPractice={() => {
          closeTutorial(); ask('Set title to Book Club Index','guide');
        }}/>}
        <div className="workbench"><div className="canvas">
          <div className="canvas-bar"><span>{sample ? (quickStart ? 'Start here' : 'Poster study') : 'Live preview'}</span>
            {sample && !quickStart ? <div className="device study-views" role="group" aria-label="Poster study view">
              {['Compare', 'Desktop', 'Mobile'].map(view => <button key={view} aria-pressed={studyView === view} onClick={() => setStudyView(view)}>{view}</button>)}
            </div> : null}</div>
          {(!sample || !quickStart) && canvasScope}
          {sample ? (quickStart || <div className="proof-sheet" data-view={studyView}>
            {studyView !== 'Mobile' && <figure className="desktop-study">
              <img src={desktopShot} width="724" height="453" alt="After Hours desktop poster with oversized black type and orange flower"/>
              <figcaption>Desktop <span>724 × 453</span></figcaption>
            </figure>}
            {studyView !== 'Desktop' && <figure className="mobile-study">
              <img src={mobileShot} width="362" height="623" alt="Mobile composition of the same editable poster"/>
              <figcaption>Mobile <span>362 × 623</span></figcaption>
            </figure>}
          </div>)
            : <DeviceFrame device={canvas.device} routes={previewRoutes} channel={previewChannel} onNavigate={navigatePreview}
              html={previewRoutes.length > 1
                ? compileArtifact(current.plan,{previewPage,previewChannel})
                : current.html}/>}
          {sample && quickStart && canvasScope}
          <div className="canvas-foot"><strong>{sample ? (quickStart ? 'Local sample' : 'After Hours') : current.plan.title}</strong>{sample
            ? <a href={posterLink()} target="_blank" rel="noreferrer">Edit poster ↗</a>
            : <button onClick={() => download(current)}>Download HTML ↓</button>}</div>
        </div>
        <aside className="sheet">
          <h2>{current ? 'Design record' : quickStart ? 'Workspace' : 'Start a design'}</h2>
          <p>{current ? current.plan.mechanism : quickStart
            ? 'Start with words. Add your own references from the library when you need them.'
            : 'Give the companion a brief and a few references. Build a landing page or an interactive app, then revise it on the canvas.'}</p>
          {(current || !quickStart) && <button className="ink" onClick={() => current ? ask() : writeBrief()}>
            {current ? 'Request a revision' : 'Write a brief'} <span aria-hidden="true">↗</span></button>}
          {current && <button onClick={begin}>New design</button>}
          <dl><div><dt>Planner</dt><dd>{services.design ? <select aria-label="Design planner" value={useModel ? 'gemini' : 'local'} onChange={e=>setUseModel(e.target.value==='gemini')}><option value="local">Local rules</option><option value="gemini">Gemini</option></select> : 'Local rules'}</dd></div><div><dt>References</dt><dd>{project.selectedIds.length} selected</dd></div>
            <div><dt>Artifact</dt><dd>{current?.path || 'Awaiting brief'}</dd></div></dl>
          {services.design && <p className="checks" role="status">{useModel
            ? 'Gemini is on for new plans. It receives your brief and selected text references, not image pixels. Guide Me stays local.'
            : 'Local planning is on. Choose Gemini only if you want to send a brief and selected text references to the provider.'}</p>}
          {current && <details className="checks"><summary>Build checks</summary><p>{current.plan.review || 'Checked the title, primary action, and narrow-screen layout against the design plan.'}</p>
            <small>{current.plan.planningMode === 'gemini' ? 'Gemini plan' : 'Rule-based plan'} · Local HTML compiler</small><ul>{current.checks.map(check => <li key={check}>{check}</li>)}</ul></details>}
          {current && <label className="version-picker">Restore saved version <select value={project.currentVersion} onChange={e => studio.restore(Number(e.target.value)).catch(error)}>
              {project.versions.map(v => <option value={v.version} key={v.version}>v{v.version} · {v.plan.title}</option>)}</select></label>}
          {current && <details className="checks"><summary>Editable Figma screen</summary><p>Iris builds single screens from editable layers. Its local starters cover transit, a task board, and spending.</p>
            <a href={posterLink(current.plan.brief)} target="_blank" rel="noreferrer">Open this brief in Iris ↗</a></details>}
          <details className="checks"><summary>Project services</summary>
          {current && <Review key={current.id} artifact={current} references={refs} sessionKey={key}
            configured={services.reviewer?.configured && services.reviewer?.runtimeReady} onSave={studio.saveReview}/>}
          {current && <Archive project={project} sessionKey={key}/>}
          <ProjectTools refresh={async()=>setServices(await studioRequest(key,'/studio-status'))} sessionKey={key} services={services} artifact={current} addNote={addNote}/></details>
          {services.elevenAgent?.configured ? <React.Suspense fallback={<p>Loading voice tools…</p>}>
            <ElevenAgent api="" token={key} onBrief={onBrief} onBuild={onBuild}
              onCancel={async () => { await studio.cancel(); return studio.read().run; }}
              getContext={() => ({projectId:project.id,run:project.run,selectedIds,
                references:refs.map(({id,title,tags})=>({id,title,tags})),plan:project.pending?.mechanism,
                artifact: current && {version:current.version,title:current.plan.title,path:current.path}})}
              onRepoTask={instruction=>studioRequest(key,'/repo/tasks',{instruction})}
              onRepoTaskStatus={id=>studioRequest(key,'/repo/tasks/'+encodeURIComponent(id))}/>
            </React.Suspense> : <details className="checks"><summary>Talk to your repository</summary>
              <p>{key ? 'Studio conversations require ELEVENLABS_API_KEY and ELEVENLABS_STUDIO_AGENT_ID on the server.' : 'Open the private studio link printed by the server for live conversations.'}</p></details>}
          <Voice config={services} sessionKey={key} reply={plan?.mechanism || ''} onTranscript={ask}/>
        </aside></div>
        <Tasks run={project.run} onCancel={onCancel} onRetry={onRetry}/>
      </section>
      <div id="library"><Library key={libraryRevision} onChange={setRefs} selectedIds={selectedIds} onSelect={select} onError={error}/></div>
    </main>
    <Companion scope={currentScope} refs={refs} selectedIds={selectedIds} project={{ ...project, current }} run={project.run}
      onBrief={onBrief} onBuild={onBuild} onCancel={onCancel} onRetry={onRetry} onError={error}/>
  </>;
}

const root = createRoot(document.getElementById('root'));
root.render(<p role="status">Opening your design studio…</p>);
loadProject().then(initial => root.render(<Studio initial={initial}/>)).catch(e => root.render(
  <main className="workspace"><h1>Local project storage unavailable</h1><p>{e.message}</p><button onClick={() => location.reload()}>Retry</button></main>
));
