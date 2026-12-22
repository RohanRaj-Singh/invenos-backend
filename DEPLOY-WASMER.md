# Deploy to Wasmer Edge

Invenos runs on Wasmer Edge as a PHP 8.3 application served by the platform's
managed PHP package, with a managed MySQL database and a volume for files.

## How it fits together

| Piece | Where it comes from |
|---|---|
| PHP runtime | Wasmer's `php/php` package, version 8.3.403 (the only one published) |
| Application code | The package built by `php wasmer-build.php` and published to the registry |
| Database | A managed MySQL instance, provisioned on the first deployment |
| Files | A volume mounted at `/data`; Laravel's `storage/` tree lives at `/data/storage` |
| Configuration | Environment variables on the app; secrets via `wasmer app secrets` |

Edge terminates TLS and forwards the request over plain HTTP, so the
application is configured to trust the forwarding headers.

## Prerequisites

- [Wasmer CLI](https://docs.wasmer.io/install) 7.x, logged in (`wasmer login`)
- PHP 8.3+ and Composer on the machine building the package
- Node.js 20+ to rebuild the front-end assets

## One-time setup

### 1. Fill in the app configuration

Edit `app.yaml`:

- `owner:` — your Wasmer username or organization
- `name:` — the app name; this becomes `https://<name>.wasmer.app`
- `APP_URL` in the `env:` block — set it to that same URL

### 2. Set the secrets

The application key encrypts cookies and sessions. It must be the same on every
deployment, or every user is logged out on each release.

```bash
php artisan key:generate --show
wasmer app secrets create APP_KEY "<the generated value>"
```

### 3. Build and publish the package

```bash
npm run build          # the compiled assets are committed and must be current
php wasmer-build.php   # stages .wasmer/app and verifies it
```

The build script refuses to continue if `public/build/manifest.json` is
missing, and it checks that `.env`, `public/hot` and the `public/storage`
symlink are not in the staged tree.

Publish it:

```bash
wasmer publish .wasmer/app
```

Use `--dry-run` first if you want to validate the manifest without uploading.

### 4. Deploy

```bash
wasmer deploy
```

The first deployment provisions the MySQL database, creates the volume and
runs the migrations (the `pre-deployment` job in `app.yaml`).

### 5. Confirm

```bash
wasmer app info
wasmer app database list --with-password
```

The database password is injected into the app automatically; you only need it
to connect from your own machine.

## Everyday deployments

```bash
npm run build
php wasmer-build.php
wasmer publish .wasmer/app
wasmer deploy
```

## First run

The installation starts empty. Open the app and complete the setup at
`/setup`: it creates the first organization, company and user.

## Environment reference

| Variable | Value | Notes |
|---|---|---|
| `APP_ENV` | `production` | |
| `APP_DEBUG` | `false` | |
| `APP_URL` | `https://<app>.wasmer.app` | Must match the real URL |
| `APP_KEY` | *(secret)* | Stable across deployments |
| `LARAVEL_STORAGE_PATH` | `/data/storage` | Points Laravel's `storage_path()` at the volume |
| `DB_CONNECTION` | `mysql` | |
| `DB_HOST`, `DB_PORT` | *(injected)* | Set by the platform |
| `DB_NAME` | *(injected)* | Mapped to Laravel's `DB_DATABASE` in `config/database.php` |
| `DB_USERNAME`, `DB_PASSWORD` | *(injected)* | `DB_PASSWORD` is also stored as a secret |
| `SESSION_DRIVER` | `database` | Instances are scaled independently; file sessions would not be shared |
| `CACHE_STORE` | `database` | Same reason |
| `QUEUE_CONNECTION` | `database` | No queued jobs exist today, so no worker is needed |
| `SESSION_SECURE_COOKIE` | `true` | The edge serves HTTPS only |
| `FILESYSTEM_DISK` | `local` | |
| `BACKUP_DUMP_BINARY` | *(empty)* | The packaged runtime has no `mysqldump`; the application falls back to its own exporter |
| `SECURITY_HSTS_MAX_AGE` | `31536000` | Turn on once HTTPS is confirmed on the domain |
| `LOG_STACK` | `stderr` | Optional. Sends logs to the platform's log collector instead of a file |

## How the deployment was adapted

**`config/database.php`** — `Pdo\Mysql` is a PHP 8.4 class and the platform
runs 8.3, so the config used the global `PDO::MYSQL_ATTR_SSL_CA` instead. The
managed database presents a certificate from a private CA, so TLS stays on but
the chain check is skipped (`MYSQL_ATTR_SSL_VERIFY_SERVER_CERT=false`). The
database name is read from `DB_DATABASE` or, failing that, the platform's
`DB_NAME`.

**`config/filesystems.php`** — `public/storage` is a symlink, and a packaged
deployment has no symlinks. The `public` disk is now served by Laravel at
`/storage/{path}` instead, and the `local` disk (private: report shares and
import uploads) is no longer served. The URL contract is unchanged.

**`bootstrap/app.php`** — trusts the edge's forwarding headers, and creates the
writable directories the application needs on a freshly mounted volume.

**`app/Support/StorageDirectory.php`** — creates that directory tree once per
boot.

## Known limits

- **One request per instance.** PHP's built-in server is single-threaded, so
  the app runs with `scaling.mode: single_concurrency` and the edge scales
  instances instead. A large Excel export or PDF render occupies its instance
  for the duration.
- **Backups are slower.** There is no `mysqldump` binary in the packaged
  runtime, so the application uses its own chunked PHP exporter. The dump is
  larger and takes longer.
- **The volume is read-write-many** and instances are ephemeral. Everything
  that must survive lives in the database or on the volume — which is where
  logos, backups and shared reports are written.
- **The database lives in one region.** An app with a managed database must
  name exactly one region (`fr-roub1`).
