<?php

require __DIR__ . '/vendor/autoload.php';
$app = require __DIR__ . '/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\DB;

foreach ([6, 8] as $id) {
    $s = DB::table('sales')->where('id', $id)->first([
        'invoice_number', 'customer_name', 'subtotal', 'discount', 'grand_total',
        'amount_tendered', 'amount_paid', 'change_amount', 'advance_amount',
        'outstanding_balance', 'payment_status',
    ]);
    echo "=== sale {$id}: {$s->invoice_number} ({$s->customer_name}) [{$s->payment_status}] ===" . PHP_EOL;
    echo "  subtotal={$s->subtotal} discount={$s->discount} total={$s->grand_total}" . PHP_EOL;
    echo "  tendered={$s->amount_tendered} applied={$s->amount_paid} advance={$s->advance_amount} change={$s->change_amount} outstanding={$s->outstanding_balance}" . PHP_EOL;
    foreach (DB::table('sale_items')->where('sale_id', $id)->get(['product_name', 'packaging_name', 'packaging_quantity', 'base_quantity', 'unit_price', 'discount_pct', 'discount_amount', 'total']) as $i) {
        echo "  - {$i->product_name} | unit={$i->packaging_name} | pkgQty={$i->packaging_quantity} baseQty={$i->base_quantity} | price={$i->unit_price} | disc%={$i->discount_pct} discAmt={$i->discount_amount} | total={$i->total}" . PHP_EOL;
    }
    echo PHP_EOL;
}
