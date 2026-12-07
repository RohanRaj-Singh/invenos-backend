{{-- Return document (sales return / purchase return).
     One template for both directions: the return's own `type` decides the
     labels, and the resolved context decides the paper, the layout and which
     lines appear. Every financial figure is the return document's snapshot. --}}
@php($v = $document['config']['visibility'])
@php($b = $document['branding'])
@php($t = $document['config']['text'])
@php($isSale = strtoupper($return->type) === 'SALE')
@php($title = $t['document_title'] ?? ($b['document_title'] ?? ($isSale ? 'SALES RETURN' : 'PURCHASE RETURN')))
@php($partyLabel = $isSale ? 'Customer' : 'Supplier')
@php($party = $isSale ? $return->contact : $return->contact)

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
                @if($v['show_document_number'] ?? true)<span><strong>{{ $return->return_number }}</strong></span>@endif
                @if($v['show_date'] ?? true)<span>{{ \Illuminate\Support\Carbon::parse($return->return_date)->format('d M Y') }}</span>@endif
                @if($v['show_payment_status'] ?? true)
                    <span class="badge {{ $return->status === 'completed' ? 'paid' : ($return->status === 'cancelled' ? 'unpaid' : 'partial') }}">{{ strtoupper($return->status) }}</span>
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
                    <div class="label">{{ $partyLabel }}</div>
                    <div class="party">{{ $party?->name ?? ($isSale ? 'Walk-in Customer' : '—') }}</div>
                    @if($party?->phone && ($v['show_party_phone'] ?? true))<div class="muted small">{{ $party->phone }}</div>@endif
                    @if($party?->address && ($v['show_party_address'] ?? false))<div class="muted small">{{ $party->address }}</div>@endif
                @endif
            </td>
            <td width="40%" class="right">
                @if($v['show_prepared_by'] ?? true)
                    <div class="label">Prepared By</div>
                    <div class="small">{{ $return->created_by ?: 'System' }}</div>
                @endif
                @if($return->reason)
                    <div class="muted small" style="margin-top: 4px;">Reason: {{ $return->reason->name }}</div>
                @endif
            </td>
        </tr>
    </table>
</div>

<table class="items section">
    <thead>
        <tr>
            <th width="5%">#</th>
            <th width="37%">Product</th>
            @if($v['show_item_unit'] ?? true)<th width="14%">Unit</th>@endif
            <th width="9%" class="right">Qty</th>
            @if($v['show_item_price'] ?? true)<th width="14%" class="right">Price</th>@endif
            <th width="13%" class="right">Total</th>
        </tr>
    </thead>
    <tbody>
        @foreach($return->items as $i => $item)
        <tr>
            <td class="muted">{{ $i + 1 }}</td>
            <td>{{ $item->product_name }}</td>
            @if($v['show_item_unit'] ?? true)<td class="muted">{{ $item->packaging_name ?: 'Unit' }}</td>@endif
            <td class="right">{{ rtrim(rtrim(number_format((float) $item->quantity, 3, '.', ''), '0'), '.') }}</td>
            @if($v['show_item_price'] ?? true)<td class="right">{{ \App\Support\Money::format($item->unit_price) }}</td>@endif
            <td class="right">{{ \App\Support\Money::format($item->total) }}</td>
        </tr>
        @endforeach
    </tbody>
</table>

<table class="totals">
    @if($v['show_subtotal'] ?? true)
        <tr><td class="muted">Subtotal</td><td class="right">{{ \App\Support\Money::format($return->subtotal) }}</td></tr>
    @endif
    @if((float) $return->discount > 0 && ($v['show_discount'] ?? true))
        <tr><td class="muted">Discount</td><td class="right">-{{ \App\Support\Money::format($return->discount) }}</td></tr>
    @endif
    @if($v['show_grand_total'] ?? true)
        <tr class="grand"><td>Grand Total</td><td class="right">{{ \App\Support\Money::format($return->grand_total) }}</td></tr>
    @endif
    @if((float) ($return->refund_amount ?? 0) > 0 && ($v['show_amount_applied'] ?? true))
        <tr><td class="muted">Refund {{ $isSale ? 'to Customer' : 'from Supplier' }}</td>
            <td class="right">{{ \App\Support\Money::format($return->refund_amount) }}
                @if(!empty($return->refund_method)) <span class="muted small">({{ ucfirst($return->refund_method) }})</span>@endif
            </td></tr>
    @endif
</table>

@if(!empty($return->reason_note) && ($v['show_terms'] ?? true))
<div class="terms"><div><strong>Reason:</strong> {{ $return->reason_note }}</div></div>
@endif
@if(!empty($return->notes) && ($v['show_terms'] ?? true))
<div class="terms"><div><strong>Notes:</strong> {{ $return->notes }}</div></div>
@endif
@if(!empty($t['footer_text']) && ($v['show_footer_text'] ?? true))
<div class="terms"><div>{{ $t['footer_text'] }}</div></div>
@endif

@if($v['show_signatures'] ?? false)
<table class="signatures">
    <tr>
        <td><div class="sig-line">{{ $isSale ? 'Customer Signature' : 'Supplier Signature' }}</div></td>
        <td><div class="sig-line">Authorized Signature</div></td>
    </tr>
</table>
@endif

@if($v['show_print_date'] ?? false)
<div class="muted small center">Printed {{ now()->format('d M Y, h:i A') }}</div>
@endif

<div class="muted small center" style="margin-top: 10px;">
    {{ $b['business_name'] ?? 'Invenos' }} @if($v['show_document_number'] ?? true)· {{ $return->return_number }}@endif
</div>
