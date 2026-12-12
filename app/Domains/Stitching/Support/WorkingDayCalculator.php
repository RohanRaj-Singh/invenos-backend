<?php

namespace App\Domains\Stitching\Support;

use Carbon\CarbonImmutable;
use InvalidArgumentException;

/**
 * Adds working days to a date.
 *
 * A stitching promise is "five working days", not "five calendar days": the
 * shop's closed weekdays and its holidays are skipped. The calendar is a
 * company setting, so the calculator takes it as arguments and stays pure.
 */
class WorkingDayCalculator
{
    /**
     * @param  int[]  $workingDays  ISO weekdays (1 = Monday … 7 = Sunday).
     * @param  string[]  $holidays  Dates in Y-m-d.
     */
    public function addWorkingDays(
        CarbonImmutable $start,
        int $days,
        array $workingDays,
        array $holidays = [],
    ): CarbonImmutable {
        if ($days < 0) {
            throw new InvalidArgumentException('Working days cannot be negative.');
        }

        $workingDays = $this->normaliseWorkingDays($workingDays);
        $holidays = $this->normaliseHolidays($holidays);

        $date = $start->startOfDay();
        $added = 0;

        while ($added < $days) {
            $date = $date->addDay();

            if ($this->isWorkingDay($date, $workingDays, $holidays)) {
                $added++;
            }
        }

        return $date;
    }

    /**
     * @param  int[]  $workingDays
     * @param  string[]  $holidays
     */
    public function isWorkingDay(CarbonImmutable $date, array $workingDays, array $holidays = []): bool
    {
        $workingDays = $this->normaliseWorkingDays($workingDays);
        $holidays = $this->normaliseHolidays($holidays);

        return in_array($date->isoWeekday(), $workingDays, true)
            && ! in_array($date->toDateString(), $holidays, true);
    }

    /**
     * @param  int[]  $workingDays
     * @return int[]
     */
    private function normaliseWorkingDays(array $workingDays): array
    {
        $days = array_values(array_unique(array_filter(
            array_map('intval', $workingDays),
            fn (int $day) => $day >= 1 && $day <= 7,
        )));

        if ($days === []) {
            throw new InvalidArgumentException('At least one working day is required.');
        }

        sort($days);

        return $days;
    }

    /**
     * @param  string[]  $holidays
     * @return string[]
     */
    private function normaliseHolidays(array $holidays): array
    {
        return array_values(array_unique(array_filter(array_map(
            fn ($holiday) => CarbonImmutable::parse((string) $holiday)->toDateString(),
            $holidays,
        ))));
    }
}
