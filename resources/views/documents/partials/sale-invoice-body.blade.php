{{-- Sale invoice body. Shared by the single-invoice and multi-invoice PDFs. --}}
<div class="brand-bar"></div>

<table class="header">
    <tr>
        <td width="62%">
            <div class="biz-name">{{ $settings['business']['business_name'] ?? 'Invenos' }}</div>
            @if(!empty($settings['business']['address']))<div class="muted small">{{ $settings['business']['address'] }}</div>@endif
            @if(!empty($settings['business']['phone']))<div class="muted small">{{ $settings['business']['phone'] }}</div>@endif
            @if(!empty($settings['business']['email']))<div class="muted small">{{ $settings['business']['email'] }}</div>@endif
            @if(!empty($settings['business']['website']))<div class="muted small">{{ $settings['business']['website'] }}</div>@endif
        </td>
        <td width="38%">
            <div class="doc-title">{{ $settings['receipt']['sale_title'] ?? 'SALE INVOICE' }}</div>
            <div class="meta">
                <span><strong>{{ $sale->invoice_number }}</strong></span>
                <span>{{ \Illuminate\Support\Carbon::parse($sale->date)->format('d M Y') }}</span>
                <span class="badge {{ $sale->payment_status === 'paid' ? 'paid' : ($sale->payment_status === 'partial' ? 'partial' : 'unpaid') }}">{{ strtoupper($sale->payment_status) }}</span>
            </div>
        </td>
    </tr>
</table>

<div class="section">
    <table>
        <tr>
            <td width="60%">
                <div class="label">Billed To</div>
                <div class="party">{{ $sale->customer->name ?? $sale->customer_name }}</div>
                @if($sale->customer?->phone)<div class="muted small">{{ $sale->customer->phone }}</div>@endif
                @if($sale->customer?->address)<div class="muted small">{{ $sale->customer->address }}</div>@endif
            </td>
            <td width="40%" class="right">
                <div class="label">Prepared By</div>
                <div class="small">{{ $sale->created_by ?: 'System' }}</div>
                @if($sale->source)<div class="muted small">Source: {{ ucfirst($sale->source) }}</div>@endif
            </td>
        </tr>
    </table>
</div>

<table class="items section">
    <thead>
        <tr>
            <th width="5%">#</th>
            <th width="43%">Product</th>
            <th width="12%">Unit</th>
            <th width="10%" class="right">Qty</th>
            <th width="15%" class="right">Price</th>
            <th width="15%" class="right">Total</th>
        </tr>
    </thead>
    <tbody>
        @foreach($sale->items as $i => $item)
        <tr>
            <td class="muted">{{ $i + 1 }}</td>
            <td>{{ $item->product_name }}</td>
            <td class="muted">{{ $item->packaging_name ?: 'Unit' }}</td>
            <td class="right">{{ rtrim(rtrim(number_format((float) $item->base_quantity, 3, '.', ''), '0'), '.') }}</td>
            <td class="right">{{ number_format((float) $item->unit_price, 0) }}</td>
            <td class="right">{{ number_format((float) $item->total, 0) }}</td>
        </tr>
        @endforeach
    </tbody>
</table>

<table class="totals">
    <tr><td class="muted">Subtotal</td><td class="right">{{ number_format((float) $sale->subtotal, 0) }}</td></tr>
    @if((float) $sale->discount > 0)
    <tr><td class="muted">Discount</td><td class="right">-{{ number_format((float) $sale->discount, 0) }}</td></tr>
    @endif
    <tr class="grand"><td>Total</td><td class="right">{{ $settings['business']['currency_symbol'] ?? 'Rs.' }} {{ number_format((float) $sale->grand_total, 0) }}</td></tr>
    <tr><td class="muted">Paid</td><td class="right">{{ number_format((float) $sale->amount_paid, 0) }}</td></tr>
    @if((float) $sale->outstanding_balance > 0)
    <tr><td class="muted">Outstanding</td><td class="right">{{ number_format((float) $sale->outstanding_balance, 0) }}</td></tr>
    @endif
</table>

@if(!empty($sale->notes) || !empty($settings['receipt']['footer_text']))
<div class="terms">
    @if(!empty($sale->notes))<div><strong>Notes:</strong> {{ $sale->notes }}</div>@endif
    @if(!empty($settings['receipt']['footer_text']))<div>{{ $settings['receipt']['footer_text'] }}</div>@endif
</div>
@endif

<table class="signatures">
    <tr>
        <td><div class="sig-line">Customer Signature</div></td>
        <td><div class="sig-line">Authorized Signature</div></td>
        <td><div class="sig-line">Received By</div></td>
    </tr>
</table>

{{-- Inline, not fixed: a fixed footer repeats on every page and would print a
     neighbouring invoice's number in a multi-document PDF. --}}
<div class="muted small center" style="margin-top: 10px;">
    {{ $settings['business']['business_name'] ?? 'Invenos' }} · {{ $sale->invoice_number }}
</div>
