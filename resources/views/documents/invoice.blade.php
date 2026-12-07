<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{{ $sale->invoice_number }} — {{ $document['branding']['business_name'] ?? 'Invenos' }}</title>
@include('documents.partials.styles')
</head>
<body>
@include('documents.partials.sale-invoice-body', ['sale' => $sale, 'document' => $document])
</body>
</html>
