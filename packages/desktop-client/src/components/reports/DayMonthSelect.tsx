import { Select } from '@actual-app/components/select';
import { View } from '@actual-app/components/view';
import * as monthUtils from '@actual-app/core/shared/months';
import type { RollEvery } from '@actual-app/core/types/models';

import { useLocale } from '#hooks/useLocale';

type DayMonthSelectProps = {
  // 'MM-dd' when rolling every year, 'dd' when rolling every month
  value: string;
  rollEvery: RollEvery;
  onChange: (value: string) => void;
};

export function DayMonthSelect({
  value,
  rollEvery,
  onChange,
}: DayMonthSelectProps) {
  const locale = useLocale();

  if (rollEvery === 'month') {
    return (
      <Select
        value={value}
        onChange={onChange}
        options={toDayOptions(MONTHLY_DAYS)}
      />
    );
  }

  const [month, day] = value.split('-');

  return (
    <View style={{ flexDirection: 'row', gap: 5 }}>
      <Select
        value={day}
        onChange={newDay => onChange(`${month}-${newDay}`)}
        options={toDayOptions(getDaysInMonth(month))}
      />
      <Select
        value={month}
        onChange={newMonth => {
          // Clamp the day so that e.g. 31 Jan -> Feb becomes 28 Feb
          const days = getDaysInMonth(newMonth);
          onChange(`${newMonth}-${days.includes(day) ? day : days.at(-1)}`);
        }}
        options={Array.from({ length: 12 }, (_, i) => {
          const m = String(i + 1).padStart(2, '0');
          return [m, monthUtils.format(`2017-${m}`, 'MMMM', locale)];
        })}
      />
    </View>
  );
}

function toDayOptions(days: string[]): Array<[string, string]> {
  return days.map(d => [d, String(Number(d))]);
}

function getDays(count: number) {
  return Array.from({ length: count }, (_, i) =>
    String(i + 1).padStart(2, '0'),
  );
}

// Uses a non-leap year so the chosen day exists every year
function getDaysInMonth(month: string) {
  return getDays(Number(monthUtils.lastDayOfMonth(`2017-${month}`).slice(8)));
}

// Capped at 28 so the chosen day exists in every month
const MONTHLY_DAYS = getDays(28);
