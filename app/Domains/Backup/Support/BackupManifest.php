<?php

namespace App\Domains\Backup\Support;

use RuntimeException;

final class BackupManifest
{
    public const FILE = 'manifest.json';
    public const DATABASE_FILE = 'database.sql';

    public static function build(array $data): string
    {
        $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

        if ($json === false) {
            throw new RuntimeException('Unable to encode the backup manifest.');
        }

        return $json;
    }

    public static function parse(string $json): array
    {
        $data = json_decode($json, true);

        if (! is_array($data)) {
            throw new RuntimeException('Backup manifest is not valid JSON.');
        }

        if (($data['format'] ?? null) !== config('backup.format_version', 1)) {
            throw new RuntimeException('Backup manifest format is not supported.');
        }

        if (! is_array($data['database']['tables'] ?? null)) {
            throw new RuntimeException('Backup manifest is missing database table metadata.');
        }

        if (! is_array($data['files'] ?? null)) {
            throw new RuntimeException('Backup manifest is missing the file list.');
        }

        foreach ($data['files'] as $index => $entry) {
            if (! is_array($entry)
                || ! is_string($entry['path'] ?? null)
                || ! is_string($entry['sha256'] ?? null)
                || ! preg_match('/^[a-f0-9]{64}$/i', $entry['sha256'])) {
                throw new RuntimeException('Backup manifest contains an invalid file entry.');
            }

            $data['files'][$index]['path'] = self::safePath($entry['path']);
        }

        foreach (array_keys($data['database']['tables']) as $table) {
            if (! is_string($table) || ! preg_match('/^[A-Za-z0-9_]+$/', $table)) {
                throw new RuntimeException('Backup manifest contains an invalid table name.');
            }
        }

        return $data;
    }

    /**
     * A relative path that cannot escape the restore workspace.
     *
     * Rejects absolute paths, drive letters, empty/dot segments and backslashes
     * normalized to separators.
     */
    public static function safePath(string $path): string
    {
        $normalized = str_replace('\\', '/', $path);

        if ($normalized === '' || str_contains($normalized, "\0")) {
            throw new RuntimeException('Backup path is empty or malformed.');
        }

        if (str_starts_with($normalized, '/') || preg_match('/^[A-Za-z]:/', $normalized)) {
            throw new RuntimeException('Backup path must be relative.');
        }

        foreach (explode('/', $normalized) as $segment) {
            if ($segment === '' || $segment === '.' || $segment === '..') {
                throw new RuntimeException('Backup path contains an unsafe segment.');
            }
        }

        return $normalized;
    }
}
