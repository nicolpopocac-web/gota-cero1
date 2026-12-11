  </main>
</div>

<nav class="nav-movil">
  <?php foreach ($menu as $clave => [$url, $txt, $ico, , $corto]): ?>
    <a href="<?= $url ?>" class="<?= ($pagina ?? '') === $clave ? 'activo' : '' ?>"><?= icono($ico, 22) ?><span><?= $corto ?></span></a>
  <?php endforeach; ?>
  <a href="logout.php"><?= icono('salir', 22) ?><span>Salir</span></a>
</nav>

<?php if (!empty($usaGraficas)): ?>
<script src="assets/vendor/chart.umd.min.js"></script>
<?php endif; ?>
<script src="assets/js/app.js"></script>
<?php foreach ((array)($scriptPagina ?? []) as $js): ?>
<script src="assets/js/<?= e($js) ?>"></script>
<?php endforeach; ?>
</body>
</html>
