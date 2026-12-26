// Minimal CDP client for the real WebView (via adb forward 9229). Usage: node wv.js "<js expression>"
const WebSocket = require('D:/beatmate/probe/node_modules/ws');
const http = require('http');
const expr = process.argv[2] || '1+1';
http.get('http://127.0.0.1:9229/json', res => {
  let b = ''; res.on('data', d => b += d); res.on('end', () => {
    const t = JSON.parse(b)[0];
    const ws = new WebSocket(t.webSocketDebuggerUrl, { perMessageDeflate: false });
    let id = 0; const pending = {};
    const send = (method, params) => new Promise((resolve) => { const i = ++id; pending[i] = resolve; ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
    ws.on('message', m => { const d = JSON.parse(m); if (d.id && pending[d.id]) { pending[d.id](d); delete pending[d.id]; } });
    ws.on('open', async () => {
      const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      if (r.result && r.result.exceptionDetails) console.log('EXC', JSON.stringify(r.result.exceptionDetails).slice(0, 500));
      else console.log(r.result && r.result.result ? JSON.stringify(r.result.result.value) : JSON.stringify(r).slice(0, 500));
      ws.close(); process.exit(0);
    });
    ws.on('error', e => { console.error('WS ERR', e.message); process.exit(1); });
  });
}).on('error', e => { console.error('HTTP ERR', e.message); process.exit(1); });
