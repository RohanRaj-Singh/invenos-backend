<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{{ $return->return_number }} — {{ $document['branding']['business_name'] ?? 'Invenos' }}</title>
@include('documents.partials.styles')
</head>
<body>
@include('documents.partials.return-body', ['return' => $return, 'document' => $document])
</body>
</html>
