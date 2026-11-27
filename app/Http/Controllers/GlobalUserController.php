<?php

namespace App\Http\Controllers;

use App\Models\User;
use Inertia\Inertia;
use Inertia\Response;

class GlobalUserController extends Controller
{
    public function index(): Response
    {
        $search = trim((string) request('search', ''));

        $users = User::query()
            ->when($search !== '', fn ($q) => $q->where(function ($inner) use ($search) {
                $inner->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('username', 'like', "%{$search}%");
            }))
            ->withCount(['organizations', 'companies'])
            ->orderBy('name')
            ->paginate(50)
            ->withQueryString()
            ->through(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'email' => $user->email,
                'active' => (bool) $user->active,
                'is_platform_admin' => $user->isAdmin(),
                'organizations_count' => $user->organizations_count,
                'companies_count' => $user->companies_count,
                'last_login' => $user->last_login,
            ]);

        return Inertia::render('Platform/Users', [
            'users' => $users,
            'filters' => ['search' => $search],
        ]);
    }
}
