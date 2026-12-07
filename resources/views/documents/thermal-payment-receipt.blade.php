{{-- Payment receipt on roll paper: the same single payment, sized for 58 or
     80 mm. One amount, one method — a receipt, not an invoice. --}}
@php($v = $document['config']['visibility'])
@php($b = $document['branding'])
@php($t = $document['config']['text'])
@php($direction = strtoupper($payment->direction ?? 'IN') === 'IN')
@php($title = $t['document_title'] ?? ($b['document_title'] ?? ($direction ? 'RECEIPT' : 'VOUCHER')))
@php($methodLabels = ['cash' => 'Cash', 'easypaisa' => 'Easypaisa', 'jazzcash' => 'JazzCash', 'card' => 'Card', 'transfer' => 'Bank Transfer'])
@php($methodLabel = $methodLabels[$payment->method] ?? ucfirst($payment->method ?? ''))

<div class="t-receipt">
    <div class="t-head">
        @if(!empty($b['business_logo']) && ($v['show_business_logo'] ?? true) && !empty($b['business_logo_path']))
            <img src="{{ $b['business_logo_path'] }}" alt="" class="t-logo"
                 style="width: {{ (float) ($document['config']['branding']['logo_width_mm'] ?? 30) }}mm; max-width: 90%;">
        @endif
        @if($v['show_business_name'] ?? true)
            <div class="t-biz">{{ $b['business_name'] ?? 'Invenos' }}</div>
        @endif
        @if(!empty($b['address']) && ($v['show_business_address'] ?? true))<div class="t-muted">{{ $b['address'] }}</div>@endif
        @if(!empty($b['phone']) && ($v['show_business_phone'] ?? true))<div class="t-muted">{{ $b['phone'] }}</div>@endif
        <div class="t-rule"></div>
        <div class="t-muted t-center">{{ strtoupper($title) }}</div>
        <div class="t-rule t-strong"></div>
    </div>

    <div class="t-meta">
        @if($v['show_document_number'] ?? true)
            <div class="t-row"><span>Ref</span><span class="t-strong">{{ $payment->reference }}</span></div>
        @endif
        @if($v['show_date'] ?? true)
            <div class="t-row"><span>Date</span><span>{{ \Illuminate\Support\Carbon::parse($payment->date)->format('d M Y') }}</span></div>
        @endif
        @if(($v['show_party_name'] ?? true) && $payment->contact?->name)
            <div class="t-row"><span>{{ $direction ? 'From' : 'To' }}</span><span>{{ $payment->contact->name }}</span></div>
        @endif
        @if(($v['show_prepared_by'] ?? true) && ($payment->collectedBy?->name ?? $payment->created_by))
            <div class="t-row"><span>By</span><span>{{ $payment->collectedBy?->name ?? $payment->created_by }}</span></div>
        @endif
    </div>

    <div class="t-rule t-strong"></div>

    <div class="t-grand" style="text-align: center; padding: 4px 0;">
        <div>{{ \App\Support\Money::format($payment->amount) }}</div>
        @if(($v['show_payment_method'] ?? false) && $methodLabel !== '')
            <div class="t-muted">{{ $methodLabel }}</div>
        @endif
    </div>

    <div class="t-rule t-strong"></div>

    @if(!empty($payment->sale?->invoice_number) || !empty($payment->purchase?->invoice_ref))
        <div class="t-row">
            <span>{{ !empty($payment->sale?->invoice_number) ? 'Invoice' : 'Bill' }}</span>
            <span>{{ $payment->sale?->invoice_number ?? $payment->purchase?->invoice_ref }}</span>
        </div>
    @endif
    @if(($v['show_payment_status'] ?? true))
        <div class="t-row"><span>Type</span><span>{{ $direction ? 'MONEY IN' : 'MONEY OUT' }}</span></div>
    @endif

    <div class="t-rule"></div>

    @if(!empty($payment->description) && ($v['show_terms'] ?? true))
        <div class="t-muted t-notes">{{ $payment->description }}</div>
    @endif
    @if(!empty($t['footer_text']) && ($v['show_footer_text'] ?? true))
        <div class="t-muted t-center">{{ $t['footer_text'] }}</div>
    @endif
    @if($v['show_print_date'] ?? false)
        <div class="t-muted t-center">Printed {{ now()->format('d M Y, h:i A') }}</div>
    @endif
</div>
