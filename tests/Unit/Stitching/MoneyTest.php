<?php

namespace Tests\Unit\Stitching;

use App\Domains\Stitching\Support\Money;
use InvalidArgumentException;
use PHPUnit\Framework\TestCase;

class MoneyTest extends TestCase
{
    public function test_addition_is_exact_for_binary_unfriendly_values(): void
    {
        $this->assertSame('0.30', Money::add('0.10', '0.20'));
        $this->assertSame('300.00', Money::sum(['100.10', '100.20', '99.70']));
    }

    public function test_multiplication_keeps_two_decimal_places(): void
    {
        $this->assertSame('333.33', Money::mul('111.11', 3));
        $this->assertSame('0.00', Money::mul('0.01', 0));
    }

    public function test_subtraction_and_comparison(): void
    {
        $this->assertSame('0.01', Money::sub('0.02', '0.01'));
        $this->assertSame(1, Money::compare('10.01', '10.00'));
        $this->assertSame(0, Money::compare('10.0', '10.00'));
        $this->assertSame(-1, Money::compare('9.99', '10.00'));
    }

    public function test_sign_helpers(): void
    {
        $this->assertTrue(Money::isNegative('-0.01'));
        $this->assertFalse(Money::isNegative('0.00'));
        $this->assertTrue(Money::isPositive('0.01'));
        $this->assertTrue(Money::isZero('0'));
    }

    public function test_max_never_returns_a_negative_floor(): void
    {
        $this->assertSame('0.00', Money::max('0', '-5.00'));
        $this->assertSame('12.50', Money::max('12.50', '3.00'));
    }

    public function test_rounds_half_up_to_two_places(): void
    {
        $this->assertSame('12.35', Money::of('12.345'));
        $this->assertSame('12.34', Money::of('12.344'));
        $this->assertSame('-12.35', Money::of('-12.345'));
    }

    public function test_rejects_non_numeric_input(): void
    {
        $this->expectException(InvalidArgumentException::class);
        Money::of('ten');
    }
}
