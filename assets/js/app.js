/* Gota-Cero · comportamiento común */
(function () {
  'use strict';
  var reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Burbujas que suben por el fondo
  var cont = document.getElementById('burbujas');
  if (cont && !reducir) {
    for (var i = 0; i < 26; i++) {
      var b = document.createElement('span');
      var t = 6 + Math.random() * 22;
      b.style.width = b.style.height = t + 'px';
      b.style.left = Math.random() * 100 + '%';
      b.style.animationDuration = 9 + Math.random() * 14 + 's';
      b.style.animationDelay = -Math.random() * 20 + 's';
      b.style.setProperty('--deriva', (Math.random() * 60 - 30) + 'px');
      cont.appendChild(b);
    }
  }

  // Fecha en el saludo
  var f = document.getElementById('fechaHoy');
  if (f) {
    var txt = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    f.textContent = txt.charAt(0).toUpperCase() + txt.slice(1);
  }

  // Panel de alertas (campana)
  var btn = document.getElementById('btnAlertas');
  var panel = document.getElementById('panelAlertas');
  if (btn && panel) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      panel.hidden = !panel.hidden;
      btn.setAttribute('aria-expanded', String(!panel.hidden));
    });
    document.addEventListener('click', function (e) {
      if (!panel.hidden && !panel.contains(e.target)) { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    });
  }

  // Menú lateral en tableta
  var bm = document.getElementById('btnMenu');
  var lat = document.getElementById('lateral');
  if (bm && lat) bm.addEventListener('click', function () { lat.classList.toggle('abierto'); });

  // Modales
  document.querySelectorAll('[data-cerrar-modal]').forEach(function (b) {
    b.addEventListener('click', function () { b.closest('.modal').remove(); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') document.querySelectorAll('.modal').forEach(function (m) { m.remove(); });
  });

  // Contadores animados
  document.querySelectorAll('[data-contar]').forEach(function (el) {
    var fin = parseInt(el.getAttribute('data-contar'), 10) || 0;
    if (reducir) return;
    var ini = performance.now(), dur = 1400;
    (function paso(t) {
      var p = Math.min(1, (t - ini) / dur);
      var v = Math.round(fin * (1 - Math.pow(1 - p, 3)));
      el.textContent = v.toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(paso);
    })(ini);
  });

  // Ocultar avisos después de unos segundos
  setTimeout(function () {
    document.querySelectorAll('.aviso-ok').forEach(function (a) { a.classList.add('saliendo'); });
  }, 6000);
})();
