import type { Device, Room } from './types';

/**
 * The home layout shared by the mock and the ESP32 firmware. Device ids double
 * as MQTT topic segments, so keep them in sync with firmware/src/config.h.
 */
export const ROOMS: Room[] = [
  { id: 'living-room', name: 'Salon' },
  { id: 'kitchen', name: 'Mutfak' },
  { id: 'bedroom', name: 'Yatak Odası' },
];

export const INITIAL_DEVICES: Device[] = [
  { id: 'living-light', kind: 'light', name: 'Tavan Lambası', roomId: 'living-room', online: true, on: true },
  { id: 'living-climate', kind: 'sensor', name: 'Sıcaklık & Nem', roomId: 'living-room', online: true, temperature: 22.4, humidity: 45, updatedAt: null },
  { id: 'kitchen-light', kind: 'light', name: 'Tezgah Işığı', roomId: 'kitchen', online: true, on: false },
  { id: 'kitchen-plug', kind: 'plug', name: 'Kahve Makinesi', roomId: 'kitchen', online: true, on: false },
  { id: 'bedroom-light', kind: 'light', name: 'Gece Lambası', roomId: 'bedroom', online: true, on: false },
];
