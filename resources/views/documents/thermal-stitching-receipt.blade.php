<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{{ $order->order_number }} — {{ $document['branding']['business_name'] ?? 'Invenos' }}</title>
@include('documents.partials.styles')
</head>
<body>
{{-- Thermal stitching slip.

     Independently composed for a narrow roll: one column, no signature block,
     compact measurement lines. It is not the A4 receipt scaled down. Values
     come from the order's snapshots, never from the current profile.
--}}
@php($v = $document['config']['visibility'])
@php($b = $document['branding'])
@php($t = $document['config']['text'])
@php($refundDue = $order->isCancelled() ? (float) $order->paid_amount : 0.0)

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
        <div class="t-muted t-center">STITCHING ORDER</div>
        @if(!empty($t['header_text']) && ($v['show_header_text'] ?? true))
            <div class="t-muted t-center">{{ $t['header_text'] }}</div>
        @endif
    </div>

    <div class="t-meta">
        <div class="t-row"><span>Order</span><span class="t-strong">{{ $order->order_number }}</span></div>
        <div class="t-row"><span>Date</span><span>{{ \Illuminate\Support\Carbon::parse($order->order_date)->format('d M Y') }}</span></div>
        @if($order->created_at)
            <div class="t-row"><span>Time</span><span>{{ \Illuminate\Support\Carbon::parse($order->created_at)->format('h:i A') }}</span></div>
        @endif
        <div class="t-row"><span>Customer</span><span>{{ $order->customer_name }}</span></div>
        @if($order->customer_phone)
            <div class="t-row"><span>Phone</span><span>{{ $order->customer_phone }}</span></div>
        @endif
        <div class="t-row"><span>Delivery</span><span class="t-strong">{{ \Illuminate\Support\Carbon::parse($order->expected_delivery_date)->format('d M Y') }}</span></div>
        <div class="t-row"><span>Priority</span><span>{{ $order->priority->label() }}</span></div>
        @if($order->isCancelled())
            <div class="t-row"><span>Status</span><span class="t-strong">CANCELLED</span></div>
        @endif
    </div>

    <div class="t-rule t-strong"></div>

    @foreach($order->items as $item)
        <div class="t-item">
            <div class="t-item-line">
                <span class="t-item-name">{{ $item->garment_name }} × {{ $item->quantity }}</span>
                <span class="t-strong">{{ \App\Support\Money::format($item->line_total) }}</span>
            </div>
            @foreach($item->measurements ?? [] as $measurement)
                <div class="t-row">
                    <span>{{ $measurement['label'] }}</span>
                    <span>{{ $measurement['value'] }} {{ $measurement['unit'] }}</span>
                </div>
            @endforeach
            @if($item->fabric_description || $item->design_notes)
                <div class="t-muted">
                    @if($item->fabric_description)Fabric: {{ $item->fabric_description }}@endif
                    @if($item->design_notes) Design: {{ $item->design_notes }}@endif
                </div>
            @endif
        </div>
    @endforeach

    <div class="t-rule t-strong"></div>

    <div class="t-totals">
        <div class="t-row"><span>Stitching</span><span>{{ \App\Support\Money::format($order->stitching_charges) }}</span></div>
        @if((float) $order->additional_charges > 0)
            <div class="t-row"><span>Additional</span><span>{{ \App\Support\Money::format($order->additional_charges) }}</span></div>
        @endif
        @if((float) $order->discount > 0)
            <div class="t-row"><span>Discount</span><span>−{{ \App\Support\Money::format($order->discount) }}</span></div>
        @endif
        <div class="t-row t-grand"><span>TOTAL</span><span>{{ \App\Support\Money::format($order->total_amount) }}</span></div>
        <div class="t-row"><span>Paid</span><span>{{ \App\Support\Money::format($order->paid_amount) }}</span></div>
        <div class="t-row t-strong"><span>Balance</span><span>{{ \App\Support\Money::format($order->outstanding_balance) }}</span></div>
        @if($refundDue > 0)
            <div class="t-row t-strong"><span>Refund due</span><span>{{ \App\Support\Money::format($refundDue) }}</span></div>
        @endif
    </div>

    @if($order->customer_instructions)
        <div class="t-rule"></div>
        <div class="t-muted t-notes"><strong>Instructions:</strong> {{ $order->customer_instructions }}</div>
    @endif

    @if($order->terms_snapshot && ($v['show_terms'] ?? true))
        <div class="t-rule"></div>
        <div class="t-muted t-notes">{{ $order->terms_snapshot }}</div>
    @endif

    <div class="t-rule"></div>

    @if(!empty($t['footer_text']) && ($v['show_footer_text'] ?? true))
        <div class="t-muted t-center">{{ $t['footer_text'] }}</div>
    @endif
    @if($v['show_print_date'] ?? false)
        <div class="t-muted t-center">Printed {{ now()->format('d M Y, h:i A') }}</div>
    @endif
</div>
</body>
</html>
