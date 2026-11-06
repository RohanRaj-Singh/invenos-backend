<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Organization invitation</title>
</head>
<body style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.6;">
    <h2>You have been invited to {{ $invitation->organization->name }}</h2>
    <p>
        {{ $invitation->invitedBy?->name ?? 'An organization administrator' }} invited you to join
        <strong>{{ $invitation->organization->name }}</strong>
        as <strong>{{ $invitation->role }}</strong>.
    </p>
    @if ($invitation->company)
        <p>You will also receive company access to <strong>{{ $invitation->company->name }}</strong>
            as <strong>{{ $invitation->company_role }}</strong>.</p>
    @endif
    <p>This invitation expires on {{ $invitation->expires_at->toDayDateTimeString() }}.</p>
    <p>
        <a href="{{ $acceptUrl }}" style="display:inline-block;padding:10px 16px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px;">
            Accept invitation
        </a>
    </p>
    <p style="font-size:12px;color:#6b7280;">If the button does not work, copy this link: {{ $acceptUrl }}</p>
</body>
</html>
