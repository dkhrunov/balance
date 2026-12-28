import { DatePickerProps, FluidDatePicker, FluidDatePickerProps } from '@carbon/react';
import { ReactNode } from 'react';

// HACK: Carbon FluidDatePicker `.d.ts` only lists a few props; runtime forwards DatePicker
// passthroughs (`datePickerType`, `dateFormat`, `value`, `onChange`, …). Cast until Carbon types catch up.
export type FluidDatePickerWrapperProps = FluidDatePickerProps &
    Pick<
        DatePickerProps,
        | 'datePickerType'
        | 'dateFormat'
        | 'maxDate'
        | 'disable'
        | 'value'
        | 'onChange'
        | 'parseDate'
        | 'children'
        | 'className'
    >;

/** Typed FluidDatePicker with DatePicker passthrough props. */
export const FluidDatePickerWrapper = FluidDatePicker as (props: FluidDatePickerWrapperProps) => ReactNode;
