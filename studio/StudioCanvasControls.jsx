import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { normalizeScope, previewWidth, routeLabel, siteRoutes } from './site-pages.mjs';

const settingsKey = 'iris.studio.canvas-scope.v1';
export function readCanvasSettings() {
  try { return normalizeScope(JSON.parse(localStorage.getItem(settingsKey)) || {}); }
  catch { return normalizeScope(); }
}
export function writeCanvasSettings(options) {
  try { localStorage.setItem(settingsKey, JSON.stringify(normalizeScope(options))); } catch { /* Preview still works without persistence. */ }
}
export function CanvasScope({ options, setOptions, artifact }) {
  const activeRoutes = siteRoutes(artifact?.plan);
  return <div className="canvas-scope" role="group" aria-label="Canvas and generation settings">
    <label>Device type<select value={options.device} onChange={e => setOptions({device:e.target.value})}>
      <option value="responsive">Responsive · fit canvas</option><option value="desktop">Desktop · 1024 px</option>
      <option value="mobile">Mobile · 390 px</option>
    </select></label>
    <label>Pages to generate<select value={options.pageCount} onChange={e => setOptions({pageCount:Number(e.target.value)})}>
      <option value="1">1 page</option><option value="2">2 pages</option><option value="3">3 pages</option><option value="4">4 pages</option>
    </select></label>
    {artifact && <label>Edit only this page<select value={activeRoutes.includes(options.pageId) ? options.pageId : 'home'}
      onChange={e => setOptions({pageId:e.target.value})}>{activeRoutes.map(id =>
        <option key={id} value={id}>{routeLabel(id)}</option>)}</select></label>}
    <p>{artifact ? 'Edits apply only to the selected page. Page count applies to the next new design.' :
      'Choose a viewport and page count before writing your brief.'}</p>
  </div>;
}
export function DeviceFrame({ device, html, routes, channel, onNavigate }) {
  const well = useRef(null);
  const iframe = useRef(null);
  useLayoutEffect(() => {
    const receive = event => {
      // Only the currently mounted, opaque-origin preview may update scope.
      const data = event.data;
      if (!(iframe.current?.contentWindow && event.source === iframe.current.contentWindow) ||
          event.origin !== 'null' || !data || typeof data !== 'object' ||
          Array.isArray(data) || Object.keys(data).length !== 3 ||
          !Object.hasOwn(data, 'type') || !Object.hasOwn(data, 'pageId') ||
          !Object.hasOwn(data, 'channel') || data.channel !== channel ||
          data.type !== 'iris:preview-route' || !routes.includes(data.pageId)) return;
      onNavigate(data.pageId);
    };
    window.addEventListener('message',receive);
    return () => window.removeEventListener('message',receive);
  },[routes,channel,onNavigate]);
  const [available, resize] = useState(0);
  useEffect(() => {
    const node = well.current;
    if (!node) return;
    resize(node.clientWidth);
    const observer = new ResizeObserver(() => resize(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const width = previewWidth(device);
  const scale = width && available ? Math.min(1,available / width) : 1;
  return <div className={'preview-well'+(width ? ' fixed-device':'')} ref={well}>
    {width ? <div className="device-size" style={{width:width*scale}}>
      <iframe ref={iframe} sandbox="allow-scripts" title="Delivered interface" srcDoc={html}
        style={{width,height:(100/scale)+'%',transform:'scale('+scale+')'}}/>
    </div> : <iframe ref={iframe} sandbox="allow-scripts" title="Delivered interface" srcDoc={html}/>}
  </div>;
}
