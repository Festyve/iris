// Only the generated document executes in the opaque-origin frame. The probe sends
// a nonce-bound report and has no host capabilities or provider tokens.
export function inspectPreview(html, width, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(signal.reason); return; }
    const frame = document.createElement('iframe');
    frame.sandbox = 'allow-scripts';
    frame.title = 'Checking generated preview';
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.style.cssText = 'position:fixed;top:0;left:0;opacity:0.001;pointer-events:none;z-index:70;border:0;height:800px;width:' + width + 'px';
    const id = crypto.randomUUID();
    function finish(error) {
      window.removeEventListener('message', receive);
      signal?.removeEventListener('abort', abort);
      clearTimeout(timer);
      frame.remove();
      if (error) reject(error instanceof Error ? error : Error(error));
      else resolve('Rendered ' + width + 'px · heading, primary control and page width checked');
    }
    function abort() { finish(signal.reason); }
    function receive(event) {
      if (event.source !== frame.contentWindow || event.data?.probe !== id) return;
      finish(event.data.problem);
    }
    const timer = setTimeout(() => finish('Preview verification timed out.'), 8000);
    window.addEventListener('message', receive);
    signal?.addEventListener('abort', abort, {once:true});
    function inspect(id, width) {
      const started = performance.now();
      const checkLayout = () => {
        if (innerWidth !== width) { requestAnimationFrame(checkLayout); return; }
        const control = [...document.querySelectorAll('[data-primary]')].find(node => node.getClientRects().length);
        let problem = '';
        if (![...document.querySelectorAll('h1')].some(node => node.getClientRects().length)) problem = 'Missing page heading';
        else if (!control || !control.getBoundingClientRect().height || control.disabled) problem = 'Primary control unavailable at ' + width + 'px';
        else if (document.documentElement.scrollWidth > innerWidth + 1) problem = 'Horizontal overflow at ' + width + 'px';
        if (problem && performance.now() - started < 1200) { requestAnimationFrame(checkLayout); return; }
        parent.postMessage({ probe: id, problem }, '*');
      };
      addEventListener('load', () => document.fonts.ready.then(() => requestAnimationFrame(checkLayout)));
    }
    const probe = '<script nonce="' + id + '">(' + inspect.toString() + ')(' +
      JSON.stringify(id) + ',' + width + ');<\/script>';
    // Authorize this single-use probe only on the disposable verification copy.
    const inspectionCopy = html.replace("script-src ", "script-src 'nonce-" + id + "' ");
    frame.srcdoc = inspectionCopy.replace(/<\/body>/i, () => probe + '</body>');
    document.body.append(frame);
    frame.getBoundingClientRect(); // Size the browsing context before its load check.
  });
}
