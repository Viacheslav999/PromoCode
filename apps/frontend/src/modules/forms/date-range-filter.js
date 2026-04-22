import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Stack, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { formatISO, startOfDay, subDays } from 'date-fns';
function computePreset(preset) {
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
export function createDefaultDateRange() {
    const value = computePreset('30d');
    return {
        preset: '30d',
        ...value,
    };
}
export function DateRangeFilter({ value, onChange, }) {
    return (_jsxs(Stack, { direction: { xs: 'column', md: 'row' }, spacing: 2, children: [_jsxs(ToggleButtonGroup, { color: "primary", exclusive: true, value: value.preset, onChange: (_event, preset) => {
                    if (!preset) {
                        return;
                    }
                    if (preset === 'custom') {
                        onChange({ ...value, preset });
                        return;
                    }
                    onChange({ preset, ...computePreset(preset) });
                }, children: [_jsx(ToggleButton, { value: "today", children: "\u0421\u0435\u0433\u043E\u0434\u043D\u044F" }), _jsx(ToggleButton, { value: "7d", children: "\u041F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0435 7 \u0434\u043D\u0435\u0439" }), _jsx(ToggleButton, { value: "30d", children: "\u041F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0435 30 \u0434\u043D\u0435\u0439" }), _jsx(ToggleButton, { value: "custom", children: "\u041F\u0440\u043E\u0438\u0437\u0432\u043E\u043B\u044C\u043D\u044B\u0439" })] }), _jsx(TextField, { label: "Date from", type: "datetime-local", value: value.dateFrom.slice(0, 16), InputLabelProps: { shrink: true }, onChange: (event) => onChange({
                    ...value,
                    preset: 'custom',
                    dateFrom: new Date(event.target.value).toISOString(),
                }) }), _jsx(TextField, { label: "Date to", type: "datetime-local", value: value.dateTo.slice(0, 16), InputLabelProps: { shrink: true }, onChange: (event) => onChange({
                    ...value,
                    preset: 'custom',
                    dateTo: new Date(event.target.value).toISOString(),
                }) })] }));
}
