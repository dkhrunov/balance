import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { useModalSession } from './use-modal-session';

function Harness({ open, modalId }: { readonly open: boolean; readonly modalId: string }) {
    const [value, setValue] = useState(modalId);
    const [fills, setFills] = useState(0);
    const sessionChanged = useModalSession(open, modalId);

    if (sessionChanged) {
        setValue(modalId);
        setFills((count) => count + 1);
    }

    return (
        <div>
            <span data-testid="value">{value}</span>
            <span data-testid="fills">{String(fills)}</span>
            <button type="button" onClick={() => setValue('edited')}>
                edit
            </button>
        </div>
    );
}

describe('useModalSession', () => {
    it('keeps the initial field values on the first open', () => {
        render(<Harness open modalId="a" />);

        expect(screen.getByTestId('value')).toHaveTextContent('a');
        expect(screen.getByTestId('fills')).toHaveTextContent('0');
    });

    it('fills fields again when the modal reopens', () => {
        const view = render(<Harness open modalId="a" />);

        fireEvent.click(screen.getByRole('button', { name: 'edit' }));
        expect(screen.getByTestId('value')).toHaveTextContent('edited');

        view.rerender(<Harness open={false} modalId="a" />);
        expect(screen.getByTestId('value')).toHaveTextContent('edited');
        expect(screen.getByTestId('fills')).toHaveTextContent('0');

        view.rerender(<Harness open modalId="b" />);
        expect(screen.getByTestId('value')).toHaveTextContent('b');
        expect(screen.getByTestId('fills')).toHaveTextContent('1');
    });

    it('fills fields when modalId changes while the modal stays open', () => {
        const view = render(<Harness open modalId="a" />);

        view.rerender(<Harness open modalId="b" />);

        expect(screen.getByTestId('value')).toHaveTextContent('b');
        expect(screen.getByTestId('fills')).toHaveTextContent('1');

        view.rerender(<Harness open modalId="b" />);
        expect(screen.getByTestId('fills')).toHaveTextContent('1');
    });
});
