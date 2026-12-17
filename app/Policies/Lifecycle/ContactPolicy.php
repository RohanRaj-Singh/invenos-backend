<?php

namespace App\Policies\Lifecycle;

use App\Contracts\Lifecycle\Archivable;
use App\Contracts\Lifecycle\Deletable;
use App\Contracts\Lifecycle\PermanentDeletable;
use App\Contracts\Lifecycle\Restorable;
use App\Models\ReturnModel;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Auth\User;
use Illuminate\Support\Facades\DB;

class ContactPolicy implements Archivable, Deletable, PermanentDeletable, Restorable
{
    public function canArchive(Model $record): void
    {
        // Always allowed
    }

    public function executeArchive(Model $record, User $user): void {}

    public function canDelete(Model $record): void
    {
        throw_if($record->sales()->exists(),
            'Cannot delete a contact with existing Sales. Delete the Sales first.');

        throw_if($record->purchases()->exists(),
            'Cannot delete a contact with existing Purchases. Delete the Purchases first.');

        // Clinic tables remain dormant in the standard edition. Keep them
        // referenced here so deleting a contact cannot cascade-delete history.
        throw_if(DB::table('consultations')->where('patient_id', $record->id)->exists(),
            'Cannot delete a contact with existing clinic history.');

        throw_if(DB::table('prescriptions')->where('patient_id', $record->id)->exists(),
            'Cannot delete a contact with existing clinic history.');

        throw_if($record->financialTransactions()->exists(),
            'Cannot delete a contact with financial transactions.');

        throw_if(ReturnModel::where('contact_id', $record->id)->exists(),
            'Cannot delete a contact with existing Returns.');
    }

    public function previewImpact(Model $record): array
    {
        return [
            'type' => 'contact',
            'name' => $record->name,
            'inventory' => null,
            'records' => [
                "Contact '{$record->name}' will be moved to the Recycle Bin.",
                'All related records have been removed.',
            ],
        ];
    }

    public function executeDelete(Model $record, User $user): void {}

    public function canRestore(Model $record): void
    {
        throw_if(! $record->trashed(), 'Contact is not deleted.');
    }

    public function executeRestore(Model $record, User $user): void
    {
        // Deleting a contact has no financial side effects to reverse.
    }

    public function canPermanentDelete(Model $record): void {}
}
