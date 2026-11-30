<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{{ $purchases->count() === 1 ? $purchases->first()->invoice_ref : $purchases->count() . ' Purchase Bills' }} — {{ $settings['business']['business_name'] ?? 'Invenos' }}</title>
@include('documents.partials.styles')
</head>
<body>
@foreach($purchases as $purchase)
<div class="{{ $loop->last ? '' : 'doc-break' }}">
    @include('documents.partials.purchase-bill-body', ['purchase' => $purchase, 'settings' => $settings])
</div>
@endforeach
</body>
</html>
