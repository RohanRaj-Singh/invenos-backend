<?php

namespace App\Http\Controllers;

use App\Domains\Contacts\DTOs\CreateContactData;
use App\Domains\Contacts\Services\ContactService;
use App\Domains\Authorization\SensitiveData;
use App\Http\Requests\Contacts\CreateContactRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\JsonResponse;
use Inertia\Inertia;
use App\Models\FinancialTransaction;
use Inertia\Response;

class ContactController extends Controller
{
    public function __construct(
        private readonly ContactService $contactService,
    ) {}

    public function index(): Response
    {
        $query = request('search', '');
        $role = request('role', 'all');

        $contacts = $this->contactService->search(
            query: $query,
            role: $role,
            perPage: 25,
        );

        return Inertia::render('contacts/ContactsList', [
            'contacts' => array_map(
                fn ($contact) => app(SensitiveData::class)->stripContact($contact->toArray()),
                $contacts->items(),
            ),
            'meta' => [
                'current_page' => $contacts->currentPage(),
                'last_page' => $contacts->lastPage(),
                'per_page' => $contacts->perPage(),
                'total' => $contacts->total(),
            ],
            'filters' => ['search' => $query, 'role' => $role],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('contacts/AddContact');
    }

    public function store(CreateContactRequest $request): RedirectResponse|JsonResponse
    {
        $data = CreateContactData::fromRequest($request->validated());

        // A contact with the same normalised phone and primary role may already
        // exist. The service hands it back instead of filing the person twice;
        // the caller is told so it can say "selected the existing customer"
        // rather than implying a new record was made.
        $normalizedPhone = \App\Domains\Contacts\Support\PhoneNormalizer::normalize($data->phone);
        $existingId = $normalizedPhone !== null
            ? \App\Models\Contact::withTrashed()
                ->where('company_id', app(\App\Domains\Company\Services\CompanyScope::class)->id())
                ->where('phone_role_key', ($data->roles[0] ?? 'customer') . ':' . $normalizedPhone)
                ->value('id')
            : null;

        $contact = $this->contactService->create($data);
        $isExisting = $existingId !== null && (int) $existingId === (int) $contact->id;

        // Inline creation (POS / purchase): hand the record straight back so the
        // caller can select it without leaving the transaction. Same validation,
        // permission and company scoping as the redirect path.
        if ($request->wantsJson()) {
            return response()->json([
                'contact' => [
                    'id' => $contact->id,
                    'name' => $contact->name,
                    'phone' => $contact->phone,
                    'roles' => $contact->roles,
                ],
                // True when the phone already belonged to someone: the cashier
                // is working with an existing customer, not a new one.
                'duplicate' => $isExisting,
            ], $isExisting ? 200 : 201);
        }

        // If a _redirect_url is provided, use it instead
        if ($redirectUrl = $request->input('_redirect_url')) {
            return redirect($redirectUrl)
                ->with('success', $isExisting
                    ? "A contact with this phone already exists: {$contact->name}."
                    : 'Contact created successfully.');
        }

        return redirect()->route('contacts.show', $contact->id)
            ->with($isExisting ? 'warning' : 'success', $isExisting
                ? "A contact with this phone already exists: {$contact->name}."
                : 'Contact created successfully.');
    }

    public function show(int $id): Response
    {
        $contact = $this->contactService->get($id);
        $sensitive = app(SensitiveData::class);

        $transactions = $sensitive->canViewBalance()
            ? FinancialTransaction::with('sale')
                ->where('contact_id', $id)
                ->orderBy('date', 'desc')
                ->orderBy('created_at', 'desc')
                ->take(50)
                ->get()
                ->toArray()
            : [];

        return Inertia::render('contacts/ContactDetail', [
            'contact' => $sensitive->stripContact($contact->toArray()),
            'transactions' => $transactions,
        ]);
    }

    public function update(CreateContactRequest $request, int $id): RedirectResponse
    {
        $contact = $this->contactService->update($id, $request->validated());

        return redirect()->route('contacts.show', $contact->id)
            ->with('success', 'Contact updated successfully.');
    }

    public function destroy(int $id): RedirectResponse
    {
        $this->contactService->delete($id);

        return redirect()->route('contacts.index')
            ->with('success', 'Contact deleted successfully.');
    }
}
