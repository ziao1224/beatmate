
const WebSocket = require('D:/beatmate/probe/node_modules/ws');
const http = require('http');
http.get('http://127.0.0.1:9229/json', res => {
  let b = ''; res.on('data', d => b += d); res.on('end', () => {
    const t = JSON.parse(b)[0];
    const ws = new WebSocket(t.webSocketDebuggerUrl, { perMessageDeflate: false });
    let id = 0; const pending = {};
    const send = (method, params) => new Promise((resolve) => { const i = ++id; pending[i] = resolve; ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
    ws.on('message', m => { const d = JSON.parse(m); if (d.id && pending[d.id]) { pending[d.id](d); delete pending[d.id]; } });
    ws.on('open', async () => {
      const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); return r.result && r.result.result ? r.result.result.value : JSON.stringify(r).slice(0, 300); };
      console.log('readyState:', await ev('document.readyState'));
      console.log('hasBm:', await ev('typeof window.__bm'));
      console.log('innerText:', JSON.stringify(await ev('document.body.innerText.slice(0,150)')));
      console.log('S:', await ev('window.__bm ? JSON.stringify({tab:window.__bm.S.tab,bpm:window.__bm.S.bpm,beats:window.__bm.S.beats,subdiv:window.__bm.S.subdiv,sound:window.__bm.S.sound}) : null'));
      console.log('view:', await ev('JSON.stringify([...document.querySelectorAll(".view")].map(v=>v.id+":"+v.className))'));
      console.log('metrics:', await ev('JSON.stringify({vis:document.visibilityState, sw:document.documentElement.scrollWidth, iw:innerWidth, sh:document.documentElement.scrollHeight, ih:innerHeight, dpr:devicePixelRatio})'));
      console.log('header:', await ev('JSON.stringify(document.querySelector(".top").getBoundingClientRect())'));
      ws.close(); process.exit(0);
    });
    ws.on('error', e => { console.error('WS ERR', e.message); process.exit(1); });
  });
});
