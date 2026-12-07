{{-- Payment receipt body.
     Direction decides the wording: money in is a receipt, money out is a
     voucher. One payment, one amount, one method — there are no line items to
     invent. Reads from the resolved document context. --}}
@php($v = $document['config']['visibility'])
@php($b = $document['branding'])
@php($t = $document['config']['text'])
@php($direction = strtoupper($payment->direction ?? 'IN') === 'IN')
@php($title = $t['document_title'] ?? ($b['document_title'] ?? ($direction ? 'PAYMENT RECEIPT' : 'PAYMENT VOUCHER')))
@php($methodLabels = ['cash' => 'Cash', 'easypaisa' => 'Easypaisa', 'jazzcash' => 'JazzCash', 'card' => 'Card', 'transfer' => 'Bank Transfer'])
@php($methodLabel = $methodLabels[$payment->method] ?? ucfirst($payment->method ?? ''))

<div class="brand-bar"></div>

<table class="header">
    <tr>
        <td width="62%">
            @include('documents.partials.business-identity', ['b' => $b, 'v' => $v, 'branding' => $document['config']['branding']])
        </td>
        <td width="38%">
            <div class="doc-title">{{ strtoupper($title) }}</div>
            @if(!empty($t['header_text']) && ($v['show_header_text'] ?? true))
                <div class="muted small">{{ $t['header_text'] }}</div>
            @endif
            <div class="meta">
                @if($v['show_document_number'] ?? true)<span><strong>{{ $payment->reference }}</strong></span>@endif
                @if($v['show_date'] ?? true)<span>{{ \Illuminate\Support\Carbon::parse($payment->date)->format('d M Y') }}</span>@endif
                @if(($v['show_time'] ?? false) && $payment->created_at)
                    <span>{{ \Illuminate\Support\Carbon::parse($payment->created_at)->format('h:i A') }}</span>
                @endif
            </div>
        </td>
    </tr>
</table>

<div class="section">
    <table>
        <tr>
            <td width="60%">
                @if($v['show_party_name'] ?? true)
                    <div class="label">{{ $direction ? 'Received From' : 'Paid To' }}</div>
                    <div class="party">{{ $payment->contact?->name ?? '—' }}</div>
                    @if($payment->contact?->phone && ($v['show_party_phone'] ?? true))<div class="muted small">{{ $payment->contact->phone }}</div>@endif
                @endif
            </td>
            <td width="40%" class="right">
                @if($v['show_prepared_by'] ?? true)
                    <div class="label">{{ $direction ? 'Collected By' : 'Recorded By' }}</div>
                    <div class="small">{{ $payment->collectedBy?->name ?? $payment->created_by ?? 'System' }}</div>
                @endif
            </td>
        </tr>
    </table>
</div>

<div class="section" style="text-align: center; padding: 14px 0; border-top: 1px solid #e5e7eb; border-bottom: 1px solid #e5e7eb;">
    <div class="label">{{ $direction ? 'Amount Received' : 'Amount Paid' }}</div>
    <div style="font-size: 22px; font-weight: bold;">{{ \App\Support\Money::format($payment->amount) }}</div>
    @if(($v['show_payment_method'] ?? false) && $methodLabel !== '')
        <div class="muted small">{{ $methodLabel }}</div>
    @endif
</div>

<table class="totals" style="width: 100%; margin-left: 0;">
    @if(($v['show_payment_method'] ?? false) && $methodLabel !== '')
        <tr><td class="muted">Method</td><td class="right">{{ $methodLabel }}</td></tr>
    @endif
    @if($v['show_date'] ?? true)
        <tr><td class="muted">Date</td><td class="right">{{ \Illuminate\Support\Carbon::parse($payment->date)->format('d M Y') }}</td></tr>
    @endif
    @if($v['show_document_number'] ?? true)
        <tr><td class="muted">Reference</td><td class="right">{{ $payment->reference }}</td></tr>
    @endif
    @if(!empty($payment->sale?->invoice_number))
        <tr><td class="muted">Against Invoice</td><td class="right">{{ $payment->sale->invoice_number }}</td></tr>
    @endif
    @if(!empty($payment->purchase?->invoice_ref))
        <tr><td class="muted">Against Bill</td><td class="right">{{ $payment->purchase->invoice_ref }}</td></tr>
    @endif
</table>

@if(!empty($payment->description) && ($v['show_terms'] ?? true))
<div class="terms"><div><strong>Note:</strong> {{ $payment->description }}</div></div>
@endif
@if(!empty($t['footer_text']) && ($v['show_footer_text'] ?? true))
<div class="terms"><div>{{ $t['footer_text'] }}</div></div>
@endif

@if($v['show_signatures'] ?? false)
<table class="signatures">
    <tr>
        <td><div class="sig-line">{{ $direction ? 'Received By' : 'Paid By' }}</div></td>
        <td><div class="sig-line">Authorized Signature</div></td>
    </tr>
</table>
@endif

@if($v['show_print_date'] ?? false)
<div class="muted small center">Printed {{ now()->format('d M Y, h:i A') }}</div>
@endif

<div class="muted small center" style="margin-top: 10px;">
    {{ $b['business_name'] ?? 'Invenos' }} @if($v['show_document_number'] ?? true)· {{ $payment->reference }}@endif
</div>
