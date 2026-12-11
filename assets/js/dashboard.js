/* Gota-Cero · gráficas del cuadro de mando (Chart.js local) */
(function () {
  'use strict';
  if (!window.Chart || !window.JCERO) return;
  var d = window.JCERO;
  var css = getComputedStyle(document.documentElement);
  var c = function (n) { return css.getPropertyValue(n).trim(); };
  var SERIE = [c('--serie-1'), c('--serie-2')];
  var tinta = c('--tinta-2'), rejilla = c('--rejilla');
  var fmt = function (v) { return Number(v).toLocaleString('en-US') + ' L'; };

  Chart.defaults.font.family = "'Nunito', system-ui, sans-serif";
  Chart.defaults.font.size = 12;
  Chart.defaults.color = tinta;

  var tooltip = {
    backgroundColor: 'rgba(37, 35, 84, .92)', padding: 10, cornerRadius: 10,
    titleFont: { weight: '800' }, bodyFont: { weight: '600' }, boxPadding: 4,
    callbacks: { label: function (x) { return ' ' + x.dataset.label + ': ' + fmt(x.parsed.y); } }
  };
  var ejes = {
    x: { stacked: true, grid: { display: false }, border: { display: false }, ticks: { maxRotation: 0, autoSkip: true, autoSkipPadding: 10 } },
    y: { stacked: true, beginAtZero: true, grid: { color: rejilla }, border: { display: false },
         ticks: { maxTicksLimit: 5, callback: function (v) { return v >= 1000 ? v / 1000 + 'k' : v; } } }
  };

  var e1 = document.getElementById('graficaDias');
  if (e1) {
    var sets = d.series.map(function (s, i) {
      return { type: 'bar', label: s.nombre, data: s.datos, backgroundColor: SERIE[i % SERIE.length],
               borderColor: c('--superficie'), borderWidth: { top: 2, left: 0, right: 0, bottom: 0 },
               borderRadius: i === d.series.length - 1 ? { topLeft: 4, topRight: 4 } : 0, borderSkipped: false,
               maxBarThickness: 22, stack: 'c' };
    });
    sets.push({ type: 'line', label: 'Promedio diario', data: d.dias.map(function () { return d.promedio; }),
                borderColor: tinta, borderWidth: 2, borderDash: [5, 5], pointRadius: 0, pointHoverRadius: 0, stack: 'p' });
    new Chart(e1, {
      data: { labels: d.dias, datasets: sets },
      options: {
        responsive: true, maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: { legend: { display: false }, tooltip: Object.assign({}, tooltip, {
          callbacks: {
            label: tooltip.callbacks.label,
            footer: function (items) {
              var t = items.filter(function (x) { return x.dataset.type === 'bar'; })
                           .reduce(function (a, x) { return a + x.parsed.y; }, 0);
              return 'Total: ' + fmt(t);
            }
          } }) },
        scales: { x: ejes.x, y: Object.assign({}, ejes.y, { stacked: true }) }
      }
    });
  }

  var e2 = document.getElementById('graficaMeses');
  if (e2) {
    new Chart(e2, {
      type: 'bar',
      data: { labels: d.meses, datasets: [{ label: 'Consumo', data: d.mesesDatos, backgroundColor: SERIE[0],
              hoverBackgroundColor: c('--serie-1-hover'), borderRadius: { topLeft: 4, topRight: 4 }, borderSkipped: false, maxBarThickness: 36 }] },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: tooltip },
        scales: { x: { grid: { display: false }, border: { display: false } },
                  y: { beginAtZero: true, grid: { color: rejilla }, border: { display: false },
                       ticks: { maxTicksLimit: 5, callback: function (v) { return v >= 1000 ? v / 1000 + 'k' : v; } } } }
      }
    });
  }
})();
