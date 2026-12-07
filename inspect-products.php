<?php

require __DIR__ . '/vendor/autoload.php';
$app = require __DIR__ . '/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

echo '--- companies ---' . PHP_EOL;
foreach (App\Models\Company::pluck('name', 'id') as $id => $name) {
    $count = App\Models\Product::where('company_id', $id)->count();
    echo "  {$id}: {$name} -> {$count} products" . PHP_EOL;
    if ($count > 0) {
        foreach (App\Models\Product::where('company_id', $id)->limit(8)->get() as $p) {
            $units = $p->sellingUnits()->get()
                ->map(fn ($u) => $u->name . '(' . $u->quantity . ')')->implode(', ');
            echo '     - ' . $p->name . ' | stock=' . $p->stock_quantity . ' | units: ' . $units . PHP_EOL;
        }
    }
}
