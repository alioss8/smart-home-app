# Akıllı Ev

[![CI](https://github.com/alioss8/smart-home-app/actions/workflows/ci.yml/badge.svg)](https://github.com/alioss8/smart-home-app/actions/workflows/ci.yml)

Evdeki ışıkları, prizleri ve sıcaklık/nem sensörlerini telefondan ve tarayıcıdan yöneten bir akıllı ev uygulaması. Mobil uygulama **React Native + Expo**, web paneli **React + Vite** ile yazıldı. İkisi de aynı TypeScript çekirdeğini paylaşıyor. Gerçek cihaz tarafı **ESP32 + MQTT** üzerine kurulu. Cihaz bağlı değilken aynı arayüz, gerçeğini taklit eden sahte (mock) bir ESP32 ile çalışıyor.

<p align="center">
  <img src="docs/screenshots/home.png" width="230" alt="Ana sayfa: özet kartları, iklim sensörü ve açık cihazlar" />
  <img src="docs/screenshots/rooms.png" width="230" alt="Odalar: oda oda ışık, priz ve sensör kartları" />
  <img src="docs/screenshots/device.png" width="230" alt="Sensör detayı: sıcaklık geçmişi grafiği ve istatistikler" />
  <img src="docs/screenshots/toggle.gif" width="230" alt="Bir ışığı açıp kapatma: animasyonlu düğme" />
</p>
<p align="center">
  <img src="docs/screenshots/scenes.png" width="230" alt="Senaryolar: tek dokunuşla sahneler ve sensöre bağlı otomasyon kuralları" />
  <img src="docs/screenshots/offline.png" width="230" alt="Bağlantı kopunca: uyarı bandı ve yeniden bağlan düğmesi" />
  <img src="docs/screenshots/settings.png" width="230" alt="Ayarlar: tema ve dil seçimi" />
  <img src="docs/screenshots/home-en.png" width="230" alt="İngilizce arayüz: ana sayfa" />
</p>

## Özellikler

**Mobil (Expo SDK 58, React Native 0.88)**
- Alt sekmeli navigasyon (Expo Router): Ana sayfa, Odalar, Senaryolar, Ayarlar ve cihaz detay ekranı
- Tek dokunuşla sahneler (Akşam, Sabah kahvesi, İyi geceler, Evden çıkış) ve "sıcaklık 24°C'yi geçince prizi aç" gibi sensöre bağlı otomasyon kuralları; kurallar cihazda saklanır
- Işık ve prizleri tek dokunuşla açıp kapatma, odadaki her şeyi tek seferde açma/kapatma
- Sensör geçmişi grafiği (sıcaklık / nem), en düşük, ortalama, en yüksek ve değişim değerleri
- Açık / koyu / otomatik tema, seçim cihazda saklanır (AsyncStorage)
- Türkçe / İngilizce arayüz (telefonun dilini izler ya da Ayarlar'dan seçilir); paketsiz, tip güvenli çeviri sözlüğü: eksik bir çeviri derleme hatası verir
- Yüklenirken iskelet kartlar, bağlantı kopunca uyarı bandı ve tek dokunuşla yeniden bağlanma, aşağı çekip yenileme
- Reanimated ile UI thread'inde çalışan animasyonlar, dokunsal geri bildirim (haptics)
- Erişilebilirlik: ekran okuyucu etiketleri, "hareketi azalt" ayarına uyum, sesli hata bildirimleri

**Web paneli (React 19, Vite)**
- Aynı store ve hook'larla çalışan kontrol paneli

## Mimari

```mermaid
flowchart LR
  subgraph apps
    M[Mobil<br/>Expo + React Native]
    W[Web<br/>React + Vite]
  end
  subgraph core["packages/core"]
    H["useHome() / useHomeStore()"]
    S[HomeStore]
    A{{DeviceAdapter}}
  end
  M --> H
  W --> H
  H --> S
  S --> A
  A --> MA[MockAdapter<br/>sahte ESP32]
  A -.-> QA[MqttAdapter<br/>gerçek ESP32]
```

- **Tek çekirdek, iki arayüz.** İş mantığı `packages/core` içinde ve framework'ten bağımsız. Web ve mobil sadece görünümü yazıyor.
- **`DeviceAdapter` arayüzü.** Arayüz cihazlarla yalnızca bu arayüz üzerinden konuşur. Sahte ve gerçek bağlantı aynı arayüzü uyguladığı için ekranlar hangisinin çalıştığını bilmez. Uygulama çalışırken bile değiştirilebilirler (`store.setAdapter`).
- **İyimser güncelleme.** Bir ışığa basınca arayüz hemen değişir. Cihaz komutu reddederse değişiklik geri alınır, kullanıcıya hata gösterilir ve telefon titrer.
- **`useSyncExternalStore`.** Store React'e bağımlı değil. Hook'lar seçici (selector) sonucunu her durum için önbelleğe alıyor, böylece sadece ilgili veri değişince yeniden çizim yapılıyor.

| Adapter | Durum | Açıklama |
| --- | --- | --- |
| `MockAdapter` | ✅ | Gecikme, hata ve sensör gürültüsünü taklit eden sahte ESP32 |
| `MqttAdapter` | ⏳ | MQTT over WebSocket ile gerçek ESP32 |

## Proje yapısı

```
apps/
  mobile/          Expo uygulaması
    src/app/       Ekranlar (dosya yolu = ekran adresi)
    src/components Kartlar, grafik, iskelet, uyarı bandı
    src/hooks/     usePersistentState (cihazda saklanan state)
  web/             React + Vite kontrol paneli
packages/
  core/            Tipler, HomeStore, seçiciler, MockAdapter, React hook'ları
firmware/          ESP32 kodu (eklenecek)
```

## Çalıştırma

Gerekenler: Node 22, pnpm 10, telefonda Expo Go.

```bash
pnpm install
pnpm dev:mobile   # QR kodu Expo Go ile okut
pnpm dev:web      # http://localhost:5173
pnpm test         # core (Vitest) ve mobil (Jest) testleri
pnpm typecheck
```

## Testler

- **Core (Vitest):** store'un iyimser güncellemesi ve geri alması, sensör geçmişi, yeniden bağlanma, grafik ölçekleme ve istatistik fonksiyonları, sahneler ve otomasyon motoru
- **Mobil (Jest + Testing Library):** cihaz kartları, sensör grafiği ve bağlantı uyarı bandı

## Donanım (lehimsiz)

ESP32-S (CH340C), DHT22, breadboard, LED'ler, 220Ω ve 10kΩ direnç, jumper kablolar.

## Yol haritası

- [x] Tema, bileşenler, navigasyon, sensör grafiği, kalıcı ayarlar, yükleme durumları, animasyon ve erişilebilirlik
- [x] Testler ve dokümantasyon
- [x] CI (GitHub Actions): her PR'da tip kontrolü, testler, web build ve mobil bundle
- [x] Senaryolar ve otomasyonlar
- [x] Türkçe / İngilizce dil desteği
- [ ] ESP32 + MQTT ile gerçek cihaz bağlantısı
