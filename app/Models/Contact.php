<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Database\Factories\ContactFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Contact extends Model
{
    /** @use HasFactory<ContactFactory> */
    use BelongsToCompany, HasFactory, SoftDeletes;

    protected $attributes = [
        'current_balance' => 0,
    ];

    protected $fillable = [
        'company_id', 'type', 'roles', 'name', 'company_name', 'contact_person',
        'phone', 'email', 'cnic', 'address', 'opening_balance',
        'balance_type', 'current_balance', 'notes', 'created_by',
        'delete_reason', 'deleted_by',
    ];

    protected $casts = [
        'roles' => 'array',
        'opening_balance' => 'float',
        'current_balance' => 'float',
    ];

    public function scopeCustomers($query) { return $query->whereJsonContains('roles', 'customer'); }
    public function scopeSuppliers($query) { return $query->whereJsonContains('roles', 'supplier'); }
    public function scopePatients($query) { return $query->whereJsonContains('roles', 'patient'); }
    public function scopeByRole($query, string $role) { return $query->whereJsonContains('roles', $role); }

    public function company() { return $this->belongsTo(Company::class); }
    public function sales() { return $this->hasMany(Sale::class, 'customer_id'); }
    public function purchases() { return $this->hasMany(PurchaseBill::class, 'supplier_id'); }
    public function financialTransactions() { return $this->hasMany(FinancialTransaction::class); }
    public function deletedBy() { return $this->belongsTo(User::class, 'deleted_by'); }

    // ── Clinic (patient role) ──
    public function consultations() { return $this->hasMany(Consultation::class, 'patient_id'); }
    public function prescriptions() { return $this->hasMany(Prescription::class, 'patient_id'); }
}
