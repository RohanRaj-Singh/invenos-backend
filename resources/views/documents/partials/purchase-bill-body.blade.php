{{-- Purchase bill body, used by the bulk purchase PDF. Mirrors the warehouse
     purchase (not a sales invoice): supplier, pack quantities, unit cost. --}}
<div class="brand-bar"></div>

<table class="header">
    <tr>
        <td width="62%">
            <div class="biz-name">{{ $settings['business']['business_name'] ?? 'Invenos' }}</div>
            @if(!empty($settings['business']['address']))<div class="muted small">{{ $settings['business']['address'] }}</div>@endif
            @if(!empty($settings['business']['phone']))<div class="muted small">{{ $settings['business']['phone'] }}</div>@endif
            @if(!empty($settings['business']['email']))<div class="muted small">{{ $settings['business']['email'] }}</div>@endif
        </td>
        <td width="38%">
            <div class="doc-title">{{ $settings['receipt']['purchase_title'] ?? 'PURCHASE BILL' }}</div>
            <div class="meta">
                <span><strong>{{ $purchase->invoice_ref }}</strong></span>
                <span>{{ \Illuminate\Support\Carbon::parse($purchase->date)->format('d M Y') }}</span>
                <span class="badge {{ $purchase->payment_status === 'paid' ? 'paid' : ($purchase->payment_status === 'partial' ? 'partial' : 'unpaid') }}">{{ strtoupper($purchase->payment_status) }}</span>
            </div>
        </td>
    </tr>
</table>

<div class="section">
    <table>
        <tr>
            <td width="60%">
                <div class="label">Supplier</div>
                <div class="party">{{ $purchase->supplier->name ?? $purchase->supplier_name }}</div>
                @if($purchase->supplier?->phone)<div class="muted small">{{ $purchase->supplier->phone }}</div>@endif
                @if($purchase->supplier?->address)<div class="muted small">{{ $purchase->supplier->address }}</div>@endif
            </td>
            <td width="40%" class="right">
                <div class="label">Received By</div>
                <div class="small">{{ $purchase->created_by ?: 'System' }}</div>
                @if($purchase->status)<div class="muted small">Status: {{ ucfirst($purchase->status) }}</div>@endif
            </td>
        </tr>
    </table>
</div>

<table class="items section">
    <thead>
        <tr>
            <th width="5%">#</th>
            <th width="41%">Product</th>
            <th width="14%">Pack</th>
            <th width="10%" class="right">Qty</th>
            <th width="15%" class="right">Unit Cost</th>
            <th width="15%" class="right">Total</th>
        </tr>
    </thead>
    <tbody>
        @foreach($purchase->items as $i => $item)
        <tr>
            <td class="muted">{{ $i + 1 }}</td>
            <td>{{ $item->product_name }}</td>
            <td class="muted">{{ $item->purchase_pack_name ?: ($item->base_unit_name ?: 'Unit') }}</td>
            <td class="right">{{ rtrim(rtrim(number_format((float) $item->purchase_quantity, 3, '.', ''), '0'), '.') }}</td>
            <td class="right">{{ number_format((float) $item->unit_cost, 0) }}</td>
            <td class="right">{{ number_format((float) $item->total_cost, 0) }}</td>
        </tr>
        @endforeach
    </tbody>
</table>

<table class="totals">
    <tr><td class="muted">Subtotal</td><td class="right">{{ number_format((float) $purchase->subtotal, 0) }}</td></tr>
    @if((float) $purchase->discount > 0)
    <tr><td class="muted">Discount</td><td class="right">-{{ number_format((float) $purchase->discount, 0) }}</td></tr>
    @endif
    <tr class="grand"><td>Total</td><td class="right">{{ $settings['business']['currency_symbol'] ?? 'Rs.' }} {{ number_format((float) $purchase->total_amount, 0) }}</td></tr>
    <tr><td class="muted">Paid</td><td class="right">{{ number_format((float) $purchase->amount_paid, 0) }}</td></tr>
    @if((float) $purchase->outstanding_balance > 0)
    <tr><td class="muted">Outstanding</td><td class="right">{{ number_format((float) $purchase->outstanding_balance, 0) }}</td></tr>
    @endif
</table>

@if(!empty($purchase->notes))
<div class="terms"><div><strong>Notes:</strong> {{ $purchase->notes }}</div></div>
@endif

<table class="signatures">
    <tr>
        <td><div class="sig-line">Supplier Signature</div></td>
        <td><div class="sig-line">Authorized Signature</div></td>
        <td><div class="sig-line">Received By</div></td>
    </tr>
</table>

<div class="muted small center" style="margin-top: 10px;">
    {{ $settings['business']['business_name'] ?? 'Invenos' }} · {{ $purchase->invoice_ref }}
</div>
