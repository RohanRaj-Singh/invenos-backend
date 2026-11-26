<?php

namespace App\Domains\Products\Services;

use App\Domains\Authorization\AuthorizationService;
use App\Models\Product;
use App\Models\ProductTemplate;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Publishes a company product to the organization catalog as a template.
 *
 * Publishing is a copy. It never links live to the product, and a template edit
 * never flows back. Duplicate detection prevents the catalog filling with
 * "Premium Cotton Suit", "… (2)", "… New": a likely match offers the existing
 * template instead of creating another one. Matches are never merged silently.
 */
class ProductPublishService
{
    public function __construct(private readonly ProductTemplateService $templates) {}

    /**
     * @return array{strong: ProductTemplate|null, candidates: array<int, array{template: ProductTemplate, reason: string}>}
     */
    public function findMatches(Product $product): array
    {
        $base = ProductTemplate::withoutGlobalScope('organization')
            ->where('organization_id', $product->organization_id)
            ->whereNull('deleted_at')
            ->where('is_active', true);

        $strong = null;

        if (! empty($product->barcode)) {
            $strong = (clone $base)->where('barcode', $product->barcode)->first();
        }

        if ($strong === null && ! empty($product->sku)) {
            $strong = (clone $base)->where('sku', $product->sku)->first();
        }

        if ($strong !== null) {
            return ['strong' => $strong, 'candidates' => []];
        }

        $normalizedName = $this->normalize($product->name);
        $categoryName = $this->normalize((string) $product->category?->name);
        $candidates = [];

        foreach ((clone $base)->get() as $template) {
            if ($this->normalize($template->name) !== $normalizedName) {
                continue;
            }

            $candidates[] = [
                'template' => $template,
                'reason' => $this->normalize((string) $template->category_name) === $categoryName && $categoryName !== ''
                    ? 'name+category'
                    : 'name',
            ];
        }

        return ['strong' => null, 'candidates' => $candidates];
    }

    /**
     * Rule 1: a newly created company product publishes a template automatically
     * unless the user lacks the permission or opted out.
     */
    public function publishOnCreate(Product $product, ?User $user = null): ?ProductTemplate
    {
        return $this->publish($product, $user, force: false);
    }

    /**
     * @return ProductTemplate|null the template that now represents this product,
     *                              or null when an existing one was matched / a
     *                              suggestion was recorded instead
     */
    public function publish(Product $product, ?User $user = null, bool $force = false): ?ProductTemplate
    {
        if ($user === null || ! app(AuthorizationService::class)->catalogAllows($user)) {
            return null;
        }

        $matches = $this->findMatches($product);

        if ($matches['strong'] !== null) {
            $this->linkTemplate($product, $matches['strong']);
            $this->recordSuggestions($product, [['template' => $matches['strong'], 'reason' => 'strong']], $user, 'resolved');

            return null;
        }

        if (! $force && $matches['candidates'] !== []) {
            $this->recordSuggestions($product, $matches['candidates'], $user);

            return null;
        }

        $template = $this->templates->createFromProduct($product, $user->id);
        $this->linkTemplate($product, $template);

        return $template;
    }

    private function linkTemplate(Product $product, ProductTemplate $template): void
    {
        if ($product->template_id === $template->id) {
            return;
        }

        // Informational provenance only — editing the template never touches
        // the product, and editing the product never touches the template.
        $product->forceFill(['template_id' => $template->id])->save();
    }

    /**
     * @param  array<int, array{template: ProductTemplate, reason: string}>  $candidates
     */
    private function recordSuggestions(Product $product, array $candidates, User $user, string $status = 'pending'): void
    {
        foreach ($candidates as $candidate) {
            DB::table('template_publish_suggestions')->updateOrInsert(
                [
                    'product_id' => $product->id,
                    'template_id' => $candidate['template']->id,
                ],
                [
                    'organization_id' => $product->organization_id,
                    'reason' => $candidate['reason'],
                    'status' => $status,
                    'created_by' => $user->id,
                    'updated_at' => now(),
                    'created_at' => now(),
                ],
            );
        }
    }

    private function normalize(?string $value): string
    {
        $value = strtolower(trim((string) $value));

        return trim(preg_replace('/[^a-z0-9]+/', ' ', $value) ?? '');
    }
}
