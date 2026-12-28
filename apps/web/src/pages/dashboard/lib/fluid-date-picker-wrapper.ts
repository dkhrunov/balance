import { FluidDatePicker } from '@carbon/react';
import type { DatePickerProps, FluidDatePickerProps } from '@carbon/react';
import { createElement } from 'react';
import type { ReactElement } from 'react';

/**
 * Props for the Carbon fluid date picker plus the DatePicker options forwarded at runtime.
 *
 * @remarks Carbon's FluidDatePicker declaration omits these runtime passthrough props.
 */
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

/**
 * Renders Carbon's fluid date picker with its supported DatePicker passthrough options.
 *
 * @param props Fluid date picker and forwarded DatePicker props.
 * @returns The Carbon fluid date picker element.
 */
export function FluidDatePickerWrapper(props: FluidDatePickerWrapperProps): ReactElement {
    return createElement(FluidDatePicker, props);
}
