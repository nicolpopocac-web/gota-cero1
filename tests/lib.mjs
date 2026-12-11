// Gota-Cero · Utilidades de prueba (Node 18+, sin dependencias)
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export const USUARIOS = {
  admin:   ['admin@gotacero.mx', 'Admin2026!'],
  docente: ['docente@gotacero.mx', 'Docente2026!'],
  alumno:  ['alumno@gotacero.mx', 'Alumno2026!'],
};

/** Cliente HTTP con cookies propias (una "pestaña de navegador"). */
export class Cliente {
  constructor(base) { this.base = base.replace(/\/$/, ''); this.cookies = {}; this.ultimo = null; }

  cookieHeader() { return Object.entries(this.cookies).map(([k, v]) => `${k}=${v}`).join('; '); }

  guardarCookies(res) {
    for (const c of res.headers.getSetCookie?.() ?? []) {
      const [par] = c.split(';');
      const i = par.indexOf('=');
      const k = par.slice(0, i).trim(), v = par.slice(i + 1).trim();
      if (v === '' || v === 'deleted') delete this.cookies[k]; else this.cookies[k] = v;
    }
  }

  async pedir(ruta, { method = 'GET', body, headers = {}, seguir = true } = {}) {
    let url = ruta.startsWith('http') ? ruta : this.base + '/' + ruta.replace(/^\//, '');
    for (let salto = 0; salto < 5; salto++) {
      const t0 = performance.now();
      const res = await fetch(url, { method, body, redirect: 'manual', headers: { ...headers, cookie: this.cookieHeader() } });
      const ms = performance.now() - t0;
      this.guardarCookies(res);
      const texto = await res.text();
      const r = { status: res.status, headers: res.headers, texto, url, ms, location: res.headers.get('location') };
      if (seguir && res.status >= 300 && res.status < 400 && r.location) {
        r.redirigidoDesde = url;
        url = new URL(r.location, url).href; method = 'GET'; body = undefined;
        this.ultimo = r; continue;
      }
      r.cadena = this.ultimo?.redirigidoDesde ? this.ultimo : null;
      this.ultimo = null;
      return r;
    }
    throw new Error('Demasiadas redirecciones');
  }

  get(ruta, o = {}) { return this.pedir(ruta, o); }

  post(ruta, datos, o = {}) {
    let body;
    if (datos instanceof FormData) body = datos;
    else body = new URLSearchParams(datos);
    return this.pedir(ruta, { ...o, method: 'POST', body });
  }

  /** Obtiene el token CSRF de una página. */
  async csrf(ruta = 'login.php') {
    const r = await this.get(ruta);
    const m = r.texto.match(/name="csrf" value="([a-f0-9]+)"/);
    return m ? m[1] : '';
  }

  async login(correo, pass) {
    const csrf = await this.csrf('login.php');
    return this.post('login.php', { csrf, correo, contrasena: pass });
  }

  async loginRol(rol) { return this.login(...USUARIOS[rol]); }
}

/** Registro de casos de prueba. */
export class Reporte {
  constructor(nombre, meta = {}) { this.nombre = nombre; this.meta = meta; this.casos = []; this.inicio = new Date(); }

  async caso(id, modulo, nombre, esperado, fn) {
    const t0 = performance.now();
    let obtenido = '', ok = false, nota = '';
    try {
      const r = await fn();
      if (typeof r === 'object' && r !== null) { ok = !!r.ok; obtenido = r.obtenido ?? ''; nota = r.nota ?? ''; }
      else { ok = !!r; }
    } catch (e) { ok = false; obtenido = 'Excepción: ' + e.message; }
    const c = { id, modulo, nombre, esperado, obtenido, resultado: ok ? 'PASA' : 'FALLA', nota, ms: Math.round(performance.now() - t0) };
    this.casos.push(c);
    console.log(`${ok ? '✔' : '✘'} ${id} ${nombre}${ok ? '' : '  →  ' + obtenido}`);
    return c;
  }

  guardar(ruta) {
    mkdirSync(dirname(ruta), { recursive: true });
    const pasan = this.casos.filter(c => c.resultado === 'PASA').length;
    const datos = { nombre: this.nombre, meta: this.meta, inicio: this.inicio.toISOString(), fin: new Date().toISOString(),
      total: this.casos.length, pasan, fallan: this.casos.length - pasan, casos: this.casos };
    writeFileSync(ruta, JSON.stringify(datos, null, 2));
    console.log(`\n${this.nombre}: ${pasan}/${this.casos.length} pasan → ${ruta}`);
    return datos;
  }
}

export const contiene = (txt, s) => txt.includes(s);
export const dormir = ms => new Promise(r => setTimeout(r, ms));

/** PNG válido de 1×1 px. */
export const PNG_1PX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
