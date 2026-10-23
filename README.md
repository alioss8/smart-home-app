# Akıllı Ev

React (web) ve React Native / Expo (mobil) ile yazılmış, ESP32 + MQTT ile gerçek cihazları kontrol eden akıllı ev uygulaması. Cihaz bağlı değilken aynı arayüz sahte (mock) veriyle çalışır.

## Yapı

```
apps/
  web/      React 19 + Vite + TypeScript kontrol paneli
  mobile/   Expo SDK 58 + React Native 0.88 + TypeScript
packages/
  core/     Ortak tipler, DeviceAdapter arayüzü, HomeStore, React hook'ları
firmware/   ESP32 kodu (cihaz geldiğinde eklenecek)
```

Web ve mobil uygulama tek bir `HomeStore` ve `useHome()` hook'unu paylaşır. Arayüz, cihazlarla yalnızca `DeviceAdapter` arayüzü üzerinden konuşur:

| Adapter | Durum | Açıklama |
| --- | --- | --- |
| `MockAdapter` | ✅ | Gecikme, hata ve sensör gürültüsünü taklit eden sahte ESP32 |
| `MqttAdapter` | ⏳ | MQTT over WebSocket ile gerçek ESP32 |

`HomeStore` komutları iyimser (optimistic) uygular. Cihaz komutu reddederse değişikliği geri alır ve hata gösterir.

## Çalıştırma

```bash
pnpm install
pnpm dev:web      # http://localhost:5173
pnpm dev:mobile   # Expo Go ile QR kodu okut
pnpm test         # core testleri (Vitest)
pnpm typecheck
```

## Donanım (lehimsiz)

ESP32-S (CH340C), DHT22, breadboard, LED'ler, 220Ω ve 10kΩ direnç, jumper kablolar.
