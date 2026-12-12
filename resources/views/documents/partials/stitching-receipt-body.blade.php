{{-- Stitching order receipt (sheet paper).

     Everything here is the order's own snapshot: garment names, measurement
     labels/units/values, customer name and phone, and the terms that were in
     force when the order was taken. Nothing is read from the customer's
     current profile or the garment type's current definition.
--}}
@php($v = $document['config']['visibility'])
@php($b = $document['branding'])
@php($t = $document['config']['text'])
@php($title = $t['document_title'] ?? 'STITCHING ORDER')
@php($refundDue = $order->isCancelled() ? (float) $order->paid_amount : 0.0)

<div class="brand-bar"></div>

<table class="header">
    <tr>
        <td width="62%">
            @include('documents.partials.business-identity', ['b' => $b, 'v' => $v, 'branding' => $document['config']['branding']])
        </td>
        <td width="38%">
            <div class="doc-title">{{ strtoupper($title) }}</div>
            <div class="meta">
                @if($v['show_document_number'] ?? true)<span><strong>{{ $order->order_number }}</strong></span>@endif
                @if($v['show_date'] ?? true)
                    <span>{{ \Illuminate\Support\Carbon::parse($order->order_date)->format('d M Y') }}</span>
                @endif
                @if(($v['show_time'] ?? false) && $order->created_at)
                    <span>{{ \Illuminate\Support\Carbon::parse($order->created_at)->format('h:i A') }}</span>
                @endif
                <span>Priority: {{ $order->priority->label() }}</span>
                @if($v['show_payment_status'] ?? true)
                    <span class="badge {{ $order->payment_status->value === 'paid' ? 'paid' : ($order->payment_status->value === 'partial' ? 'partial' : 'unpaid') }}">
                        {{ strtoupper($order->payment_status->value) }}
                    </span>
                @endif
                @if($order->isCancelled())
                    <span class="badge unpaid">CANCELLED</span>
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
                    <div class="label">Customer</div>
                    <div class="party">{{ $order->customer_name }}</div>
                    @if($order->customer_phone && ($v['show_party_phone'] ?? true))
                        <div class="muted small">{{ $order->customer_phone }}</div>
                    @endif
                    @if($order->contact?->address && ($v['show_party_address'] ?? false))
                        <div class="muted small">{{ $order->contact->address }}</div>
                    @endif
                @endif
            </td>
            <td width="40%" class="right">
                <div class="label">Expected Delivery</div>
                <div class="party">{{ \Illuminate\Support\Carbon::parse($order->expected_delivery_date)->format('d M Y') }}</div>
                <div class="muted small">Order date: {{ \Illuminate\Support\Carbon::parse($order->order_date)->format('d M Y') }}</div>
                @if($v['show_prepared_by'] ?? true)
                    <div class="muted small">Taken by: {{ $order->created_by ?: 'System' }}</div>
                @endif
            </td>
        </tr>
    </table>
</div>

<div class="section">
    @foreach($order->items as $index => $item)
        <div style="border: 1px solid #e5e7eb; border-radius: 4px; padding: 8px 10px; margin-bottom: 8px;">
            <table>
                <tr>
                    <td>
                        <strong>{{ $index + 1 }}. {{ $item->garment_name }}</strong>
                        <span class="muted small">× {{ $item->quantity }} @ {{ \App\Support\Money::format($item->unit_price) }}</span>
                    </td>
                    <td class="right"><strong>{{ \App\Support\Money::format($item->line_total) }}</strong></td>
                </tr>
            </table>

            @if(!empty($item->measurements))
                <table style="margin-top: 5px; font-size: 9.5px;">
                    @foreach(array_chunk($item->measurements, 3) as $measurementRow)
                        <tr>
                            @foreach($measurementRow as $measurement)
                                <td width="33%">
                                    <span class="muted">{{ $measurement['label'] }}:</span>
                                    <strong>{{ $measurement['value'] }}</strong> {{ $measurement['unit'] }}
                                </td>
                            @endforeach
                            @for($i = count($measurementRow); $i < 3; $i++)
                                <td width="33%"></td>
                            @endfor
                        </tr>
                    @endforeach
                </table>
            @endif

            @if($item->fabric_description || $item->design_notes || $item->item_notes)
                <div class="small" style="margin-top: 4px; color: #4b5563;">
                    @if($item->fabric_description)<div><strong>Fabric:</strong> {{ $item->fabric_description }}</div>@endif
                    @if($item->design_notes)<div><strong>Design:</strong> {{ $item->design_notes }}</div>@endif
                    @if($item->item_notes)<div><strong>Notes:</strong> {{ $item->item_notes }}</div>@endif
                </div>
            @endif
        </div>
    @endforeach
</div>

<table class="totals">
    <tr><td class="muted">Stitching Charges</td><td class="right">{{ \App\Support\Money::format($order->stitching_charges) }}</td></tr>
    @if((float) $order->additional_charges > 0)
        <tr><td class="muted">Additional Charges</td><td class="right">{{ \App\Support\Money::format($order->additional_charges) }}</td></tr>
    @endif
    @if((float) $order->discount > 0 && ($v['show_discount'] ?? true))
        <tr><td class="muted">Discount</td><td class="right">-{{ \App\Support\Money::format($order->discount) }}</td></tr>
    @endif
    <tr class="grand"><td>Total</td><td class="right">{{ \App\Support\Money::format($order->total_amount) }}</td></tr>
    @if($v['show_amount_applied'] ?? true)
        <tr><td class="muted">Amount Paid</td><td class="right">{{ \App\Support\Money::format($order->paid_amount) }}</td></tr>
    @endif
    @if($v['show_outstanding'] ?? true)
        <tr><td class="muted">Remaining Balance</td><td class="right">{{ \App\Support\Money::format($order->outstanding_balance) }}</td></tr>
    @endif
    @if($refundDue > 0)
        <tr><td class="muted"><strong>Refund Due</strong></td><td class="right"><strong>{{ \App\Support\Money::format($refundDue) }}</strong></td></tr>
    @endif
</table>

@if($order->customer_instructions)
    <div class="section">
        <div class="label">Customer Instructions</div>
        <div class="small">{{ $order->customer_instructions }}</div>
    </div>
@endif

@if($order->terms_snapshot && ($v['show_terms'] ?? true))
    <div class="terms">
        <div class="label">Terms &amp; Conditions</div>
        <div>{{ $order->terms_snapshot }}</div>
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
@else
    <table class="signatures">
        <tr>
            <td width="50%"><div class="sig-line">Customer Acknowledgment</div></td>
            <td width="50%"><div class="sig-line">Authorized Signature</div></td>
        </tr>
    </table>
@endif

@if(!empty($t['footer_text']) && ($v['show_footer_text'] ?? true))
    <div class="muted small center" style="margin-top: 10px;">{{ $t['footer_text'] }}</div>
@endif

@if($v['show_print_date'] ?? false)
    <div class="muted small center">Printed {{ now()->format('d M Y, h:i A') }}</div>
@endif

<div class="muted small center" style="margin-top: 10px;">
    {{ $b['business_name'] ?? 'Invenos' }} @if($v['show_document_number'] ?? true)· {{ $order->order_number }}@endif
</div>
