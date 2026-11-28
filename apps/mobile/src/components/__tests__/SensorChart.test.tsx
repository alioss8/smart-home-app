import { fireEvent, screen } from '@testing-library/react-native';
import type { HomeStore, SensorReading } from '@smart-home/core';
import { connectedStore, renderWithProviders } from '../../test-utils';
import { SensorChart } from '../SensorChart';

const readings: SensorReading[] = [
  { at: 1, temperature: 21.0, humidity: 40 },
  { at: 2, temperature: 23.5, humidity: 48 },
  { at: 3, temperature: 22.0, humidity: 44 },
];

describe('SensorChart', () => {
  let store: HomeStore;

  beforeEach(async () => {
    store = await connectedStore();
  });
  afterEach(async () => {
    await store.stop();
  });

  it('asks the user to wait when there are no readings yet', async () => {
    await renderWithProviders(<SensorChart readings={[]} />, store);
    expect(await screen.findByText('Grafik için ölçüm bekleniyor…')).toBeOnTheScreen();
  });

  it('summarises temperature by default', async () => {
    await renderWithProviders(<SensorChart readings={readings} />, store);

    expect(await screen.findByText('21.0°C')).toBeOnTheScreen(); // min
    expect(screen.getByText('23.5°C')).toBeOnTheScreen(); // max
    expect(screen.getByText('+1.0°C')).toBeOnTheScreen(); // change: 22.0 - 21.0
    expect(screen.getByLabelText(/Sıcaklık grafiği\. Son 3 ölçüm/)).toBeOnTheScreen();
  });

  it('switches to humidity', async () => {
    await renderWithProviders(<SensorChart readings={readings} />, store);

    await fireEvent.press(await screen.findByRole('tab', { name: 'Nem' }));
    expect(screen.getByRole('tab', { name: 'Nem' })).toBeSelected();
    expect(screen.getByText('48%')).toBeOnTheScreen();
  });
});
