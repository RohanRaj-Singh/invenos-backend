<?php

namespace App\Domains\Contacts\Services;

use App\Domains\Contacts\DTOs\CreateContactData;
use App\Models\Contact;
use App\Models\FinancialTransaction;
use Illuminate\Pagination\LengthAwarePaginator;

class ContactService
{
    public function search(string $query = '', ?string $role = null, int $perPage = 25): LengthAwarePaginator
    {
        $q = Contact::query();

        if ($query) {
            $q->where(function ($q) use ($query) {
                $q->where('name', 'like', "%{$query}%")
                  ->orWhere('phone', 'like', "%{$query}%")
                  ->orWhere('email', 'like', "%{$query}%")
                  ->orWhere('company_name', 'like', "%{$query}%");
            });
        }

        if ($role && $role !== 'all') {
            $q->whereJsonContains('roles', $role);
        }

        return $q->orderBy('name')->paginate($perPage);
    }

    /**
     * Create a contact, or return the one that already exists.
     *
     * A cashier reaching for a phone number they have rung before must not be
     * able to file the same person twice. The comparison is on the normalised
     * phone within the company **and** the contact's primary role, because the
     * same person can be both a customer and a supplier, and a shared household
     * phone is not a duplicate.
     *
     * A unique index backs this, so two cashiers creating the same subscriber
     * at the same instant cannot both succeed — the loser gets the winner's
     * record instead of an exception.
     *
     * The index keys on a generated column, so it also refuses to re-create a
     * contact that was soft-deleted. That row is restored rather than
     * resurrected as a duplicate.
     *
     * A blank phone is never a duplicate key — name-only customers are legal
     * and there can legitimately be several of them.
     */
    public function create(CreateContactData $data): Contact
    {
        $normalized = \App\Domains\Contacts\Support\PhoneNormalizer::normalize($data->phone);
        $role = $data->roles[0] ?? 'customer';

        if ($normalized === null) {
            return Contact::create($data->toArray());
        }

        $companyId = app(\App\Domains\Company\Services\CompanyScope::class)->id();

        if ($companyId === null) {
            return Contact::create($data->toArray());
        }

        $key = $role . ':' . $normalized;

        // Soft-deleted rows are included: the index would otherwise refuse the
        // insert, and restoring the record is friendlier than a 500.
        $existing = Contact::withTrashed()
            ->where('company_id', $companyId)
            ->where('phone_role_key', $key)
            ->first();

        if ($existing !== null) {
            if ($existing->trashed()) {
                $existing->restore();
            }

            return $existing;
        }

        try {
            $contact = Contact::create($data->toArray());

            // Keep the normalised form alongside the typed one so the next
            // lookup is an indexed match rather than a scan.
            $contact->forceFill(['phone_normalized' => $normalized])->save();

            return $contact;
        } catch (\Illuminate\Database\QueryException $e) {
            // Two cashiers creating the same subscriber at the same instant:
            // the unique index decides, and the loser reuses the winner.
            if ($e->getCode() !== '23000') {
                throw $e;
            }

            return Contact::withTrashed()
                ->where('company_id', $companyId)
                ->where('phone_role_key', $key)
                ->first() ?? throw $e;
        }
    }

    public function update(int $id, array $data): Contact
    {
        $contact = Contact::findOrFail($id);
        $contact->update($data);
        return $contact;
    }

    public function delete(int $id): ?bool
    {
        $contact = Contact::findOrFail($id);
        app(\App\Services\Lifecycle\RecordLifecycleService::class)->delete(
            $contact,
            request('reason', 'Deleted from contact module'),
            \Illuminate\Support\Facades\Auth::user() ?? \App\Models\User::first(),
        );
        return true;
    }

    public function restore(int $id): Contact
    {
        $contact = Contact::withTrashed()->findOrFail($id);
        $contact->restore();
        return $contact;
    }

    public function get(int $id): Contact
    {
        return Contact::findOrFail($id);
    }

    public function updateRoles(int $id, array $roles): Contact
    {
        $contact = Contact::findOrFail($id);
        $contact->roles = $roles;
        $contact->save();
        return $contact;
    }
}
