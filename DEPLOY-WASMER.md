# Deploy to Wasmer Edge

Invenos runs on Wasmer Edge as a PHP 8.3 application, with a managed MySQL
database and a volume for the files that cannot live in the database.

## How it fits together

| Piece | Where it comes from |
|---|---|
| Build recipe | `Anybuild` in the repository root, read by the Wasmer dashboard |
| PHP runtime | PHP 8.3.29, installed by the recipe |
| Application code | Built from the repository on every push |
| Database | A managed MySQL instance, provisioned on the first deployment |
| Files | A volume mounted at `/data`; Laravel's `storage/` tree lives at `/data/storage` |
| Configuration | Environment variables on the app; secrets via the dashboard or `wasmer app secrets` |

Edge terminates TLS and forwards the request over plain HTTP, so the
application is configured to trust the forwarding headers.

## One-time setup

### 1. Fill in `app.yaml`

Edit `app.yaml` in the repository root:

- `owner:` — your Wasmer username (`rohanraj-singh`)
- `name:` — the app name; this becomes `https://<name>.wasmer.app`
- `APP_URL` in the `env:` block — set it to that same URL

### 2. Create the app from GitHub

In the Wasmer dashboard, choose **Importing from Github**, select
`rohanraj-singh/invenos-backend`, branch `master`, and use these settings:

**Build Settings**

| Setting | Value |
|---|---|
| Framework | Laravel |
| Language | PHP |
| PHP version | 8.3.29 |
| Node version | 24 |
| npm version | 11 |
| Package manager | npm |
| Document root / public dir | `public` |
| Composer | enabled |

These are the defaults in `Anybuild`, so the dashboard should pre-fill them.
If it asks for a start command, use:

```
php -S 0.0.0.0:8080 -t public
```

**Enable Database**: on. Engine **MySQL**.

**Environment variables**: add the ones from the table below.

### 3. Set the secrets

The application key encrypts cookies and sessions. It must be the same on every
deployment, or every user is logged out on each release.

```bash
php artisan key:generate --show
wasmer app secrets create APP_KEY "<the generated value>"
```

Or paste it into the dashboard's environment variables.

### 4. Deploy (CLI)

The dashboard's GitHub builder currently runs Anybuild 0.34.0, whose PHP
install step calls a `mise` backend that no longer exists. Deploy the registry
package instead — it is assembled locally and skips that builder entirely:

```bash
wasmer login
php wasmer-build.php        # stages .wasmer/app
wasmer deploy --dir .wasmer/app --publish-package --non-interactive
```

The manifest is `wasmer.toml`; PHP comes from the registry (`php/php`), and
`php.ini` is loaded through `PHPRC`. The first deployment provisions the
MySQL database, creates the volume and runs `after_deploy` (the migrations).

Once Wasmer's dashboard builder is updated to Anybuild 0.35.0+, the GitHub
import flow (which reads `Anybuild`) works again as the push-to-deploy path.

### 5. Confirm

```bash
wasmer app info
wasmer app database list --with-password
```

The database password is injected into the app automatically; you only need it
to connect from your own machine.

## Everyday deployments

Rebuild the assets, re-stage, and redeploy:

```bash
npm run build
php wasmer-build.php
wasmer deploy --dir .wasmer/app --publish-package --non-interactive
```

The migrations run through the package's `after_deploy` command. The staging
script refuses to continue if `public/build/manifest.json` is missing, and it
checks that `.env`, `public/hot` and the `public/storage` symlink are not in
the staged tree.

## First run

The installation starts empty. Open the app and complete the setup at
`/setup`: it creates the first organization, company and user.

## Environment reference

| Variable | Value | Notes |
|---|---|---|
| `APP_ENV` | `production` | |
| `APP_DEBUG` | `false` | |
| `APP_URL` | `https://invenos.wasmer.app` | Must match the real URL |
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

## Backups

The application schedules `backup:run` every minute. On the edge there is no
cron daemon, so add a scheduled job to `app.yaml`:

```yaml
jobs:
  - name: backup
    trigger: "*/5 * * * *"
    timeout: 10m
    action:
      execute:
        command: php
        cli_args: ["/app/artisan", "backup:run", "--scheduled"]
```

## How the deployment was adapted

**`config/database.php`** — `Pdo\Mysql` is a PHP 8.4 class and the platform
runs 8.3, so the config uses the global `PDO::MYSQL_ATTR_SSL_CA` instead. The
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

**`Anybuild`** — the build recipe. It runs `composer install` and `npm run
build`, creates the storage tree, and runs the migrations after each
deployment. It deliberately does **not** run `config:cache`: the cache is built
at build time, so it would bake in build-time values and ignore the runtime
secrets (`APP_KEY`, `DB_*`).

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
