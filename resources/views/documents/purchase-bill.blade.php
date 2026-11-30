<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{{ $purchase->invoice_ref }} — {{ $settings['business']['business_name'] ?? 'Invenos' }}</title>
@include('documents.partials.styles')
</head>
<body>
@include('documents.partials.purchase-bill-body', ['purchase' => $purchase, 'settings' => $settings])
</body>
</html>
