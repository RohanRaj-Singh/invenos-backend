<?php

namespace App\Domains\Stitching\Enums;

enum OrderEventType: string
{
    case Created = 'created';
    case StatusChanged = 'status_changed';
    case DeliveryDateChanged = 'delivery_date_changed';
    case TailorAssigned = 'tailor_assigned';
    case MeasurementsUpdated = 'measurements_updated';
    case ChargesUpdated = 'charges_updated';
    case PaymentRecorded = 'payment_recorded';
    case PaymentReversed = 'payment_reversed';
    case Cancelled = 'cancelled';
    case NoteAdded = 'note_added';
}
