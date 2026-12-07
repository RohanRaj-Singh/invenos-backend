{{-- Sale invoice body. Shared by the single-invoice and multi-invoice PDFs.

     Everything rendered here is decided by the resolved document context
     (`$document`): the paper size, the layout, which lines appear and the
     business identity. Financial values are read from the sale's own snapshot —
     nothing is recomputed from current product records.

     Keys:
       $document['branding']                the company's business identity
       $document['config']['visibility']    which lines appear
       $document['config']['text']          document title, footer, terms
--}}
@php($v = $document['config']['visibility'])
@php($b = $document['branding'])
@php($t = $document['config']['text'])
@php($title = $t['document_title'] ?? ($b['document_title'] ?? 'SALE INVOICE'))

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
                @if($v['show_document_number'] ?? true)<span><strong>{{ $sale->invoice_number }}</strong></span>@endif
                @if($v['show_date'] ?? true)<span>{{ \Illuminate\Support\Carbon::parse($sale->date)->format('d M Y') }}</span>@endif
                @if(($v['show_time'] ?? false) && $sale->created_at)
                    <span>{{ \Illuminate\Support\Carbon::parse($sale->created_at)->format('h:i A') }}</span>
                @endif
                @if($v['show_payment_status'] ?? true)
                    <span class="badge {{ $sale->payment_status === 'paid' ? 'paid' : ($sale->payment_status === 'partial' ? 'partial' : 'unpaid') }}">{{ strtoupper($sale->payment_status) }}</span>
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
                    <div class="label">Billed To</div>
                    <div class="party">{{ $sale->customer->name ?? $sale->customer_name }}</div>
                    @if($sale->customer?->phone && ($v['show_party_phone'] ?? true))<div class="muted small">{{ $sale->customer->phone }}</div>@endif
                    @if($sale->customer?->address && ($v['show_party_address'] ?? false))<div class="muted small">{{ $sale->customer->address }}</div>@endif
                @endif
            </td>
            <td width="40%" class="right">
                @if($v['show_prepared_by'] ?? true)
                    <div class="label">Prepared By</div>
                    <div class="small">{{ $sale->created_by ?: 'System' }}</div>
                    @if($sale->source)<div class="muted small">Source: {{ ucfirst($sale->source) }}</div>@endif
                @endif
            </td>
        </tr>
    </table>
</div>

<table class="items section">
    <thead>
        <tr>
            <th width="5%">#</th>
            <th width="{{ ($v['show_item_sku'] ?? false) ? '28%' : '37%' }}">Product</th>
            @if($v['show_item_sku'] ?? false)<th width="12%">SKU</th>@endif
            @if($v['show_item_barcode'] ?? false)<th width="12%">Barcode</th>@endif
            @if($v['show_item_unit'] ?? true)<th width="13%">Unit</th>@endif
            <th width="9%" class="right">Qty</th>
            @if($v['show_item_price'] ?? true)<th width="13%" class="right">Price</th>@endif
            @if($v['show_item_discount'] ?? true)<th width="10%" class="right">Disc</th>@endif
            <th width="13%" class="right">Total</th>
        </tr>
    </thead>
    <tbody>
        @foreach($sale->items as $i => $item)
        @php($discount = \App\Support\Money::format($item->discount_amount ?? 0))
        <tr>
            <td class="muted">{{ $i + 1 }}</td>
            <td>{{ $item->product_name }}</td>
            {{-- The quantity is the one the operator typed, in the unit they
                 chose. `base_quantity` is that converted into stock units, so
                 printing it beside the unit name read "20 Pack of 10" for a
                 two-pack line and "1 Per Gram" for a thousand-gram one. --}}
            @if($v['show_item_sku'] ?? false)<td class="muted">{{ $item->product?->sku ?? '—' }}</td>@endif
            @if($v['show_item_barcode'] ?? false)<td class="muted">{{ $item->product?->barcode ?? '—' }}</td>@endif
            @if($v['show_item_unit'] ?? true)<td class="muted">{{ $item->packaging_name ?: 'Unit' }}</td>@endif
            <td class="right">{{ rtrim(rtrim(number_format((float) $item->packaging_quantity, 3, '.', ''), '0'), '.') }}</td>
            @if($v['show_item_price'] ?? true)<td class="right">{{ \App\Support\Money::format($item->unit_price) }}</td>@endif
            @if($v['show_item_discount'] ?? true)
                <td class="right muted">
                    @if((float) ($item->discount_pct ?? 0) > 0)
                        {{ rtrim(rtrim(number_format((float) $item->discount_pct, 2, '.', ''), '0'), '.') }}%
                    @elseif((float) ($item->discount_amount ?? 0) > 0)
                        {{ $discount }}
                    @else
                        —
                    @endif
                </td>
            @endif
            <td class="right">{{ \App\Support\Money::format($item->total) }}</td>
        </tr>
        @endforeach
    </tbody>
</table>

<table class="totals">
    @if($v['show_subtotal'] ?? true)
        <tr><td class="muted">Subtotal</td><td class="right">{{ \App\Support\Money::format($sale->subtotal) }}</td></tr>
    @endif
    @if((float) $sale->discount > 0 && ($v['show_discount'] ?? true))
        <tr><td class="muted">Discount</td><td class="right">-{{ \App\Support\Money::format($sale->discount) }}</td></tr>
    @endif
    @if($v['show_grand_total'] ?? true)
        <tr class="grand"><td>Grand Total</td><td class="right">{{ \App\Support\Money::format($sale->grand_total) }}</td></tr>
    @endif
    @if((float) ($sale->amount_tendered ?? 0) > 0 && ($v['show_amount_tendered'] ?? true))
        <tr><td class="muted">Amount Tendered</td><td class="right">{{ \App\Support\Money::format($sale->amount_tendered) }}</td></tr>
    @endif
    @if($v['show_amount_applied'] ?? true)
        <tr><td class="muted">Amount Applied</td><td class="right">{{ \App\Support\Money::format($sale->amount_paid) }}</td></tr>
    @endif
    @if((float) ($sale->advance_amount ?? 0) > 0 && ($v['show_advance'] ?? true))
        <tr><td class="muted">Advance Held</td><td class="right">{{ \App\Support\Money::format($sale->advance_amount) }}</td></tr>
    @endif
    @if((float) $sale->change_amount > 0 && ($v['show_change'] ?? true))
        <tr><td class="muted">Change Returned</td><td class="right">{{ \App\Support\Money::format($sale->change_amount) }}</td></tr>
    @endif
    @if((float) $sale->outstanding_balance > 0 && ($v['show_outstanding'] ?? true))
        <tr><td class="muted">Outstanding</td><td class="right">{{ \App\Support\Money::format($sale->outstanding_balance) }}</td></tr>
    @endif
    @if(($v['show_payment_method'] ?? false) && !empty($sale->payment_method))
        <tr><td class="muted">Payment Method</td><td class="right">{{ ucfirst($sale->payment_method) }}</td></tr>
    @endif
</table>

@if((!empty($sale->notes) || !empty($t['footer_text']) || !empty($t['terms'])))
<div class="terms">
    @if(!empty($sale->notes) && ($v['show_terms'] ?? true))<div><strong>Notes:</strong> {{ $sale->notes }}</div>@endif
    @if(!empty($t['footer_text']) && ($v['show_footer_text'] ?? true))<div>{{ $t['footer_text'] }}</div>@endif
    @if(!empty($t['terms']) && ($v['show_terms'] ?? true))<div>{{ $t['terms'] }}</div>@endif
</div>
@endif

@if($v['show_signatures'] ?? false)
<table class="signatures">
    <tr>
        <td><div class="sig-line">Customer Signature</div></td>
        <td><div class="sig-line">Authorized Signature</div></td>
        <td><div class="sig-line">Received By</div></td>
    </tr>
</table>
@endif

@if($v['show_print_date'] ?? false)
<div class="muted small center">Printed {{ now()->format('d M Y, h:i A') }}</div>
@endif

{{-- Inline, not fixed: a fixed footer repeats on every page and would print a
     neighbouring invoice's number in a multi-document PDF. --}}
<div class="muted small center" style="margin-top: 10px;">
    {{ $b['business_name'] ?? 'Invenos' }} @if($v['show_document_number'] ?? true)· {{ $sale->invoice_number }}@endif
</div>
