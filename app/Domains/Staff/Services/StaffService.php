<?php

namespace App\Domains\Staff\Services;

use App\Domains\Company\Services\CompanyScope;
use App\Models\Contact;
use App\Models\StaffProfile;
use App\Models\User;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Staff identity management: no financial postings live here (Phase 5 owns the
 * staff ledger). Links are validated against the active company.
 */
class StaffService
{
    public function search(
        string $query = '',
        ?string $category = null,
        ?string $status = null,
        int $perPage = 25,
    ): LengthAwarePaginator {
        return StaffProfile::query()
            ->with(['user:id,name,username', 'contact:id,name,phone', 'salaryStructures'])
            ->when($query !== '', function ($q) use ($query) {
                $q->where(function ($inner) use ($query) {
                    $inner->where('display_name', 'like', "%{$query}%")
                        ->orWhere('phone', 'like', "%{$query}%")
                        ->orWhere('designation', 'like', "%{$query}%")
                        ->orWhere('staff_code', 'like', "%{$query}%");
                });
            })
            ->when($category !== null, fn ($q) => $q->where('category', $category))
            ->when($status !== null, fn ($q) => $q->where('status', $status))
            ->orderBy('display_name')
            ->paginate($perPage);
    }

    public function create(array $data, User $actor): StaffProfile
    {
        $this->assertLinks($data);
        $this->assertUnique($data);

        return StaffProfile::create([
            ...$this->attributes($data),
            'created_by' => $actor->id,
        ])->load(['user:id,name,username', 'contact:id,name,phone']);
    }

    public function update(StaffProfile $staff, array $data): StaffProfile
    {
        // Fields absent from a simplified form keep their stored value instead
        // of being reset to null.
        $data = array_replace([
            'user_id' => $staff->user_id,
            'contact_id' => $staff->contact_id,
            'staff_code' => $staff->staff_code,
            'display_name' => $staff->display_name,
            'category' => $staff->category,
            'relationship' => $staff->relationship,
            'designation' => $staff->designation,
            'phone' => $staff->phone,
            'email' => $staff->email,
            'cnic' => $staff->cnic,
            'joined_on' => $staff->joined_on?->format('Y-m-d'),
            'left_on' => $staff->left_on?->format('Y-m-d'),
            'status' => $staff->status,
            'notes' => $staff->notes,
        ], $data);

        $this->assertLinks($data);
        $this->assertUnique($data, $staff->id);

        $staff->update($this->attributes($data));

        return $staff->fresh(['user:id,name,username', 'contact:id,name,phone', 'salaryStructures']);
    }

    public function delete(StaffProfile $staff): void
    {
        $staff->delete();
    }

    private function attributes(array $data): array
    {
        $attributes = [
            'user_id' => $data['user_id'] ?? null,
            'contact_id' => $data['contact_id'] ?? null,
            'staff_code' => $data['staff_code'] ?? null,
            'display_name' => trim((string) ($data['display_name'] ?? '')),
            'category' => $data['category'] ?? 'employee',
            'relationship' => $data['relationship'] ?? 'internal',
            'designation' => $data['designation'] ?? null,
            'phone' => $data['phone'] ?? null,
            'email' => $data['email'] ?? null,
            'cnic' => $data['cnic'] ?? null,
            'joined_on' => $data['joined_on'] ?? null,
            'left_on' => $data['left_on'] ?? null,
            'status' => $data['status'] ?? 'active',
            'notes' => $data['notes'] ?? null,
        ];

        // A linked identity supplies the name when the operator left it blank.
        if ($attributes['display_name'] === '') {
            $attributes['display_name'] = $attributes['user_id'] !== null
                ? (string) User::find($attributes['user_id'])?->name
                : (string) Contact::find($attributes['contact_id'])?->name;
        }

        if ($attributes['display_name'] === '') {
            throw ValidationException::withMessages([
                'display_name' => "Enter the person's name.",
            ]);
        }

        if (! in_array($attributes['category'], StaffProfile::CATEGORIES, true)) {
            $attributes['category'] = 'employee';
        }
        if (! in_array($attributes['relationship'], StaffProfile::RELATIONSHIPS, true)) {
            $attributes['relationship'] = 'internal';
        }
        if (! in_array($attributes['status'], StaffProfile::STATUSES, true)) {
            $attributes['status'] = 'active';
        }

        return $attributes;
    }

    private function assertLinks(array $data): void
    {
        $companyId = app(CompanyScope::class)->requireId();

        if (! empty($data['user_id'])) {
            $isActiveMember = DB::table('company_user')
                ->where('company_id', $companyId)
                ->where('user_id', (int) $data['user_id'])
                ->where(function ($q) {
                    $q->where('status', 'active')->orWhereNull('status');
                })
                ->exists();

            if (! $isActiveMember) {
                throw ValidationException::withMessages([
                    'user_id' => 'The selected user is not an active member of this company.',
                ]);
            }
        }

        if (! empty($data['contact_id'])) {
            // Company global scope makes another company's contact a 404.
            Contact::findOrFail((int) $data['contact_id']);
        }
    }

    private function assertUnique(array $data, ?int $ignoreId = null): void
    {
        foreach (['user_id' => 'user_id', 'contact_id' => 'contact_id', 'staff_code' => 'staff_code'] as $field => $key) {
            if (empty($data[$field])) {
                continue;
            }

            $exists = StaffProfile::query()
                ->where($field, $data[$field])
                ->when($ignoreId !== null, fn ($q) => $q->whereKeyNot($ignoreId))
                ->exists();

            if ($exists) {
                throw ValidationException::withMessages([
                    $key => 'This person or staff code is already registered as staff in this company.',
                ]);
            }
        }
    }
}
