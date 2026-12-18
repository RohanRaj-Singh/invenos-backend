<?php

namespace App\Http\Requests\Staff;

use App\Models\StaffProfile;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StaffProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // Identity links are resolved by the controller; contact is hidden.
            // login_mode is always present in the form payload, so the
            // checkbox itself must gate these rules (otherwise the field is
            // required while hidden).
            'user_id' => [
                'nullable', 'integer', 'exists:users,id',
                Rule::requiredIf(fn () => $this->boolean('create_login') && $this->input('login_mode', 'link') === 'link'),
            ],
            'contact_id' => ['nullable', 'integer', 'exists:contacts,id'],
            'staff_code' => ['nullable', 'string', 'max:50'],
            'display_name' => ['nullable', 'string', 'max:255'],
            'category' => ['nullable', Rule::in(StaffProfile::CATEGORIES)],
            'relationship' => ['nullable', Rule::in(StaffProfile::RELATIONSHIPS)],
            'designation' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:255'],
            'cnic' => ['nullable', 'string', 'max:20'],
            'joined_on' => ['nullable', 'date'],
            'left_on' => ['nullable', 'date', 'after_or_equal:joined_on'],
            'status' => ['nullable', Rule::in(StaffProfile::STATUSES)],
            'notes' => ['nullable', 'string', 'max:2000'],

            // Salary arrangement (optional).
            'monthly_salary' => ['nullable', 'numeric', 'min:0'],

            // Login account: link an existing one or create one.
            'create_login' => ['nullable', 'boolean'],
            'login_mode' => ['nullable', Rule::in(['link', 'create'])],
            'new_account.email' => [
                'nullable', 'email', 'max:255',
                Rule::requiredIf(fn () => $this->boolean('create_login') && $this->input('login_mode') === 'create'),
                Rule::unique('users', 'email'),
            ],
            'new_account.username' => [
                'nullable', 'string', 'max:100', 'regex:/^[A-Za-z0-9._-]+$/',
                Rule::unique('users', 'username'),
            ],
            'new_account.role' => ['nullable', Rule::in(['admin', 'salesman'])],
        ];
    }

    public function messages(): array
    {
        return [
            'user_id.exists' => 'The selected login account does not exist.',
            'user_id.required' => 'Choose an existing login account, or turn off the login option.',
            'new_account.email.required' => 'Enter an email for the new login account.',
        ];
    }
}
