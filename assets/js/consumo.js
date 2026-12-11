/* Gota-Cero · Registrar consumo: cálculo en vivo y vista de la cisterna */
(function () {
  'use strict';
  var ini = document.getElementById('ini'), fin = document.getElementById('fin');
  var out = document.getElementById('calcLitros'), nota = document.getElementById('calcNota');
  var calc = document.getElementById('calc'), mini = document.getElementById('miniTanque');
  var cap = document.getElementById('miniCap');
  var radios = document.querySelectorAll('input[name="id_cisterna"][data-cap]');

  function actual() {
    var r = document.querySelector('input[name="id_cisterna"][data-cap]:checked');
    return r ? { cap: +r.dataset.cap, nivel: +r.dataset.nivel } : { cap: 1, nivel: 0 };
  }

  function pintar() {
    if (!ini) return;
    var c = actual();
    ini.max = fin.max = c.cap;
    var a = ini.value === '' ? null : +ini.value, b = fin.value === '' ? null : +fin.value;
    mini.style.setProperty('--ini', a === null ? 0 : Math.min(100, a / c.cap * 100));
    mini.style.setProperty('--fin', b === null ? 0 : Math.min(100, b / c.cap * 100));
    cap.textContent = 'Capacidad ' + c.cap.toLocaleString('en-US') + ' L';
    calc.classList.remove('error', 'listo');
    if (a === null || b === null) { out.textContent = '0'; nota.textContent = 'Ingresa ambas lecturas'; return; }
    if (a > c.cap || b > c.cap) { calc.classList.add('error'); out.textContent = '—'; nota.textContent = 'Supera la capacidad de la cisterna'; return; }
    if (b > a) { calc.classList.add('error'); out.textContent = '—'; nota.textContent = 'La final no puede ser mayor que la inicial'; return; }
    var l = a - b;
    calc.classList.add('listo');
    out.textContent = l.toLocaleString('en-US');
    nota.textContent = (l / c.cap * 100).toFixed(1) + '% de la capacidad · ' + (l / 1200).toFixed(2) + ' L por alumno';
  }

  radios.forEach(function (r) {
    r.addEventListener('change', function () { ini.value = actual().nivel; fin.value = ''; pintar(); });
  });
  if (ini) {
    if (ini.value === '') ini.value = actual().nivel;
    ini.addEventListener('input', pintar);
    fin.addEventListener('input', pintar);
    pintar();
  }

  // Costo estimado del llenado
  var lt = document.getElementById('litrosToma'), costo = document.getElementById('costoToma'), dest = document.getElementById('destino');
  function costoFn() {
    var t = parseFloat(costo.dataset.tarifa) || 0, v = +lt.value || 0;
    costo.textContent = '$' + (v / 1000 * t).toFixed(2);
    var libre = +dest.selectedOptions[0].dataset.libre;
    lt.max = libre;
  }
  if (lt) { lt.addEventListener('input', costoFn); dest.addEventListener('change', costoFn); costoFn(); }

  // Pestañas del historial
  document.querySelectorAll('[data-tab]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-tab]').forEach(function (x) {
        x.setAttribute('aria-selected', String(x === b));
        document.getElementById(x.dataset.tab).hidden = x !== b;
      });
    });
  });
})();

/* Anima el cambio de nivel recién registrado: del nivel anterior al nuevo */
(function () {
  document.querySelectorAll('.nivel-vivo.con-cambio').forEach(function (el) {
    setTimeout(function () { el.style.setProperty('--pct', el.dataset.pctFinal); }, 500);
  });
})();
