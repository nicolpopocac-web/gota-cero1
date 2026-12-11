/* Gota-Cero · Reportar fuga: vista previa de la fotografía */
(function () {
  'use strict';
  var input = document.getElementById('inputFoto'), img = document.getElementById('vistaFoto'), zona = document.getElementById('zonaFoto');
  if (!input) return;
  function mostrar(file) {
    if (!file || !/^image\//.test(file.type)) return;
    if (file.size > 5 * 1024 * 1024) { alert('La fotografía debe pesar menos de 5 MB.'); input.value = ''; return; }
    var r = new FileReader();
    r.onload = function () { img.src = r.result; img.hidden = false; zona.classList.add('con-foto'); };
    r.readAsDataURL(file);
  }
  input.addEventListener('change', function () { mostrar(input.files[0]); });
  ['dragenter', 'dragover'].forEach(function (ev) { zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.add('arrastrando'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { zona.addEventListener(ev, function () { zona.classList.remove('arrastrando'); }); });
  zona.addEventListener('drop', function (e) {
    e.preventDefault();
    if (e.dataTransfer.files.length) { input.files = e.dataTransfer.files; mostrar(e.dataTransfer.files[0]); }
  });
})();
