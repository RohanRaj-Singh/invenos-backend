{{-- Purchase bill body, used by the single and bulk purchase PDFs. Mirrors the
     warehouse purchase (not a sales invoice): supplier, pack quantities, unit
     cost. Renders from the resolved document context, not from raw settings.

     Keys:
       $document['branding']                the company's business identity
       $document['config']['visibility']    which lines appear
       $document['config']['text']          document title, footer, terms
--}}
@php($v = $document['config']['visibility'])
@php($b = $document['branding'])
@php($t = $document['config']['text'])
@php($title = $t['document_title'] ?? ($b['document_title'] ?? 'PURCHASE BILL'))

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
                @if($v['show_document_number'] ?? true)<span><strong>{{ $purchase->invoice_ref }}</strong></span>@endif
                @if($v['show_date'] ?? true)<span>{{ \Illuminate\Support\Carbon::parse($purchase->date)->format('d M Y') }}</span>@endif
                @if(($v['show_time'] ?? false) && $purchase->created_at)
                    <span>{{ \Illuminate\Support\Carbon::parse($purchase->created_at)->format('h:i A') }}</span>
                @endif
                @if($v['show_payment_status'] ?? true)
                    <span class="badge {{ $purchase->payment_status === 'paid' ? 'paid' : ($purchase->payment_status === 'partial' ? 'partial' : 'unpaid') }}">{{ strtoupper($purchase->payment_status) }}</span>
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
                    <div class="label">Supplier</div>
                    <div class="party">{{ $purchase->supplier->name ?? $purchase->supplier_name }}</div>
                    @if($purchase->supplier?->phone && ($v['show_party_phone'] ?? true))<div class="muted small">{{ $purchase->supplier->phone }}</div>@endif
                    @if($purchase->supplier?->address && ($v['show_party_address'] ?? false))<div class="muted small">{{ $purchase->supplier->address }}</div>@endif
                @endif
            </td>
            <td width="40%" class="right">
                @if($v['show_prepared_by'] ?? true)
                    <div class="label">Received By</div>
                    <div class="small">{{ $purchase->created_by ?: 'System' }}</div>
                    @if($purchase->status)<div class="muted small">Status: {{ ucfirst($purchase->status) }}</div>@endif
                @endif
            </td>
        </tr>
    </table>
</div>

<table class="items section">
    <thead>
        <tr>
            <th width="5%">#</th>
            <th width="{{ ($v['show_item_sku'] ?? false) ? '24%' : '33%' }}">Product</th>
            @if($v['show_item_sku'] ?? false)<th width="12%">SKU</th>@endif
            @if($v['show_item_barcode'] ?? false)<th width="12%">Barcode</th>@endif
            @if($v['show_item_unit'] ?? true)<th width="14%">Pack</th>@endif
            <th width="9%" class="right">Qty</th>
            @if($v['show_item_price'] ?? true)<th width="14%" class="right">Unit Cost</th>@endif
            @if($v['show_item_discount'] ?? true)<th width="12%" class="right">Disc</th>@endif
            <th width="13%" class="right">Total</th>
        </tr>
    </thead>
    <tbody>
        @foreach($purchase->items as $i => $item)
        <tr>
            <td class="muted">{{ $i + 1 }}</td>
            <td>{{ $item->product_name }}</td>
            @if($v['show_item_sku'] ?? false)<td class="muted">{{ $item->product?->sku ?? '—' }}</td>@endif
            @if($v['show_item_barcode'] ?? false)<td class="muted">{{ $item->product?->barcode ?? '—' }}</td>@endif
            @if($v['show_item_unit'] ?? true)
                <td class="muted">{{ $item->purchase_pack_name ?: ($item->base_unit_name ?: 'Unit') }}</td>
            @endif
            <td class="right">{{ rtrim(rtrim(number_format((float) $item->purchase_quantity, 3, '.', ''), '0'), '.') }}</td>
            @if($v['show_item_price'] ?? true)<td class="right">{{ \App\Support\Money::format($item->unit_cost) }}</td>@endif
            @if($v['show_item_discount'] ?? true)
                <td class="right muted">
                    @if((float) ($item->discount_pct ?? 0) > 0)
                        {{ rtrim(rtrim(number_format((float) $item->discount_pct, 2, '.', ''), '0'), '.') }}%
                    @elseif((float) ($item->discount_amount ?? 0) > 0)
                        {{ \App\Support\Money::format($item->discount_amount) }}
                    @else
                        —
                    @endif
                </td>
            @endif
            <td class="right">{{ \App\Support\Money::format($item->total_cost) }}</td>
        </tr>
        @endforeach
    </tbody>
</table>

<table class="totals">
    @if($v['show_subtotal'] ?? true)
        <tr><td class="muted">Subtotal</td><td class="right">{{ \App\Support\Money::format($purchase->subtotal) }}</td></tr>
    @endif
    @if((float) $purchase->discount > 0 && ($v['show_discount'] ?? true))
        <tr><td class="muted">Discount</td><td class="right">-{{ \App\Support\Money::format($purchase->discount) }}</td></tr>
    @endif
    @if($v['show_grand_total'] ?? true)
        <tr class="grand"><td>Grand Total</td><td class="right">{{ \App\Support\Money::format($purchase->total_amount) }}</td></tr>
    @endif
    @if((float) ($purchase->amount_tendered ?? 0) > 0 && ($v['show_amount_tendered'] ?? true))
        <tr><td class="muted">Amount Tendered</td><td class="right">{{ \App\Support\Money::format($purchase->amount_tendered) }}</td></tr>
    @endif
    @if($v['show_amount_applied'] ?? true)
        <tr><td class="muted">Amount Applied</td><td class="right">{{ \App\Support\Money::format($purchase->amount_paid) }}</td></tr>
    @endif
    @if((float) $purchase->change_amount > 0 && ($v['show_change'] ?? true))
        <tr><td class="muted">Change Returned</td><td class="right">{{ \App\Support\Money::format($purchase->change_amount) }}</td></tr>
    @endif
    @if((float) $purchase->outstanding_balance > 0 && ($v['show_outstanding'] ?? true))
        <tr><td class="muted">Outstanding Payable</td><td class="right">{{ \App\Support\Money::format($purchase->outstanding_balance) }}</td></tr>
    @endif
    @if(($v['show_payment_method'] ?? false) && !empty($purchase->payment_method))
        <tr><td class="muted">Payment Method</td><td class="right">{{ ucfirst($purchase->payment_method) }}</td></tr>
    @endif
</table>

@if(!empty($purchase->notes) && ($v['show_terms'] ?? true))
<div class="terms"><div><strong>Notes:</strong> {{ $purchase->notes }}</div></div>
@endif

@if(!empty($t['footer_text']) && ($v['show_footer_text'] ?? true))
<div class="terms"><div>{{ $t['footer_text'] }}</div></div>
@endif

@if($v['show_signatures'] ?? false)
<table class="signatures">
    <tr>
        <td><div class="sig-line">Supplier Signature</div></td>
        <td><div class="sig-line">Authorized Signature</div></td>
        <td><div class="sig-line">Received By</div></td>
    </tr>
</table>
@endif

@if($v['show_print_date'] ?? false)
<div class="muted small center">Printed {{ now()->format('d M Y, h:i A') }}</div>
@endif

<div class="muted small center" style="margin-top: 10px;">
    {{ $b['business_name'] ?? 'Invenos' }} @if($v['show_document_number'] ?? true)· {{ $purchase->invoice_ref }}@endif
</div>
