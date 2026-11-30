<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{{ $sales->count() === 1 ? $sales->first()->invoice_number : $sales->count() . ' Sale Invoices' }} — {{ $settings['business']['business_name'] ?? 'Invenos' }}</title>
@include('documents.partials.styles')
</head>
<body>
@foreach($sales as $sale)
<div class="{{ $loop->last ? '' : 'doc-break' }}">
    @include('documents.partials.sale-invoice-body', ['sale' => $sale, 'settings' => $settings])
</div>
@endforeach
</body>
</html>
