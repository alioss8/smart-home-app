import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { HomeStore } from '@smart-home/core';
import { connectedStore, renderWithProviders } from '../../test-utils';
import { OfflineBanner } from '../OfflineBanner';

describe('OfflineBanner', () => {
  let store: HomeStore;

  beforeEach(async () => {
    store = await connectedStore();
  });
  afterEach(async () => {
    await store.stop();
  });

  it('stays hidden while connected', async () => {
    await renderWithProviders(<OfflineBanner />, store);
    // Let the theme load before asserting that nothing is rendered.
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('warns when the connection drops and reconnects on tap', async () => {
    await renderWithProviders(<OfflineBanner />, store);
    await act(() => store.stop());

    expect(await screen.findByText(/Bağlantı kesildi/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Yeniden bağlan' }));
    await waitFor(() => expect(store.getState().status).toBe('connected'));
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
