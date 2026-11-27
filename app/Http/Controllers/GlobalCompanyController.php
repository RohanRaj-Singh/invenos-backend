<?php

namespace App\Http\Controllers;

use App\Models\Company;
use Inertia\Inertia;
use Inertia\Response;

class GlobalCompanyController extends Controller
{
    public function index(): Response
    {
        $search = trim((string) request('search', ''));

        $companies = Company::query()
            ->with('organization:id,name,code')
            ->withCount('users')
            ->when($search !== '', fn ($q) => $q->where(function ($inner) use ($search) {
                $inner->where('name', 'like', "%{$search}%")->orWhere('code', 'like', "%{$search}%");
            }))
            ->orderBy('organization_id')
            ->orderBy('name')
            ->paginate(50)
            ->withQueryString()
            ->through(fn (Company $company) => [
                'id' => $company->id,
                'name' => $company->name,
                'code' => $company->code,
                'status' => $company->status,
                'organization' => $company->organization?->only(['id', 'name', 'code']),
                'members_count' => $company->users_count,
            ]);

        return Inertia::render('Platform/Companies', [
            'companies' => $companies,
            'filters' => ['search' => $search],
        ]);
    }
}
