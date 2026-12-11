/* Gota-Cero · Transferir agua entre cisternas (teclado + animación + MySQL) */
(function () {
  'use strict';
  var form = document.getElementById('formTransferir');
  if (!form) return;

  var inp = document.getElementById('trLitros');
  var selO = document.getElementById('trOrigen');
  var selD = document.getElementById('trDestino');
  var btn = document.getElementById('trEnviar');
  var ayuda = document.getElementById('trAyuda');
  var lista = document.getElementById('trLista');
  var tubo = document.getElementById('tubo');
  var tuboLitros = document.getElementById('tuboLitros');
  var panel = document.getElementById('panelCisternas');
  var umbral = parseFloat(panel.dataset.umbral) || 25;
  var ocupado = false;

  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };
  var tanque = function (id) { return document.getElementById('cisterna-' + id); };
  var nivel = function (id) { return +tanque(id).dataset.nivel; };
  var cap = function (id) { return +tanque(id).dataset.cap; };
  // Escapa el texto antes de usarlo dentro de innerHTML (evita XSS con nombres de cisterna)
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };
  var nombre = function (id) { return esc(tanque(id).dataset.nombre); };
  var nombreTexto = function (id) { return tanque(id).dataset.nombre; };

  function maximo() {
    return Math.max(0, Math.min(nivel(selO.value), cap(selD.value) - nivel(selD.value)));
  }

  // Texto de ayuda + vista previa del resultado
  function validar() {
    if (!ayuda) return false;
    var o = selO.value, d = selD.value, max = maximo();
    var v = inp.value === '' ? null : Math.floor(+inp.value);
    ayuda.className = 'transferir-ayuda';
    if (o === d) { ayuda.textContent = 'Elige cisternas distintas.'; ayuda.classList.add('mal'); btn.disabled = true; return false; }
    if (v === null) {
      ayuda.innerHTML = 'Puedes transferir hasta <b>' + fmt(max) + ' L</b> de ' + nombre(o) + ' a ' + nombre(d) + '.';
      btn.disabled = true; return false;
    }
    if (v <= 0) { ayuda.textContent = 'Escribe una cantidad mayor a 0.'; ayuda.classList.add('mal'); btn.disabled = true; return false; }
    if (v > nivel(o)) { ayuda.innerHTML = nombre(o) + ' solo tiene <b>' + fmt(nivel(o)) + ' L</b>.'; ayuda.classList.add('mal'); btn.disabled = true; return false; }
    if (v > cap(d) - nivel(d)) { ayuda.innerHTML = 'En ' + nombre(d) + ' solo caben <b>' + fmt(cap(d) - nivel(d)) + ' L</b> más.'; ayuda.classList.add('mal'); btn.disabled = true; return false; }
    ayuda.innerHTML = 'Quedará: ' + nombre(o) + ' <b>' + fmt(nivel(o) - v) + ' L</b> · ' + nombre(d) + ' <b>' + fmt(nivel(d) + v) + ' L</b>. Presiona <kbd>Enter</kbd>.';
    ayuda.classList.add('bien');
    btn.disabled = false;
    return true;
  }

  // Origen y destino nunca iguales
  function sincronizar(cambiado) {
    if (selO.value !== selD.value) return;
    var otro = cambiado === selO ? selD : selO;
    var op = Array.prototype.find.call(otro.options, function (x) { return x.value !== cambiado.value; });
    if (op) otro.value = op.value;
  }
  function invertir() {
    var t = selO.value; selO.value = selD.value; selD.value = t;
    validar(); inp.focus();
  }

  selO.addEventListener('change', function () { sincronizar(selO); validar(); });
  selD.addEventListener('change', function () { sincronizar(selD); validar(); });
  inp.addEventListener('input', validar);
  document.getElementById('trInvertir').addEventListener('click', invertir);
  form.querySelectorAll('[data-litros]').forEach(function (b) {
    b.addEventListener('click', function () {
      inp.value = b.dataset.litros === 'max' ? maximo() : b.dataset.litros;
      validar(); inp.focus();
    });
  });

  // Atajos de teclado
  document.addEventListener('keydown', function (e) {
    var t = e.target, escribiendo = /INPUT|TEXTAREA|SELECT/.test(t.tagName);
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!escribiendo && (e.key === 't' || e.key === 'T') && !inp.disabled) {
      e.preventDefault(); inp.focus(); inp.select();
      form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if ((e.key === 'i' || e.key === 'I') && (!escribiendo || t === inp) && !inp.disabled) {
      e.preventDefault(); invertir();
    } else if (e.key === 'Escape' && t === inp) {
      inp.value = ''; validar(); inp.blur();
    }
  });

  // Contador animado de un número a otro
  function contar(el, de, a, sufijo) {
    var ini = performance.now(), dur = 1300;
    (function paso(t) {
      var p = Math.min(1, (t - ini) / dur), k = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(de + (a - de) * k) + (sufijo || '');
      if (p < 1) requestAnimationFrame(paso);
    })(ini);
  }

  // Etiqueta flotante "+500 L" / "−500 L" sobre el tanque
  function burbujaDelta(art, delta) {
    var b = document.createElement('span');
    b.className = 'delta ' + (delta > 0 ? 'sube' : 'baja');
    b.textContent = (delta > 0 ? '+' : '−') + fmt(Math.abs(delta)) + ' L';
    art.querySelector('.tanque-wrap').appendChild(b);
    art.classList.add(delta > 0 ? 'llenando' : 'vaciando');
    setTimeout(function () { b.remove(); art.classList.remove('llenando', 'vaciando'); }, 2200);
  }

  function pintarCisterna(c) {
    var art = tanque(c.id); if (!art) return;
    var antes = +art.dataset.nivel, pct = c.capacidad ? c.nivel / c.capacidad * 100 : 0;
    art.dataset.nivel = c.nivel;
    if (antes === c.nivel) return;
    art.style.setProperty('--pct', pct.toFixed(1));
    contar(art.querySelector('.js-litros'), antes, c.nivel);
    contar(art.querySelector('.js-contiene'), antes, c.nivel, ' L');
    contar(art.querySelector('.js-libre'), c.capacidad - antes, c.capacidad - c.nivel, ' L');
    art.querySelector('.js-pct').textContent = Math.round(pct);
    art.querySelector('.tanque').setAttribute('aria-label', c.nombre + ': ' + fmt(c.nivel) + ' de ' + fmt(c.capacidad) + ' litros');
    var bajo = pct < umbral, est = art.querySelector('.js-estado');
    art.classList.toggle('bajo', bajo);
    est.className = 'estado-pill js-estado ' + (bajo ? 'critico' : 'ok');
    est.lastChild.textContent = bajo ? ' Nivel bajo' : ' Nivel adecuado';
    burbujaDelta(art, c.nivel - antes);
  }

  function pintarTotales(cis, alertas, hora) {
    var niv = 0, capT = 0;
    cis.forEach(function (c) { niv += c.nivel; capT += c.capacidad; });
    var pct = capT ? Math.round(niv / capT * 100) : 0;
    document.getElementById('chipTotal').textContent = fmt(niv) + ' / ' + fmt(capT) + ' L disponibles';
    var an = document.getElementById('anilloTotal');
    if (an) {
      an.style.setProperty('--v', pct);
      an.classList.toggle('mal', pct < umbral);
      an.querySelector('span').textContent = pct + '%';
      var p = an.parentElement.querySelector('p'); if (p) p.textContent = fmt(niv) + ' L almacenados';
    }
    document.querySelectorAll('.js-ultima').forEach(function (s) {
      var art = s.closest('.cisterna');
      if (art.classList.contains('llenando') || art.classList.contains('vaciando')) s.textContent = hora;
    });
    var campana = document.getElementById('btnAlertas'), punto = campana && campana.querySelector('.punto');
    if (campana) {
      if (alertas > 0) {
        if (!punto) { punto = document.createElement('span'); punto.className = 'punto'; campana.appendChild(punto); }
        punto.textContent = alertas;
      } else if (punto) punto.remove();
    }
  }

  function animarTubo(origen, destino, litros) {
    if (!tubo) return;
    var primero = document.querySelector('.cisternas .cisterna');
    tubo.classList.toggle('inverso', String(origen) !== primero.dataset.id);
    tuboLitros.textContent = fmt(litros) + ' L';
    tubo.classList.remove('fluyendo'); void tubo.offsetWidth;
    tubo.classList.add('fluyendo');
    setTimeout(function () { tubo.classList.remove('fluyendo'); }, 2200);
  }

  function aviso(tipo, msg) {
    var a = document.createElement('div');
    a.className = 'toast toast-' + tipo; a.setAttribute('role', 'status'); a.textContent = msg;
    document.body.appendChild(a);
    setTimeout(function () { a.classList.add('saliendo'); }, 3200);
    setTimeout(function () { a.remove(); }, 3800);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (ocupado || !validar()) { inp.focus(); return; }
    ocupado = true; btn.disabled = true; form.classList.add('enviando');
    fetch('api/transferir.php', { method: 'POST', body: new FormData(form), credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { throw new Error('Respuesta inválida del servidor'); }); })
      .then(function (d) {
        if (!d.ok) { aviso('error', d.mensaje); return; }
        animarTubo(d.origen, d.destino, d.litros);
        setTimeout(function () {
          d.cisternas.forEach(pintarCisterna);
          pintarTotales(d.cisternas, d.alertas, d.hora);
        }, 350);
        var li = document.createElement('li');
        li.className = 'nueva';
        li.innerHTML = '<b></b> <span></span> <small></small>';
        li.querySelector('b').textContent = fmt(d.litros) + ' L';
        li.querySelector('span').textContent = nombreTexto(d.origen) + ' → ' + nombreTexto(d.destino);
        li.querySelector('small').textContent = d.hora + ' · ' + d.usuario;
        lista.prepend(li);
        while (lista.children.length > 3) lista.lastElementChild.remove();
        aviso('ok', d.mensaje + ' Guardado en la base de datos.');
        inp.value = '';
      })
      .catch(function (err) { aviso('error', 'No se pudo conectar: ' + err.message); })
      .then(function () {
        ocupado = false; form.classList.remove('enviando');
        setTimeout(validar, 400); inp.focus();
      });
  });

  validar();
})();
