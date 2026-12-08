# cPanel production deployment and optimization

This is the supported baseline for an ordinary single-server cPanel installation. Redis, Octane, RoadRunner, Swoole and persistent queue workers are optional, not requirements.

## 1. Hosting requirements

- PHP 8.3 or newer (PHP 8.4 recommended).
- MySQL 8+ or MariaDB with PDO MySQL.
- PHP extensions: dom, fileinfo, filter, gd, hash, iconv, json, libxml, openssl, pcre, pdo_mysql, session, simplexml, tokenizer, xml, xmlreader, xmlwriter, zip and zlib.
- Writable `storage/` and `bootstrap/cache/`.
- Composer and Node are needed only during deployment/build; the built `public/build` assets can be uploaded.

`proc_open` is used by backup export/restore. If the host disables it, backups that shell out to `mysqldump`/`mysql` will not run; everything else is unaffected.

## 2. Build and upload

On a build machine or in the cPanel terminal:

```bash
composer install --no-dev --optimize-autoloader
npm ci
npm run build
```

Upload the application, or deploy with Git. `public/build` must contain the manifest and the built assets.

## 3. Production `.env`

```dotenv
APP_ENV=production
APP_DEBUG=false
LOG_LEVEL=warning
```

Keep `APP_KEY` intact and unique to the installation.

Cache, session and queue drivers are deployment choices:

- Single cPanel server: `CACHE_STORE=file` and `SESSION_DRIVER=file` are the simplest defaults. Benchmark against the existing database drivers before changing a live installation.
- Redis is optional when the host provides it.
- `QUEUE_CONNECTION=database` is fine, but jobs only run if cron runs a worker. Critical checkout work must never depend on that worker.

## 4. Database and files

```bash
php artisan migrate --force
php artisan storage:link
```

Take a database backup before migrations. Do not run destructive commands against a production database.

## 5. Laravel production caches

After the code and `.env` are final:

```bash
php artisan optimize
```

This caches configuration, routes, events and compiled views. Clear and rebuild after every deployment:

```bash
php artisan optimize:clear
php artisan optimize
```

If a deployment changes configuration, routes or views and the cache is not rebuilt, the old cache can mask the change.

## 6. OPcache

The CLI PHP may not show OPcache even when PHP-FPM has it. Verify under the web runtime, not with `php -v` in the terminal.

Options on cPanel hosts:

- MultiPHP INI Editor, if the host exposes `opcache.enable`.
- A temporary `phpinfo()` page served through the site, then delete it.
- A small temporary route or script that calls `ini_get('opcache.enable')` and `opcache_get_status(false)`, then remove it.

Recommended OPcache settings where the host allows them:

```ini
opcache.enable=1
opcache.memory_consumption=128
opcache.max_accelerated_files=20000
opcache.validate_timestamps=1
opcache.revalidate_freq=2
```

If the host does not expose OPcache controls, ask the provider. Invenos does not require OPcache to function, but it is one of the largest and cheapest PHP improvements.

## 7. Scheduler and queue

cPanel cron can run the scheduler once a minute:

```cron
* * * * * cd /home/USER/path-to-invenos && php artisan schedule:run >> /dev/null 2>&1
```

If background jobs are used, run a short-lived worker rather than a persistent VPS worker:

```cron
* * * * * cd /home/USER/path-to-invenos && php artisan queue:work --stop-when-empty --tries=1 --timeout=120 >> /dev/null 2>&1
```

Never make sale creation, stock deduction or payment recording depend on this cron.

## 8. Static assets

Vite fingerprints files, so assets under `/build/` can be cached for a long time. If Apache serves them directly, add a cache policy similar to:

```apache
<IfModule mod_headers.c>
    <FilesMatch "\.(js|css|woff2|woff|ttf|svg|png|jpg|jpeg|webp)$">
        Header set Cache-Control "public, max-age=31536000, immutable"
    </FilesMatch>
</IfModule>
```

Enable gzip or Brotli in Apache or through a CDN. Never cache authenticated HTML or Inertia JSON responses publicly.

## 9. What cPanel cannot guarantee

- Browser printer settings (copies, duplex, tray, colour) are outside the application.
- `@page { size: 80mm auto }` support varies by browser and driver.
- Shared hosting may restrict OPcache, `proc_open`, cron, PHP workers or disk I/O.
- Persistent queue workers are not a shared-hosting assumption.
