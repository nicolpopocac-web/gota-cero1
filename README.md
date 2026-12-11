# Gota-Cero · Monitoreo y reducción del consumo de agua (CBTis 166)

Aplicación web en **PHP + MySQL (XAMPP)**.

## Carpetas
| Carpeta | Contenido |
|---|---|
| `app/` | La aplicación: páginas PHP, API, estilos, JavaScript, configuración y script de la base de datos |
| `documentacion/` | Los 6 PDF (técnica, instalación, usuario y reportes de pruebas), capturas, fuentes y pruebas automatizadas (`pruebas/`) |
| `docker/`, `Dockerfile`, `render.yaml` | Publicación en Render (Render exige que estén en la raíz) |

## Cómo abrirla
1. Copia la carpeta `app` a `C:\xampp\htdocs\` y cámbiale el nombre a `gota-cero`.
2. En el XAMPP Control Panel presiona **Start** en **Apache** y **MySQL**.
3. Abre `http://localhost/gota-cero/`. La primera vez se crea sola la base de datos `gota_cero`
   (también puedes importarla a mano con phpMyAdmin: `app/database/gota_cero.sql`).

## 3 tipos de usuario

| Tipo | Correo | Contraseña |
|---|---|---|
| Administrador | admin@gotacero.mx | Admin2026! |
| Docente | docente@gotacero.mx | Docente2026! |
| Alumno | alumno@gotacero.mx | Alumno2026! |

| Función | Administrador | Docente | Alumno |
|---|:-:|:-:|:-:|
| Ver cuadro de mando y gráficas | ✓ | ✓ | ✓ |
| Reportar fugas con fotografía | ✓ | ✓ | ✓ |
| Consultar recomendaciones | ✓ | ✓ | ✓ |
| Registrar consumo y llenados | ✓ | ✓ | — |
| Transferir agua entre cisternas | ✓ | ✓ | — |
| Cambiar estado de fugas | ✓ | ✓ | — |
| Agregar recomendaciones | ✓ | ✓ | — |
| Usuarios, capacidades y parámetros | ✓ | — | — |

El menú cambia según el tipo de usuario y las pantallas sin permiso están bloqueadas también en el servidor.

## Contraseñas cifradas
Las contraseñas se guardan con `password_hash()` (bcrypt) y se verifican con `password_verify()`.
En **Administración → Usuarios** se ve la contraseña guardada (por ejemplo `$2y$10$Vh3SBhRD…`): nadie puede leer la original, solo restablecerla.

## Pantallas
- **Cuadro de mando:** las 2 cisternas animadas (6,500 L y 4,500 L), transferencia entre cisternas por teclado,
  consumo del día/mes, **consumo por persona** (alumnos, docentes, administrativos), tomas de agua, fugas, alertas, gráficas
  y una recomendación según tu tipo de usuario.
- **Registrar consumo:** fecha, cisterna, lectura inicial/final, consumo calculado y observaciones. Arriba se ve
  **cómo cambia el nivel** (Nivel nuevo = anterior − consumo + llenado ± transferencia) con animación del antes → después,
  y el historial **Movimientos de nivel** (antes, cambio, después). También se registra el **llenado desde las tomas**
  y la **lectura de nivel** medida directamente en la cisterna.
- **Reportar fugas:** ubicación, tipo, descripción, fotografía y prioridad; folio `GC-0000`, seguimiento y filtro *Mis reportes*.
- **Recomendaciones:** recomendaciones automáticas con los datos de hoy y un catálogo por categoría y por tipo de usuario.
- **Administración** (solo administrador): usuarios y permisos, **capacidades de las cisternas**, población
  (1,200 alumnos y 120 trabajadores: 70 docentes + 50 administrativos), alertas, tarifa, meta del mes, bitácora y
  **respaldos**: botón para descargar un respaldo `.sql` y un respaldo automático semanal en la carpeta `respaldos/`
  (se restaura en phpMyAdmin → Importar).

## Base de datos `gota_cero`
`usuario`, `cisterna`, `toma_agua`, `abastecimiento`, `lectura`, `consumo`, `transferencia`, `fuga`,
`mantenimiento`, `recomendacion`, `meta`, `configuracion`, `bitacora`, `intento_login`.

## Publicar en internet (Render)
El proyecto incluye `Dockerfile`, `docker/`, `render.yaml` y `app/health.php`. El contenedor publica solo
la carpeta `app/`. Resumen (detalle en `documentacion/02_Manual_de_instalacion.pdf`):
1. Crea una base MySQL gratuita en Aiven y copia host, puerto, usuario, contraseña y certificado CA.
2. Sube esta carpeta a un repositorio de GitHub (sin contraseñas).
3. En Render: **New → Blueprint** → elige el repositorio y llena `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`,
   `DB_PASS` y `DB_SSL_CA_PEM`. Las tablas se crean solas en la primera visita.
4. Cambia las contraseñas de las cuentas de ejemplo antes de compartir la dirección.

## Documentación y pruebas
- `documentacion/`: documentación técnica, manuales de instalación y de usuario, y reportes de pruebas (PDF).
  Se regeneran con `node documentacion/herramientas/generar.mjs`.
- `documentacion/pruebas/`: pruebas funcionales (70), de seguridad (36) y de estrés (8 escenarios), con Node.js 18+:
  `node documentacion/pruebas/funcionales.mjs http://localhost/gota-cero`.
