{{-- Thermal counter receipt.
     Renders from the resolved document context. A roll has no page height of
     its own: this document is one narrow column whose length is however long
     the content is, so there is no header art, no multi-column table and no
     signature block. Financial values come from the sale's own snapshot.
--}}
@php($v = $document['config']['visibility'])
@php($b = $document['branding'])
@php($t = $document['config']['text'])
@php($currency = $b['currency_symbol'] ?? 'Rs.')
@php($title = $t['document_title'] ?? ($b['document_title'] ?? 'RECEIPT'))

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
        @if(!empty($b['tax_number']) && ($v['show_tax_number'] ?? false))<div class="t-muted">NTN: {{ $b['tax_number'] }}</div>@endif
        <div class="t-rule"></div>
        @if(!empty($t['header_text']) && ($v['show_header_text'] ?? true))
            <div class="t-muted t-center">{{ $t['header_text'] }}</div>
            <div class="t-rule"></div>
        @endif
    </div>

    <div class="t-meta">
        @if($v['show_document_number'] ?? true)
            <div class="t-row"><span>Receipt</span><span class="t-strong">{{ $sale->invoice_number }}</span></div>
        @endif
        @if($v['show_date'] ?? true)
            <div class="t-row"><span>Date</span><span>{{ \Illuminate\Support\Carbon::parse($sale->date)->format('d M Y') }}</span></div>
        @endif
        @if(($v['show_time'] ?? false) && $sale->created_at)
            <div class="t-row"><span>Time</span><span>{{ \Illuminate\Support\Carbon::parse($sale->created_at)->format('h:i A') }}</span></div>
        @endif
        @if(($v['show_party_name'] ?? true) && ($sale->customer->name ?? $sale->customer_name))
            <div class="t-row"><span>Customer</span><span>{{ $sale->customer->name ?? $sale->customer_name }}</span></div>
        @endif
        @if(($v['show_party_phone'] ?? true) && $sale->customer?->phone)
            <div class="t-row"><span>Phone</span><span>{{ $sale->customer->phone }}</span></div>
        @endif
        @if(($v['show_prepared_by'] ?? true) && $sale->created_by)
            <div class="t-row"><span>Served by</span><span>{{ $sale->created_by }}</span></div>
        @endif
    </div>

    <div class="t-rule t-strong"></div>

    <div class="t-items">
        @foreach($sale->items as $item)
            <div class="t-item">
                <div class="t-item-name">{{ $item->product_name }}</div>
                @if(($v['show_item_barcode'] ?? false) && !empty($item->product?->barcode ?? $item->barcode))
                    <div class="t-item-barcode">{{ $item->product?->barcode ?? $item->barcode }}</div>
                @endif
                <div class="t-item-line">
                    <span>
                        {{ rtrim(rtrim(number_format((float) $item->packaging_quantity, 3, '.', ''), '0'), '.') }}
                        @if($v['show_item_unit'] ?? true){{ ' '.($item->packaging_name ?: 'Unit') }}@endif
                        @if($v['show_item_price'] ?? true)@ {{ \App\Support\Money::format($item->unit_price) }}@endif
                        @if(($v['show_item_discount'] ?? true) && ((float) ($item->discount_pct ?? 0) > 0 || (float) ($item->discount_amount ?? 0) > 0))
                            &nbsp;−{{ (float) ($item->discount_pct ?? 0) > 0
                                ? rtrim(rtrim(number_format((float) $item->discount_pct, 2, '.', ''), '0'), '.').'%'
                                : $currency.' '.\App\Support\Money::format($item->discount_amount) }}
                        @endif
                    </span>
                    <span class="t-strong">{{ \App\Support\Money::format($item->total) }}</span>
                </div>
            </div>
        @endforeach
    </div>

    <div class="t-rule t-strong"></div>

    <div class="t-totals">
        @if($v['show_subtotal'] ?? true)
            <div class="t-row"><span>Subtotal</span><span>{{ \App\Support\Money::format($sale->subtotal) }}</span></div>
        @endif
        @if((float) $sale->discount > 0 && ($v['show_discount'] ?? true))
            <div class="t-row"><span>Discount</span><span>−{{ \App\Support\Money::format($sale->discount) }}</span></div>
        @endif
        @if($v['show_grand_total'] ?? true)
            <div class="t-row t-grand"><span>TOTAL</span><span>{{ \App\Support\Money::format($sale->grand_total) }}</span></div>
        @endif
        @if((float) ($sale->amount_tendered ?? 0) > 0 && ($v['show_amount_tendered'] ?? true))
            <div class="t-row"><span>Tendered</span><span>{{ \App\Support\Money::format($sale->amount_tendered) }}</span></div>
        @endif
        @if($v['show_amount_applied'] ?? true)
            <div class="t-row"><span>Paid</span><span>{{ \App\Support\Money::format($sale->amount_paid) }}</span></div>
        @endif
        @if((float) ($sale->advance_amount ?? 0) > 0 && ($v['show_advance'] ?? true))
            <div class="t-row"><span>Advance held</span><span>{{ \App\Support\Money::format($sale->advance_amount) }}</span></div>
        @endif
        @if((float) $sale->change_amount > 0 && ($v['show_change'] ?? true))
            <div class="t-row"><span>Change</span><span>{{ \App\Support\Money::format($sale->change_amount) }}</span></div>
        @endif
        @if((float) $sale->outstanding_balance > 0 && ($v['show_outstanding'] ?? true))
            <div class="t-row t-strong"><span>Outstanding</span><span>{{ \App\Support\Money::format($sale->outstanding_balance) }}</span></div>
        @endif
        @if(($v['show_payment_method'] ?? false) && !empty($sale->payment_method))
            <div class="t-row"><span>Method</span><span>{{ ucfirst($sale->payment_method) }}</span></div>
        @endif
        @if($v['show_payment_status'] ?? true)
            <div class="t-row"><span>Status</span><span>{{ strtoupper($sale->payment_status) }}</span></div>
        @endif
    </div>

    <div class="t-rule"></div>

    @if(!empty($sale->notes) && ($v['show_terms'] ?? true))
        <div class="t-muted t-notes">{{ $sale->notes }}</div>
    @endif
    @if(!empty($t['footer_text']) && ($v['show_footer_text'] ?? true))
        <div class="t-muted t-center">{{ $t['footer_text'] }}</div>
    @endif
    @if(!empty($t['terms']) && ($v['show_terms'] ?? true))
        <div class="t-muted t-notes">{{ $t['terms'] }}</div>
    @endif
    @if($v['show_print_date'] ?? false)
        <div class="t-muted t-center">Printed {{ now()->format('d M Y, h:i A') }}</div>
    @endif
</div>
