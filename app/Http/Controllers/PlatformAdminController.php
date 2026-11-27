<?php

namespace App\Http\Controllers;

use App\Models\PlatformAdmin;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PlatformAdminController extends Controller
{
    public function index(): Response
    {
        $admins = PlatformAdmin::query()
            ->with('user:id,name,username,email,active,deleted_at')
            ->orderByDesc('is_primary')
            ->orderBy('id')
            ->get()
            ->map(fn (PlatformAdmin $admin) => [
                'id' => $admin->id,
                'user_id' => $admin->user_id,
                'name' => $admin->user?->name,
                'email' => $admin->user?->email,
                'active' => (bool) $admin->user?->active,
                'is_primary' => $admin->is_primary,
                'created_at' => $admin->created_at,
            ])
            ->values();

        return Inertia::render('Platform/Admins', [
            'admins' => $admins,
            'candidates' => User::query()
                ->whereNull('deleted_at')
                ->whereNotIn('id', PlatformAdmin::query()->pluck('user_id'))
                ->orderBy('name')
                ->get(['id', 'name', 'email'])
                ->toArray(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'user_id' => ['required', 'integer', Rule::exists('users', 'id')->whereNull('deleted_at')],
        ]);

        if (PlatformAdmin::query()->where('user_id', $data['user_id'])->exists()) {
            throw ValidationException::withMessages(['user_id' => 'This user is already a platform administrator.']);
        }

        PlatformAdmin::create([
            'user_id' => $data['user_id'],
            'is_primary' => false,
            'created_by' => $request->user()->id,
        ]);

        return back()->with('success', 'Super admin added.');
    }

    public function destroy(Request $request, int $admin): RedirectResponse
    {
        $model = PlatformAdmin::query()->findOrFail($admin);

        if ($model->is_primary) {
            throw ValidationException::withMessages([
                'admin' => 'The primary super admin cannot be removed.',
            ]);
        }

        $model->delete();

        return back()->with('success', 'Super admin removed.');
    }
}
