<?php

namespace App\Support;

use Illuminate\Filesystem\Filesystem;

/**
 * Prepares the writable directories the application needs at runtime.
 *
 * A packaged deployment starts from an empty filesystem: the storage tree is
 * a volume mount that has never held a Laravel installation, and the
 * directories inside it do not exist yet. Blade needs somewhere to compile
 * views, dompdf needs a writable font cache, the loggers need a log
 * directory, and the disks need their roots.
 *
 * Creating them here is idempotent and cheap: the directories are checked
 * once per process, and an existing directory is left untouched.
 */
class StorageDirectory
{
    /**
     * The directories that must exist for the application to function.
     *
     * @var list<string>
     */
    public const DIRECTORIES = [
        'app/private',
        'app/public',
        'app/public/logos',
        'app/prescriptions',
        'app/backups',
        'app/tmp/backups',
        'framework/cache/data',
        'framework/sessions',
        'framework/testing',
        'framework/views',
        'fonts',
        'logs',
    ];

    public function __construct(private readonly Filesystem $files) {}

    /**
     * Create every missing directory under the application's storage path.
     */
    public function ensureExists(): void
    {
        foreach (self::DIRECTORIES as $directory) {
            $path = storage_path($directory);

            if (! is_dir($path)) {
                $this->files->ensureDirectoryExists($path);
            }
        }
    }
}
