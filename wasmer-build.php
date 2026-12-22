<?php

/**
 * Stages the deployable tree for Wasmer Edge.
 *
 * The package that gets published is a self-contained copy of the
 * application: source, configuration, views, compiled assets and the
 * Composer vendor directory. This script produces that copy under
 * `.wasmer/app`, along with the package manifest.
 *
 * Why a staging step at all: the repository carries material that must not
 * ship — the local `.env`, the Vite dev-server marker, the test suite, the
 * front-end sources that only the build consumes. Copying a whitelist is
 * safer than deleting a blacklist, because a new file added to the
 * repository cannot leak into the package by accident.
 *
 * Usage:
 *   php wasmer-build.php            stage the package
 *   php wasmer-build.php --check    stage and verify, without publishing
 */
$root = __DIR__;
$stage = $root.'/.wasmer/app';

$options = array_filter($argv, fn ($arg) => str_starts_with($arg, '--'));
$checkOnly = in_array('--check', $options, true);

/**
 * Directories copied verbatim, relative to the repository root.
 */
$directories = [
    'app',
    'bootstrap',
    'config',
    'database',
    'public',
    'routes',
    'resources/views',
    'vendor',
];

/**
 * Individual files copied into the package root.
 */
$files = [
    'artisan',
    'composer.json',
    'composer.lock',
];

/**
 * Paths removed from the staged copy, relative to the package root.
 */
$excluded = [
    // The local environment carries development credentials and a debug
    // flag. The deployment receives its configuration from the platform.
    '.env',
    // A stale Vite dev-server marker makes the application believe a dev
    // server is running and look for assets on localhost.
    'public/hot',
    // The symlink is meaningless inside a package and its target is not
    // shipped. Laravel serves these files itself.
    'public/storage',
    // Local tooling and documentation that the application never reads.
    '.git',
    '.gitignore',
    '.commandcode',
    'graphify-out',
    'node_modules',
    'tests',
    'storage/framework/cache/data',
    'storage/framework/sessions',
    'storage/framework/views',
    'storage/logs',
    'storage/fonts',
    'storage/app/private',
    'storage/app/public/logos',
    'storage/app/prescriptions',
    'storage/app/backups',
    'storage/app/tmp',
];

/**
 * Copy a file or directory tree.
 */
function copyInto(string $source, string $destination): void
{
    if (is_file($source)) {
        if (! is_dir(dirname($destination))) {
            mkdir(dirname($destination), 0755, true);
        }

        copy($source, $destination);

        return;
    }

    if (! is_dir($source)) {
        return;
    }

    if (! is_dir($destination)) {
        mkdir($destination, 0755, true);
    }

    foreach (scandir($source) ?: [] as $entry) {
        if ($entry === '.' || $entry === '..') {
            continue;
        }

        copyInto($source.'/'.$entry, $destination.'/'.$entry);
    }
}

/**
 * Remove a path if it exists.
 */
function removePath(string $path): void
{
    if (is_link($path) || is_file($path)) {
        @unlink($path);

        return;
    }

    if (! is_dir($path)) {
        return;
    }

    foreach (scandir($path) ?: [] as $entry) {
        if ($entry === '.' || $entry === '..') {
            continue;
        }

        removePath($path.'/'.$entry);
    }

    @rmdir($path);
}

/**
 * Total size of a tree in bytes.
 */
function treeSize(string $path): int
{
    if (is_file($path)) {
        return filesize($path) ?: 0;
    }

    if (! is_dir($path)) {
        return 0;
    }

    $total = 0;

    foreach (scandir($path) ?: [] as $entry) {
        if ($entry === '.' || $entry === '..') {
            continue;
        }

        $total += treeSize($path.'/'.$entry);
    }

    return $total;
}

/**
 * Count the files in a tree.
 */
function treeCount(string $path): int
{
    if (is_file($path)) {
        return 1;
    }

    if (! is_dir($path)) {
        return 0;
    }

    $total = 0;

    foreach (scandir($path) ?: [] as $entry) {
        if ($entry === '.' || $entry === '..') {
            continue;
        }

        $total += treeCount($path.'/'.$entry);
    }

    return $total;
}

// Start from a clean stage so a removed file cannot survive a rebuild.
removePath($stage);
mkdir($stage, 0755, true);

foreach ($directories as $directory) {
    $source = $root.'/'.$directory;

    if (! is_dir($source)) {
        fwrite(STDERR, "skip (missing): {$directory}\n");

        continue;
    }

    copyInto($source, $stage.'/'.$directory);
}

foreach ($files as $file) {
    $source = $root.'/'.$file;

    if (! is_file($source)) {
        fwrite(STDERR, "skip (missing): {$file}\n");

        continue;
    }

    copyInto($source, $stage.'/'.$file);
}

// The package manifest and the PHP settings travel with the package.
copyInto($root.'/.wasmer/wasmer.toml', $stage.'/wasmer.toml');
copyInto($root.'/.wasmer/php.ini', $stage.'/php.ini');

// The manifest reads the README that ships with the package.
copyInto($root.'/README.md', $stage.'/README.md');

foreach ($excluded as $path) {
    removePath($stage.'/'.$path);
}

// The storage tree is created by the application on boot. The placeholders
// are still needed so the directory exists in the package.
foreach ([
    'storage/app/private',
    'storage/app/public/logos',
    'storage/app/prescriptions',
    'storage/app/backups',
    'storage/app/tmp/backups',
    'storage/framework/cache/data',
    'storage/framework/sessions',
    'storage/framework/testing',
    'storage/framework/views',
    'storage/fonts',
    'storage/logs',
] as $directory) {
    if (! is_dir($stage.'/'.$directory)) {
        mkdir($stage.'/'.$directory, 0755, true);
    }
}

// The compiled assets are the only front-end material the application
// needs at runtime. Without them every page renders without its scripts.
if (! is_file($stage.'/public/build/manifest.json')) {
    fwrite(STDERR, "\nERROR: public/build/manifest.json is missing.\n");
    fwrite(STDERR, "Run `npm run build` before staging the package.\n");

    exit(1);
}

// The package manifest is written with the version of the PHP runtime the
// platform provides.
$manifest = file_get_contents($root.'/.wasmer/wasmer.toml');
file_put_contents($stage.'/wasmer.toml', $manifest);

// Laravel discovers its packages at boot and writes the result to
// bootstrap/cache. Pre-computing that here keeps the boot from writing to
// a filesystem that may be read-only.
echo "\nPreparing the package...\n";

$descriptors = [1 => ['file', $root.'/.wasmer/build.log', 'w'], 2 => ['file', $root.'/.wasmer/build.log', 'a']];
$process = proc_open(
    PHP_BINARY.' '.escapeshellarg($stage.'/artisan').' package:discover --ansi',
    $descriptors,
    $pipes,
    $stage
);

if (is_resource($process)) {
    proc_close($process);
}

echo '  package:discover -> '.(is_file($stage.'/bootstrap/cache/packages.php') ? 'ok' : 'FAILED')."\n";

$size = treeSize($stage);
$count = treeCount($stage);

printf(
    "\nStaged %s (%s files, %.1f MB)\n  -> %s\n",
    $stage,
    number_format($count),
    $size / 1048576,
    str_replace($root.'/', '', $stage)
);

// The staged tree must not carry local configuration or the dev-server
// marker. Both change how the application behaves at runtime.
$mustNotShip = ['.env', 'public/hot', 'public/storage'];
$problems = [];

foreach ($mustNotShip as $path) {
    if (file_exists($stage.'/'.$path) || is_link($stage.'/'.$path)) {
        $problems[] = $path;
    }
}

if ($problems !== []) {
    fwrite(STDERR, "\nERROR: these must not ship: ".implode(', ', $problems)."\n");

    exit(1);
}

echo "\nVerified: no .env, no public/hot, no public/storage symlink.\n";

if ($checkOnly) {
    echo "\n--check only; nothing was published.\n";
}
