// Gota-Cero · Control de Microsoft Edge / Chrome sin ventana (protocolo DevTools)
// Sirve para tomar capturas de pantalla y convertir HTML → PDF. Sin dependencias (Node 22+).
import { spawn } from 'node:child_process';
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const NAVEGADORES = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
];
const dormir = ms => new Promise(r => setTimeout(r, ms));

export async function abrirNavegador({ puerto = 9333, perfil = join(tmpdir(), 'gota-cero-edge') } = {}) {
  const exe = NAVEGADORES.find(existsSync);
  if (!exe) throw new Error('No se encontró Edge ni Chrome');
  mkdirSync(perfil, { recursive: true });
  const proc = spawn(exe, ['--headless=new', `--remote-debugging-port=${puerto}`, `--user-data-dir=${perfil}`, '--no-first-run',
    '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', '--force-color-profile=srgb', 'about:blank'], { stdio: 'ignore' });
  let info;
  for (let i = 0; i < 50 && !info; i++) { try { info = await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json(); } catch { await dormir(200); } }
  const pagina = info.find(t => t.type === 'page');
  const ws = new WebSocket(pagina.webSocketDebuggerUrl);
  await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = mal; });
  let id = 0; const pend = new Map(); const oyentes = [];
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { const { ok, mal } = pend.get(m.id); pend.delete(m.id); m.error ? mal(new Error(m.error.message)) : ok(m.result); }
    else if (m.method) oyentes.forEach(f => f(m));
  };
  const send = (method, params = {}) => new Promise((ok, mal) => { const i = ++id; pend.set(i, { ok, mal }); ws.send(JSON.stringify({ id: i, method, params })); });
  const evento = (nombre, ms = 30000) => new Promise((ok, mal) => {
    const t = setTimeout(() => mal(new Error('Tiempo agotado esperando ' + nombre)), ms);
    const f = m => { if (m.method === nombre) { clearTimeout(t); oyentes.splice(oyentes.indexOf(f), 1); ok(m.params); } };
    oyentes.push(f);
  });
  await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable');

  const nav = {
    send,
    async tamano(ancho, alto, movil = false) {
      await send('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: movil ? 2 : 1, mobile: movil });
    },
    async ir(url, esperaMs = 600) {
      const carga = evento('Page.loadEventFired');
      await send('Page.navigate', { url });
      await carga; await dormir(esperaMs);
    },
    async js(expr) {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'Error JS');
      return r.result.value;
    },
    /** Ejecuta JS que provoca una navegación (enviar formulario) y espera la carga. */
    async jsNavega(expr, esperaMs = 700) {
      const carga = evento('Page.loadEventFired');
      await nav.js(expr); await carga; await dormir(esperaMs);
    },
    async archivo(selector, ruta) {
      const { root } = await send('DOM.getDocument');
      const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector });
      await send('DOM.setFileInputFiles', { nodeId, files: [ruta] });
    },
    async captura(archivo, { completa = false, clip } = {}) {
      const p = { format: 'png', captureBeyondViewport: completa };
      if (completa) {
        const m = await send('Page.getLayoutMetrics');
        const { width, height } = m.cssContentSize || m.contentSize;
        p.clip = { x: 0, y: 0, width, height: Math.min(height, 6000), scale: 1 };
      } else if (clip) p.clip = { ...clip, scale: 1 };
      const r = await send('Page.captureScreenshot', p);
      writeFileSync(archivo, Buffer.from(r.data, 'base64'));
    },
    async pdf(archivo, opciones = {}) {
      const r = await send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, ...opciones });
      writeFileSync(archivo, Buffer.from(r.data, 'base64'));
    },
    async cerrar() { try { await send('Browser.close'); } catch { } proc.kill(); },
  };
  return nav;
}
