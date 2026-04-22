import React from 'react';
import { Stack, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { formatISO, startOfDay, subDays } from 'date-fns';

export type DatePreset = 'today' | '7d' | '30d' | 'custom';

export interface DateRangeValue {
  preset: DatePreset;
  dateFrom: string;
  dateTo: string;
}

function computePreset(preset: Exclude<DatePreset, 'custom'>): { dateFrom: string; dateTo: string } {
  const now = new Date();
  if (preset === 'today') {
    return {
      dateFrom: formatISO(startOfDay(now)),
      dateTo: formatISO(now),
    };
  }
  if (preset === '7d') {
    return {
      dateFrom: formatISO(startOfDay(subDays(now, 6))),
      dateTo: formatISO(now),
    };
  }
  return {
    dateFrom: formatISO(startOfDay(subDays(now, 29))),
    dateTo: formatISO(now),
  };
}

export function createDefaultDateRange(): DateRangeValue {
  const value = computePreset('30d');
  return {
    preset: '30d',
    ...value,
  };
}

export function DateRangeFilter({
  value,
  onChange,
}: {
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
}): React.ReactElement {
  return (
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
      <ToggleButtonGroup
        color="primary"
        exclusive
        value={value.preset}
        onChange={(_event, preset: DatePreset | null) => {
          if (!preset) {
            return;
          }
          if (preset === 'custom') {
            onChange({ ...value, preset });
            return;
          }
          onChange({ preset, ...computePreset(preset) });
        }}
      >
        <ToggleButton value="today">Сегодня</ToggleButton>
        <ToggleButton value="7d">Последние 7 дней</ToggleButton>
        <ToggleButton value="30d">Последние 30 дней</ToggleButton>
        <ToggleButton value="custom">Произвольный</ToggleButton>
      </ToggleButtonGroup>
      <TextField
        label="Date from"
        type="datetime-local"
        value={value.dateFrom.slice(0, 16)}
        InputLabelProps={{ shrink: true }}
        onChange={(event) =>
          onChange({
            ...value,
            preset: 'custom',
            dateFrom: new Date(event.target.value).toISOString(),
          })
        }
      />
      <TextField
        label="Date to"
        type="datetime-local"
        value={value.dateTo.slice(0, 16)}
        InputLabelProps={{ shrink: true }}
        onChange={(event) =>
          onChange({
            ...value,
            preset: 'custom',
            dateTo: new Date(event.target.value).toISOString(),
          })
        }
      />
    </Stack>
  );
}
