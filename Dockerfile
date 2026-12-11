# Gota-Cero · Imagen para Render (PHP 8.3 + Apache)
FROM php:8.3-apache

# Extensiones de PHP: PDO MySQL (base de datos) y OPcache (rendimiento)
RUN docker-php-ext-install pdo_mysql opcache \
 && a2enmod rewrite headers remoteip \
 && apt-get update && apt-get install -y --no-install-recommends ca-certificates \
 && rm -rf /var/lib/apt/lists/*

# Configuración de PHP y Apache
COPY docker/php.ini       /usr/local/etc/php/conf.d/zz-gota-cero.ini
COPY docker/ports.conf    /etc/apache2/ports.conf
COPY docker/apache.conf   /etc/apache2/sites-available/000-default.conf
COPY docker/mpm_prefork.conf /etc/apache2/mods-available/mpm_prefork.conf
COPY docker/entrypoint.sh /usr/local/bin/gota-entrypoint

# Código de la aplicación
# (si assets/vendor/chart.umd.min.js no está en el repositorio, se descarga Chart.js 4.4.1 de jsDelivr)
COPY . /var/www/html/
RUN sed -i 's/\r$//' /usr/local/bin/gota-entrypoint \
 && chmod +x /usr/local/bin/gota-entrypoint \
 && rm -rf /var/www/html/docker /var/www/html/docs /var/www/html/tests \
 && mkdir -p /var/www/html/uploads/fugas /var/www/html/respaldos /var/www/html/assets/vendor \
 && if [ ! -s /var/www/html/assets/vendor/chart.umd.min.js ]; then \
      curl -fsSL https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.js \
        -o /var/www/html/assets/vendor/chart.umd.min.js; \
    fi \
 && chown -R www-data:www-data /var/www/html/uploads /var/www/html/respaldos

# Render indica el puerto en la variable PORT (10000 por defecto)
ENV PORT=10000 \
    APP_ENV=production \
    APACHE_MAX_WORKERS=12
EXPOSE 10000

ENTRYPOINT ["gota-entrypoint"]
CMD ["apache2-foreground"]
