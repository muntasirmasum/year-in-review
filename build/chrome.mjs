// Drives a private copy of Chrome, with nothing to install. open(w, h, { phone, still }) -> { go, run, point, tap, key, shot, close }
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { chrome } from './where.mjs';
const APP = chrome(), wait = ms => new Promise(r => setTimeout(r, ms));
export { wait };
export async function open(width, height, { phone = false, still = false, scale = 1 } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'year-')), p = spawn(APP, ['--headless=new', '--hide-scrollbars', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${dir}`, `--window-size=${width},${height}`, 'about:blank'], { stdio: 'ignore' });
  const f = path.join(dir, 'DevToolsActivePort'); for (let i = 0; i < 100 && !(fs.existsSync(f) && fs.readFileSync(f, 'utf8').includes('\n')); i++) await wait(100);
  const port = fs.readFileSync(f, 'utf8').split('\n')[0], page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'), ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => { ws.onopen = r; }); let n = 0; const open = new Map(), errors = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { if (!open.has(d.id)) return; const [ok, no] = open.get(d.id); open.delete(d.id); d.error ? no(new Error(d.error.message)) : ok(d.result); }
    if (d.method === 'Debugger.paused') console.log('   stuck in:', d.params.callFrames.slice(0, 6).map(f => `${f.functionName || '(top)'}:${f.location.lineNumber + 1}:${f.location.columnNumber}`).join(' < '));
    if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errors.push(d.params.args.map(a => a.value).join(' ')); };
  const send = (method, params = {}) => new Promise((ok, no) => { const id = ++n, t = setTimeout(() => { open.delete(id); if (!/Debugger/.test(method)) { ws.send(JSON.stringify({ id: 9e6, method: 'Debugger.enable' })); ws.send(JSON.stringify({ id: 9e6 + 1, method: 'Debugger.pause' })); } setTimeout(() => no(new Error('no answer in 20 s (did the computer go to sleep?): ' + method + ' ' + JSON.stringify(params).slice(0, 160))), 3000); }, 20000); open.set(id, [v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); no(e); }]); ws.send(JSON.stringify({ id, method, params })); });
  await send('Page.enable'); await send('Runtime.enable'); await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: phone });
  if (phone) await send('Emulation.setTouchEmulationEnabled', { enabled: true }); await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: still ? 'reduce' : 'no-preference' }, ...(phone ? [{ name: 'hover', value: 'none' }] : [])] });
  const run = async x => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const mouse = (type, x, y, o = {}) => send('Input.dispatchMouseEvent', { type, x, y, ...o }), KEY = { Enter: 13, Escape: 27, Tab: 9, ArrowRight: 39, ArrowLeft: 37, End: 35, Home: 36 };
  return { send, run, errors, go: async u => { await send('Page.navigate', { url: u }); for (let i = 0; i < 200; i++) { await wait(50); if (await run('document.readyState') === 'complete') break; } },
    point: (x, y) => mouse('mouseMoved', x, y), click: async (x, y) => { await mouse('mouseMoved', x, y); await mouse('mousePressed', x, y, { button: 'left', clickCount: 1 }); await mouse('mouseReleased', x, y, { button: 'left', clickCount: 1 }); },
    tap: async (x, y) => { await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); },
    key: async (key, shift = false) => { const o = { key, code: key, windowsVirtualKeyCode: KEY[key], modifiers: shift ? 8 : 0 }; await send('Input.dispatchKeyEvent', { type: key === 'Enter' ? 'keyDown' : 'rawKeyDown', ...(key === 'Enter' ? { text: '\r' } : {}), ...o }); await send('Input.dispatchKeyEvent', { type: 'keyUp', ...o }); },
    shot: async (file, o = {}) => fs.writeFileSync(file, Buffer.from((await send('Page.captureScreenshot', { format: 'png', ...o })).data, 'base64')),
    close: async () => { try { await send('Browser.close'); } catch {} ws.close(); p.kill(); await wait(300); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } };
}
