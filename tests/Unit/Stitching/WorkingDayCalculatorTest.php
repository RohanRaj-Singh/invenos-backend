<?php

namespace Tests\Unit\Stitching;

use App\Domains\Stitching\Support\WorkingDayCalculator;
use Carbon\CarbonImmutable;
use InvalidArgumentException;
use PHPUnit\Framework\TestCase;

class WorkingDayCalculatorTest extends TestCase
{
    /** Monday–Saturday shop week. */
    private const SHOP_WEEK = [1, 2, 3, 4, 5, 6];

    public function test_skips_sunday(): void
    {
        // Tue 1 Dec 2026 + 5 working days: Wed, Thu, Fri, Sat, (skip Sun), Mon.
        $result = (new WorkingDayCalculator)->addWorkingDays(
            CarbonImmutable::parse('2026-12-01'),
            5,
            self::SHOP_WEEK,
        );

        $this->assertSame('2026-12-07', $result->toDateString());
    }

    public function test_skips_holidays(): void
    {
        $result = (new WorkingDayCalculator)->addWorkingDays(
            CarbonImmutable::parse('2026-12-01'),
            5,
            self::SHOP_WEEK,
            ['2026-12-07', '2026-12-02'],
        );

        // Wed is a holiday, Mon is a holiday: Thu, Fri, Sat, Tue, Wed.
        $this->assertSame('2026-12-09', $result->toDateString());
    }

    public function test_monday_to_friday_calendar_crosses_weekend(): void
    {
        $result = (new WorkingDayCalculator)->addWorkingDays(
            CarbonImmutable::parse('2026-12-04'),
            1,
            [1, 2, 3, 4, 5],
        );

        $this->assertSame('2026-12-07', $result->toDateString());
    }

    public function test_zero_days_returns_the_start_date(): void
    {
        $result = (new WorkingDayCalculator)->addWorkingDays(
            CarbonImmutable::parse('2026-12-01 15:30'),
            0,
            self::SHOP_WEEK,
        );

        $this->assertSame('2026-12-01', $result->toDateString());
    }

    public function test_is_working_day_checks_weekday_and_holiday(): void
    {
        $calculator = new WorkingDayCalculator;
        $friday = CarbonImmutable::parse('2026-12-11');

        $this->assertTrue($calculator->isWorkingDay($friday, self::SHOP_WEEK));
        $this->assertFalse($calculator->isWorkingDay($friday, self::SHOP_WEEK, ['2026-12-11']));
        // Saturday is part of a Mon–Sat shop week; Sunday is not.
        $this->assertTrue($calculator->isWorkingDay($friday->addDays(1), self::SHOP_WEEK));
        $this->assertFalse($calculator->isWorkingDay($friday->addDays(2), self::SHOP_WEEK));
    }

    public function test_empty_working_week_is_rejected(): void
    {
        $this->expectException(InvalidArgumentException::class);

        (new WorkingDayCalculator)->addWorkingDays(CarbonImmutable::parse('2026-12-01'), 1, []);
    }
}
