<?php

namespace Tests\Unit\Stitching;

use App\Domains\Stitching\GarmentCatalog;
use PHPUnit\Framework\TestCase;

class GarmentCatalogTest extends TestCase
{
    public function test_all_25_templates_are_registered(): void
    {
        $templates = GarmentCatalog::all();

        $this->assertCount(25, $templates);
        $this->assertSame(GarmentCatalog::keys(), array_keys($templates));
    }

    public function test_template_keys_are_unique_and_stable(): void
    {
        $keys = GarmentCatalog::keys();

        $this->assertSame($keys, array_values(array_unique($keys)));

        foreach ($keys as $key) {
            $this->assertMatchesRegularExpression('/^[a-z][a-z0-9_]*$/', $key);
        }
    }

    public function test_every_template_has_a_name_category_unit_and_fields(): void
    {
        foreach (GarmentCatalog::all() as $template) {
            $this->assertNotSame('', $template['name'], $template['key']);
            $this->assertArrayHasKey($template['category'], GarmentCatalog::categories(), $template['key']);
            $this->assertSame('in', $template['unit'], $template['key']);
            $this->assertNotEmpty($template['fields'], $template['key']);
        }
    }

    public function test_every_field_has_a_valid_code_label_type_and_is_initially_optional(): void
    {
        foreach (GarmentCatalog::all() as $template) {
            $codes = array_column($template['fields'], 'code');

            $this->assertSame($codes, array_values(array_unique($codes)), "Duplicate field in {$template['key']}");

            foreach ($template['fields'] as $field) {
                $this->assertMatchesRegularExpression('/^[a-z][a-z0-9_]*$/', $field['code']);
                $this->assertNotSame('', $field['label']);
                $this->assertSame('number', $field['type']);
                $this->assertFalse($field['required']);
            }
        }
    }

    public function test_a_shared_field_code_always_means_the_same_measurement(): void
    {
        $labels = [];

        foreach (GarmentCatalog::all() as $template) {
            foreach ($template['fields'] as $field) {
                if (array_key_exists($field['code'], $labels)) {
                    $this->assertSame($labels[$field['code']], $field['label'], $field['code']);
                }

                $labels[$field['code']] = $field['label'];
            }
        }
    }

    public function test_garment_specific_measurements_are_not_folded_into_generic_ones(): void
    {
        $saree = GarmentCatalog::find('saree_with_blouse');
        $lehenga = GarmentCatalog::find('lehenga_with_choli');
        $sareeCodes = array_column($saree['fields'], 'code');
        $lehengaCodes = array_column($lehenga['fields'], 'code');

        $this->assertContains('blouse_bust', $sareeCodes);
        $this->assertContains('saree_length', $sareeCodes);
        $this->assertContains('lehenga_length', $lehengaCodes);
        $this->assertContains('choli_bust', $lehengaCodes);
        $this->assertNotContains('bust', $lehengaCodes);
    }

    public function test_unknown_template_resolves_to_null(): void
    {
        $this->assertNull(GarmentCatalog::find('not_a_garment'));
    }
}
