<?php

namespace App\Http\Controllers;

use App\Domains\Company\Services\CompanyGuard;
use App\Domains\Company\Services\CompanyScope;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => Category::query()->orderBy('name')->get(['id', 'name', 'description', 'industry']),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => [
                'required', 'string', 'max:100',
                Rule::unique('product_categories', 'name')
                    ->where('organization_id', app(CompanyScope::class)->organizationId()),
            ],
            'description' => 'nullable|string|max:2000',
            'industry' => 'nullable|string|max:100',
        ]);

        $category = Category::create([
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
            'industry' => $data['industry'] ?? '',
        ]);

        return response()->json([
            'data' => $category->only(['id', 'name', 'description', 'industry']),
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $category = Category::findOrFail($id);
        app(CompanyGuard::class)->category($category->id);

        $data = $request->validate([
            'name' => [
                'required', 'string', 'max:100',
                Rule::unique('product_categories', 'name')
                    ->where('organization_id', $category->organization_id)
                    ->ignore($category->id),
            ],
            'description' => 'nullable|string|max:2000',
            'industry' => 'nullable|string|max:100',
        ]);

        $category->update([
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
            'industry' => $data['industry'] ?? '',
        ]);

        return response()->json([
            'data' => $category->only(['id', 'name', 'description', 'industry']),
        ]);
    }
}
