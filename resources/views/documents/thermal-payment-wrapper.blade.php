<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{{ $payment->reference }} — {{ $document['branding']['business_name'] ?? 'Invenos' }}</title>
@include('documents.partials.styles')
</head>
<body>
@include('documents.thermal-payment-receipt', ['payment' => $payment, 'document' => $document])
</body>
</html>
