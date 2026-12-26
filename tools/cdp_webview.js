
const CDP = require('D:/beatmate/probe/node_modules/chrome-remote-interface');
(async () => {
  const client = await CDP({ host: '127.0.0.1', port: 9229, target: "ws://127.0.0.1:9229/devtools/page/8CD7D4965B3EF2E853D03D34252DC789" });
  const { Runtime } = client;
  await Runtime.enable();
  const ev = async e => { const r = await Runtime.evaluate({ expression: e, returnByValue: true }); return r.exceptionDetails ? ('ERR ' + JSON.stringify(r.exceptionDetails).slice(0,300)) : (r.result && r.result.value); };
  console.log('readyState:', await ev('document.readyState'));
  console.log('hasBm:', await ev('typeof window.__bm'));
  console.log('innerText:', JSON.stringify(await ev('document.body.innerText.slice(0,120)')));
  console.log('S:', await ev('window.__bm ? JSON.stringify({tab:window.__bm.S.tab,bpm:window.__bm.S.bpm,beats:window.__bm.S.beats}) : null'));
  console.log('view:', await ev('JSON.stringify([...document.querySelectorAll(".view")].map(v=>v.id+":"+v.className))'));
  console.log('headerRect:', await ev('JSON.stringify(document.querySelector(".top").getBoundingClientRect())'));
  console.log('metrics:', await ev('JSON.stringify({vis:document.visibilityState, sw:document.documentElement.scrollWidth, iw:innerWidth, sh:document.documentElement.scrollHeight, ih:innerHeight})'));
  console.log('fonts:', await ev('JSON.stringify([...document.fonts].map(f=>f.family+":"+f.status))'));
  await client.close();
})().catch(e => { console.error('FATAL', e.message); process.exit(1); });
