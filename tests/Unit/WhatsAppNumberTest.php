<?php

namespace Tests\Unit;

use App\Domains\Sales\Support\WhatsAppNumber;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class WhatsAppNumberTest extends TestCase
{
    public static function validNumbers(): array
    {
        return [
            'local trunk' => ['03001234567', '923001234567'],
            'local with spaces' => ['0300 1234567', '923001234567'],
            'international plus' => ['+92 300 1234567', '923001234567'],
            'international 00 prefix' => ['0092 300 1234567', '923001234567'],
            'bare mobile' => ['3001234567', '923001234567'],
            'hyphens and brackets' => ['(0300) 123-4567', '923001234567'],
            'foreign number' => ['+44 7700 900123', '447700900123'],
            'foreign with 00' => ['0044 7700 900123', '447700900123'],
        ];
    }

    #[DataProvider('validNumbers')]
    public function test_it_normalizes_usable_numbers(string $input, string $expected): void
    {
        $this->assertSame($expected, WhatsAppNumber::normalize($input));
    }

    public static function unusableNumbers(): array
    {
        return [
            'null' => [null],
            'empty' => [''],
            'whitespace' => ['   '],
            'not available' => ['N/A'],
            'dashes only' => ['--'],
            'too short' => ['0300123'],
            'single repeated digit' => ['00000000000'],
        ];
    }

    #[DataProvider('unusableNumbers')]
    public function test_it_returns_null_for_unusable_values(?string $input): void
    {
        $this->assertNull(WhatsAppNumber::normalize($input));
    }

    public function test_chat_url_uses_the_number_when_available(): void
    {
        $url = WhatsAppNumber::chatUrl('0300 1234567', 'Invoice INV-1');

        $this->assertSame('https://wa.me/923001234567?text=Invoice%20INV-1', $url);
    }

    public function test_chat_url_falls_back_to_the_picker_when_no_number(): void
    {
        $this->assertNull(WhatsAppNumber::chatUrl('N/A', 'Invoice INV-1'));
    }
}
