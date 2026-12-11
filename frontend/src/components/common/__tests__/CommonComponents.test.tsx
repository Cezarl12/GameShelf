import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Alert, Button, Modal } from '../index';

describe('Common UI components', () => {
  it('Button randează textul și apelează onClick la apăsare', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    render(<Button onClick={handleClick}>Salvează</Button>);

    const button = screen.getByRole('button', { name: 'Salvează' });
    expect(button).toBeEnabled();

    await user.click(button);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('Button este dezactivat când isLoading este true', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    render(
      <Button isLoading onClick={handleClick}>
        Se salvează
      </Button>
    );

    const button = screen.getByRole('button', { name: 'Se salvează' });
    expect(button).toBeDisabled();

    await user.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('Modal se deschide când isOpen este true și se închide cu Escape sau butonul X', async () => {
    const user = userEvent.setup();
    const handleClose = vi.fn();

    const { rerender } = render(
      <Modal isOpen={false} onClose={handleClose} title="Detalii joc">
        <p>Conținut modal</p>
      </Modal>
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <Modal isOpen onClose={handleClose} title="Detalii joc">
        <p>Conținut modal</p>
      </Modal>
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Detalii joc')).toBeInTheDocument();
    expect(screen.getByText('Conținut modal')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(handleClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Închide fereastra' }));
    expect(handleClose).toHaveBeenCalledTimes(2);
  });

  it('Alert randează rolul alert, titlul și mesajul', () => {
    render(
      <Alert variant="error" title="Eroare">
        Ceva nu a funcționat.
      </Alert>
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Eroare');
    expect(alert).toHaveTextContent('Ceva nu a funcționat.');
  });
});
