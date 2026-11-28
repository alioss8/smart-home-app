import { screen } from '@testing-library/react-native';
import type { HomeStore, SwitchableDevice } from '@smart-home/core';
import { connectedStore, renderWithProviders } from '../../test-utils';
import { SensorChart } from '../SensorChart';
import { SwitchCard } from '../SwitchCard';

describe('language', () => {
  let store: HomeStore;

  beforeEach(async () => {
    store = await connectedStore();
  });
  afterEach(async () => {
    await store.stop();
  });

  it('renders the same component in English', async () => {
    const device = store.getState().devices['kitchen-light'] as SwitchableDevice;
    await renderWithProviders(<SwitchCard device={device} />, store, 'en');

    expect(await screen.findByText('Off')).toBeOnTheScreen();
    expect(screen.queryByText('Kapalı')).toBeNull();
  });

  it('translates texts that take values', async () => {
    await renderWithProviders(<SensorChart readings={[{ at: 1, temperature: 21, humidity: 40 }]} />, store, 'en');

    expect(await screen.findByText('1 readings ago')).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Humidity' })).toBeOnTheScreen();
  });
});
