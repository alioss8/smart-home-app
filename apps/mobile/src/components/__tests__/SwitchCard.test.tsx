import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { HomeStore, SwitchableDevice } from '@smart-home/core';
import { connectedStore, renderWithProviders } from '../../test-utils';
import { SwitchCard } from '../SwitchCard';

describe('SwitchCard', () => {
  let store: HomeStore;

  beforeEach(async () => {
    store = await connectedStore();
  });
  afterEach(async () => {
    await store.stop();
  });

  const kitchenLight = () => store.getState().devices['kitchen-light'] as SwitchableDevice;

  it('shows the device name and its state to screen readers', async () => {
    await renderWithProviders(<SwitchCard device={kitchenLight()} />, store);

    const card = await screen.findByRole('switch', { name: 'Tezgah Işığı' });
    expect(card).not.toBeChecked();
    expect(screen.getByText('Kapalı')).toBeOnTheScreen();
  });

  it('turns the device on when tapped', async () => {
    await renderWithProviders(<SwitchCard device={kitchenLight()} />, store);

    await fireEvent.press(await screen.findByRole('switch', { name: 'Tezgah Işığı' }));
    // Optimistic: the store flips immediately, before the device answers.
    expect(kitchenLight().on).toBe(true);

    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(store.getState().pending['kitchen-light']).toBeUndefined();
    expect(kitchenLight().on).toBe(true);
  });

  it('opens the detail screen on long press', async () => {
    await renderWithProviders(<SwitchCard device={kitchenLight()} />, store);

    await fireEvent(await screen.findByRole('switch', { name: 'Tezgah Işığı' }), 'longPress');
    expect(router.push).toHaveBeenCalledWith({ pathname: '/device/[id]', params: { id: 'kitchen-light' } });
  });
});
