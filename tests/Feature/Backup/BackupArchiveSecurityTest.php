<?php

namespace Tests\Feature\Backup;

use App\Domains\Backup\Services\BackupVerifier;
use App\Domains\Backup\Support\BackupManifest;
use RuntimeException;
use Tests\TestCase;
use ZipArchive;

class BackupArchiveSecurityTest extends TestCase
{
    public function test_a_manifest_cannot_authorize_a_traversal_path(): void
    {
        $this->expectException(RuntimeException::class);

        BackupManifest::parse(json_encode([
            'format' => 1,
            'database' => ['tables' => ['users' => 1]],
            'files' => [
                ['path' => '../outside.txt', 'sha256' => str_repeat('a', 64)],
            ],
        ]));
    }

    public function test_an_archive_with_an_unexpected_entry_is_rejected(): void
    {
        $path = $this->archive([
            BackupManifest::FILE => json_encode([
                'format' => 1,
                'database' => ['tables' => ['users' => 1]],
                'files' => [],
            ]),
            BackupManifest::DATABASE_FILE => '-- dump',
            'files/unlisted.txt' => 'not in the manifest',
        ]);

        try {
            $this->expectException(RuntimeException::class);
            app(BackupVerifier::class)->inspectArchive($path);
        } finally {
            @unlink($path);
        }
    }

    public function test_a_valid_archive_still_passes(): void
    {
        $content = 'safe file';
        $path = $this->archive([
            BackupManifest::FILE => json_encode([
                'format' => 1,
                'database' => ['tables' => ['users' => 1]],
                'files' => [
                    ['path' => 'uploads/safe.txt', 'sha256' => hash('sha256', $content)],
                ],
            ]),
            BackupManifest::DATABASE_FILE => '-- dump',
            'files/uploads/safe.txt' => $content,
        ]);

        try {
            $result = app(BackupVerifier::class)->inspectArchive($path);
            $this->assertSame(1, $result['files']);
        } finally {
            @unlink($path);
        }
    }

    private function archive(array $entries): string
    {
        $path = sys_get_temp_dir().DIRECTORY_SEPARATOR.'invenos-security-'.uniqid().'.zip';
        $zip = new ZipArchive();

        if ($zip->open($path, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            $this->fail('Could not create the test archive.');
        }

        foreach ($entries as $name => $content) {
            $zip->addFromString($name, $content);
        }

        $zip->close();

        return $path;
    }
}
