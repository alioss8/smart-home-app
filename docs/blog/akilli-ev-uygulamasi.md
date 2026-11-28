---
title: "Bir akıllı ev uygulamasını sıfırdan kurmak: React Native, ortak çekirdek ve sahte bir ESP32"
description: "Expo ile mobil, Vite ile web arayüzü olan ve aynı TypeScript çekirdeğini paylaşan akıllı ev uygulamasını nasıl tasarladığımı, hangi kararları neden verdiğimi anlatıyorum."
date: 2026-11-28
author: Ali Osman Ilık
tags: [react-native, expo, react, typescript, monorepo, iot, mqtt, esp32]
lang: tr
repo: https://github.com/alioss8/smart-home-app
---

# Bir akıllı ev uygulamasını sıfırdan kurmak

Evdeki ışıkları, prizleri ve sıcaklık/nem sensörlerini telefondan ve tarayıcıdan yöneten bir uygulama yazdım. Mobil tarafı **React Native + Expo**, web paneli **React + Vite** ile yazıldı. İkisi de aynı TypeScript çekirdeğini kullanıyor. Donanım tarafı **ESP32 + MQTT** üzerine planlandı; cihaz bağlı değilken uygulama, gerçeğini birebir taklit eden sahte bir ESP32 ile çalışıyor.

Bu yazıda projenin ne yaptığını değil, daha çok **nasıl düşündüğümü** anlatmak istiyorum: hangi sorunla karşılaştım, hangi seçenekleri tarttım, neden şu yolu seçtim. Kod parçaları doğrudan projeden alındı.

Kaynak kod: [github.com/alioss8/smart-home-app](https://github.com/alioss8/smart-home-app)

<p align="center">
  <img src="https://raw.githubusercontent.com/alioss8/smart-home-app/main/docs/screenshots/home.png" width="220" alt="Ana sayfa: özet kartları, iklim sensörü ve açık cihazlar" />
  <img src="https://raw.githubusercontent.com/alioss8/smart-home-app/main/docs/screenshots/rooms.png" width="220" alt="Odalar ekranı: oda oda ışık, priz ve sensör kartları" />
  <img src="https://raw.githubusercontent.com/alioss8/smart-home-app/main/docs/screenshots/device.png" width="220" alt="Sensör detayı: sıcaklık geçmişi grafiği ve istatistikler" />
  <img src="https://raw.githubusercontent.com/alioss8/smart-home-app/main/docs/screenshots/toggle.gif" width="220" alt="Bir ışığı açıp kapatma animasyonu" />
</p>

---

## İçindekiler

1. [Neden bu proje?](#neden-bu-proje)
2. [Uygulama neler yapıyor?](#uygulama-neler-yapıyor)
3. [Mimari: tek çekirdek, iki arayüz](#mimari-tek-çekirdek-iki-arayüz)
4. [DeviceAdapter: arayüzle dünya arasındaki tek kapı](#deviceadapter-arayüzle-dünya-arasındaki-tek-kapı)
5. [HomeStore ve iyimser güncelleme](#homestore-ve-iyimser-güncelleme)
6. [React'e bağlamak: useSyncExternalStore](#reacte-bağlamak-usesyncexternalstore)
7. [Kütüphanesiz sensör grafiği](#kütüphanesiz-sensör-grafiği)
8. [Senaryolar ve otomasyon motoru](#senaryolar-ve-otomasyon-motoru)
9. [Kalıcı ayarlar: usePersistentState](#kalıcı-ayarlar-usepersistentstate)
10. [Paketsiz, tip güvenli çoklu dil](#paketsiz-tip-güvenli-çoklu-dil)
11. [Kullanıcı deneyimi: yükleme, hata, animasyon, erişilebilirlik](#kullanıcı-deneyimi-yükleme-hata-animasyon-erişilebilirlik)
12. [Test ve CI](#test-ve-ci)
13. [Çalışma şeklim: küçük adımlar, her adım bir PR](#çalışma-şeklim-küçük-adımlar-her-adım-bir-pr)
14. [Sırada ne var?](#sırada-ne-var)
15. [Neler öğrendim?](#neler-öğrendim)

---

## Neden bu proje?

Front end geliştirici olarak "bir liste ekranı, bir form" türünden projelerin ötesine geçmek istedim. Akıllı ev bunun için iyi bir alan, çünkü gerçek hayattaki zor sorunların çoğunu küçük bir ölçekte barındırıyor:

- **Veri sunucudan değil, cihazlardan geliyor.** Sensörler birkaç saniyede bir kendiliğinden yeni değer yolluyor; arayüz bu akışa tepki vermek zorunda.
- **Ağ güvenilmez.** Bir komut gecikebilir, cihaz yanıt vermeyebilir, bağlantı kopabilir.
- **Aynı veri birden fazla platformda gösteriliyor.** Telefon ve tarayıcı aynı evi yönetiyor.
- **Kullanıcı anında tepki bekliyor.** Lambaya bastığında yarım saniye beklemek bile "bozuk" hissi veriyor.

Bir de işin keyifli tarafı var: ESP32 ve birkaç LED ile masamda gerçekten çalışan bir şey yapabiliyorum.

## Uygulama neler yapıyor?

**Mobil (Expo SDK 58, React Native 0.88)**

- Alt sekmeli navigasyon: Ana sayfa, Odalar, Senaryolar, Ayarlar ve cihaz detay ekranı
- Işık ve prizleri tek dokunuşla açıp kapatma, odadaki her şeyi tek seferde açma/kapatma
- Sensör geçmişi grafiği (sıcaklık / nem) ve en düşük, ortalama, en yüksek, değişim değerleri
- Tek dokunuşla sahneler (Akşam, Sabah kahvesi, İyi geceler, Evden çıkış)
- "Salon sıcaklığı 23°C'yi geçince tavan lambasını kapat" gibi sensöre bağlı otomasyon kuralları
- Açık / koyu / otomatik tema ve Türkçe / İngilizce arayüz; seçimler cihazda saklanıyor
- Yüklenirken iskelet kartlar, bağlantı kopunca uyarı bandı, aşağı çekip yenileme
- Animasyonlu düğmeler, dokunsal geri bildirim, ekran okuyucu desteği

**Web paneli (React 19, Vite)**

- Aynı store ve hook'larla çalışan kontrol paneli

## Mimari: tek çekirdek, iki arayüz

Proje bir **pnpm monorepo**. Yapısı şöyle:

```
apps/
  mobile/        Expo uygulaması (ekranlar, bileşenler, tema, dil)
  web/           React + Vite kontrol paneli
packages/
  core/          Tipler, HomeStore, seçiciler, MockAdapter, otomasyon motoru, React hook'ları
```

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

En önemli karar şuydu: **iş mantığı hiçbir arayüz kütüphanesine bağlı olmayacak.** Cihazların durumu, komut gönderme, hata olunca geri alma, sensör geçmişi, otomasyon kuralları... Bunların hepsi `packages/core` içinde, düz TypeScript olarak yazıldı. React bile sadece ince bir bağlayıcı dosyada (`react.ts`) geçiyor.

**Neden?**

- **Bir kez yaz, iki yerde kullan.** Web ve mobil sadece görünümü yazıyor. Bir hatayı store'da düzelttiğimde iki platformda birden düzeliyor.
- **Test etmesi kolay.** Çekirdek bir telefon ya da tarayıcı gerektirmiyor; Vitest ile milisaniyeler içinde test ediliyor.
- **Değişime dayanıklı.** Yarın arayüzü başka bir kütüphaneyle yazmak istesem çekirdek aynen kalır.

**Neden monorepo?** Ayrı bir npm paketi yayınlamak bu ölçekte gereksiz bir yük olurdu. pnpm workspace ile `@smart-home/core` paketini `workspace:*` olarak bağlıyorum; çekirdekte yaptığım değişiklik iki uygulamaya da anında yansıyor ve tip kontrolü hepsini birlikte görüyor.

## DeviceAdapter: arayüzle dünya arasındaki tek kapı

Uygulamanın gerçek bir ESP32 ile mi, yoksa sahte bir cihazla mı konuştuğunu ekranların bilmesini istemedim. Bunun için tek bir arayüz tanımladım:

```ts
export interface DeviceAdapter {
  readonly mode: AdapterMode; // 'mock' | 'mqtt'
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  /** Cihaz komutu kabul edince çözülür, reddederse hata fırlatır. */
  send(command: DeviceCommand): Promise<void>;
  subscribe(listener: AdapterListener): () => void;
}
```

Adapter dışarıya üç tür olay yolluyor: bağlantı durumu (`status`), oda listesi (`rooms`) ve bir cihazın yeni hali (`device`). Gelen her şey bu üç olaydan biri.

Bu bir **bağımlılığı tersine çevirme** örneği: store somut bir MQTT istemcisine değil, bir sözleşmeye bağımlı. İki büyük kazancı oldu:

1. **Donanım olmadan geliştirme.** `MockAdapter` sahte bir ESP32. Ağ gecikmesini (varsayılan 350 ms), rastgele komut hatalarını ve sensör gürültüsünü taklit ediyor. Böylece masamda kart takılı olmasa da, mülakatta bir telefonda demo yaparken de uygulama gerçekçi davranıyor.
2. **Hataları bilerek üretebilmek.** `failureRate` ayarıyla komutların bir kısmının başarısız olmasını sağlayabiliyorum. Uygulamada bu oran %5; yani arada bir lamba "yanıt vermiyor" ve hata akışını gerçekten görüyorum.

```ts
// Sahte DHT22: her 3 saniyede bir küçük, gerçekçi değişimler
temperature: round(clamp((device.temperature ?? 22) + (this.random() - 0.5) * 0.4, 18, 28)),
humidity:    round(clamp((device.humidity ?? 45) + (this.random() - 0.5) * 1.5, 30, 70)),
```

`random` fonksiyonunu dışarıdan verilebilir yaptım. Testlerde sabit sayılar dönen bir fonksiyon veriyorum, böylece "rastgele" davranış testte tekrarlanabilir hale geliyor.

Adapter'lar uygulama çalışırken bile değiştirilebiliyor (`store.setAdapter(...)`). Gerçek cihaz bağlantısı geldiğinde ekranlarda tek satır değişmeyecek.

## HomeStore ve iyimser güncelleme

`HomeStore` uygulamanın durumunu tutan, React'ten bağımsız küçük bir sınıf. Durumun şekli şöyle:

```ts
export interface HomeState {
  mode: 'mock' | 'mqtt';
  status: ConnectionStatus;            // idle | connecting | connected | error
  error: string | null;
  rooms: Room[];
  devices: Record<string, Device>;     // id ile hızlı erişim
  deviceOrder: string[];               // listeler zıplamasın diye geliş sırası
  pending: Record<string, true>;       // komutu yolda olan cihazlar
  history: Record<string, SensorReading[]>; // sensör başına son 40 okuma
}
```

Cihazları hem bir sözlükte (`devices`) hem bir sıra listesinde (`deviceOrder`) tutmamın nedeni: sözlük, gelen bir güncellemeyi id ile anında yerine koymayı sağlıyor; sıra listesi ise güncellemeler geldikçe kartların yer değiştirmesini engelliyor.

### Neden iyimser güncelleme?

Kullanıcı bir lambaya bastığında iki seçenek var:

- **Kötümser:** Komutu gönder, cihaz "tamam" deyince düğmeyi çevir. Doğru ama yavaş hissettirir; 350 ms'lik bir gecikme bile fark ediliyor.
- **İyimser:** Düğmeyi hemen çevir, komutu arkadan gönder. Cihaz reddederse eski haline geri al ve kullanıcıya söyle.

Ben ikincisini seçtim, çünkü bu tür komutların büyük çoğunluğu başarılı oluyor ve kullanıcıya anında tepki vermek deneyimi çok daha iyi yapıyor. Önemli olan, başarısız olduğunda bunu dürüstçe göstermek:

```ts
async setPower(deviceId: string, on: boolean) {
  const device = this.state.devices[deviceId];
  if (!device || device.kind === 'sensor' || this.state.pending[deviceId]) return;

  const previous = device;
  this.set({
    devices: { ...this.state.devices, [deviceId]: { ...device, on } }, // 1. hemen göster
    pending: { ...this.state.pending, [deviceId]: true },
    error: null,
  });

  try {
    await this.adapter.send({ type: 'setPower', deviceId, on });     // 2. cihaza yolla
  } catch (error) {
    this.set({
      devices: { ...this.state.devices, [deviceId]: previous },      // 3. olmadıysa geri al
      error: messageOf(error),
    });
  } finally {
    const { [deviceId]: _, ...pending } = this.state.pending;
    this.set({ pending });
  }
}
```

Hata olduğunda ekranın altında kırmızı bir bildirim çıkıyor, telefon kısa bir titreşimle uyarıyor ve ekran okuyucu kullanan biri için mesaj sesli okunuyor.

### İnce bir yarış durumu

Bu yaklaşımı yazarken bir yarış durumu fark ettim: komut henüz yoldayken cihazdan eski durumu içeren bir güncelleme gelirse, düğme bir anlığına geri zıplıyordu. Çözüm, "komutu yolda olan cihazın `on` değeri, komut sonuçlanana kadar iyimser değere aittir" kuralı oldu:

```ts
// Yoldaki bir komut, sonuçlanana kadar iyimser değerin sahibidir.
const merged =
  this.state.pending[device.id] && device.kind !== 'sensor'
    ? { ...device, on: (this.state.devices[device.id] as typeof device).on }
    : device;
```

Aynı `pending` kaydı, aynı cihaza üst üste basıldığında ikinci komutun yollanmasını da engelliyor.

### Değişmez (immutable) güncellemeler

Store durumu hiçbir zaman yerinde değiştirmiyor; her değişiklikte yeni bir nesne oluşturuyor (`{ ...this.state, ...patch }`). Bu biraz daha fazla yazmak demek, ama karşılığında "durum değişti mi?" sorusunu basit bir `===` karşılaştırmasıyla cevaplayabiliyorum. Bir sonraki bölümde bunun neden önemli olduğu ortaya çıkıyor.

## React'e bağlamak: useSyncExternalStore

Store React'i tanımadığına göre, bileşenlerin onu nasıl dinleyeceğini çözmem gerekiyordu. Redux, Zustand gibi bir kütüphane de kullanabilirdim, ama ihtiyacım tam olarak React 18 ile gelen `useSyncExternalStore` hook'unun çözdüğü problemdi: **React dışındaki bir veri kaynağına güvenli şekilde abone olmak.**

```ts
export function useHome<T>(selector: (state: HomeState) => T): T {
  const store = useHomeStore();
  const cache = useRef<{ state: HomeState; value: T } | null>(null);
  const getSnapshot = () => {
    const state = store.getState();
    if (cache.current?.state !== state) cache.current = { state, value: selector(state) };
    return cache.current.value;
  };
  return useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot);
}
```

Bileşen tarafında kullanımı çok sade:

```tsx
const devices = useHome((s) => devicesInRoom(s, roomId));
const error = useHome((s) => s.error);
```

**Buradaki önbellek neden var?** `useSyncExternalStore`, `getSnapshot` her çağrıldığında aynı değeri bekliyor. Seçici her seferinde yeni bir dizi döndürürse (`devicesInRoom` gibi), React bunu "değer değişti" sanıp sonsuz bir yeniden çizim döngüsüne girer. Seçicinin sonucunu durum nesnesi başına önbelleğe alarak bunu engelledim. Durum değişmeden aynı sonuç dönüyor; değişince seçici yeniden çalışıyor. Bunu güvenli yapan da bir önceki bölümdeki değişmez güncellemeler.

Bu hook React DOM'da ve React Native'de **hiç değişmeden** çalışıyor. Web paneliyle mobil uygulamanın aynı kodu paylaşabilmesinin anahtarı bu.

## Kütüphanesiz sensör grafiği

Cihaz detay ekranında sıcaklık ve nem geçmişini gösteren bir grafik var. İlk aklıma gelen bir grafik kütüphanesi eklemekti, ama ihtiyacı tarttığımda vazgeçtim:

- Gösterdiğim şey en fazla 40 çubuktan oluşan basit bir sütun grafiği.
- React Native grafik kütüphaneleri genellikle `react-native-svg` gibi yerel bağımlılıklar getiriyor; bu hem paket boyutunu hem de Expo sürümü yükseltirken uyumluluk riskini artırıyor.
- Grafiğin görünümünü temaya, erişilebilirliğe ve animasyona tam olarak uydurmak istedim.

Sonuç: grafik tamamen düz `View`'lardan oluşuyor. Asıl zor kısım çizim değil **ölçekleme**, ve onu saf bir fonksiyon olarak çekirdeğe koydum:

```ts
/**
 * Her okumayı çizim için 0..1 arası bir yüksekliğe çevirir. Düz bir seri sıfıra
 * çökmek yerine ortada durur; minSpan ise küçük sensör gürültüsünün dramatik
 * bir dalgalanma gibi görünmesini engeller.
 */
export function normalizeSeries(values: readonly number[], minSpan = 1): number[] {
  if (values.length === 0) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, minSpan);
  const floor = (min + max) / 2 - span / 2;
  return values.map((v) => (v - floor) / span);
}
```

`minSpan` küçük ama önemli bir ayrıntı. Sıcaklık 22.1 ile 22.3 arasında oynuyorsa, düz bir min-max ölçekleme bu 0.2 derecelik farkı grafiğin en altından en üstüne yayar ve kullanıcı "ev bir anda ısındı" sanar. En az 1°C'lik (nem için %5'lik) bir aralık zorunlu tutarak grafiğin gerçeği yansıtmasını sağladım.

Grafik ekran okuyucu için de anlamlı: tek tek çubukları okumak yerine "Sıcaklık, 40 okuma, en düşük 21.8°C, en yüksek 22.6°C, şu an 22.3°C" gibi bir özet okunuyor.

## Senaryolar ve otomasyon motoru

### Senaryolar

Senaryo, bir isim ve bir eylem listesinden ibaret: "İyi geceler" salonu ve mutfağı kapatıp yatak odası lambasını açıyor. Çalıştırırken zaten doğru durumda olan cihazları atlıyorum:

```ts
export async function runScene(store: HomeStore, scene: Scene): Promise<number> {
  const todo = pendingActions(store.getState(), scene.actions);
  await Promise.all(todo.map((a) => store.setPower(a.deviceId, a.on)));
  return todo.length;
}
```

Bu sayede gereksiz komut yollanmıyor; fonksiyon kaç cihazı değiştirdiğini de döndürüyor, böylece istenirse kullanıcıya "3 cihaz değişti" gibi bir geri bildirim verilebilir. Bir senaryonun "aktif" olup olmadığı da aynı fonksiyondan çıkıyor: değişmesi gereken cihaz kalmadıysa senaryo aktif.

### Otomasyon kuralları ve "kenar tetiklemeli" motor

Kural şu şekilde: "*Sensör* *ölçüm* *değerin* üstüne/altına çıkınca *cihazı* aç/kapat." Bunu çalıştıracak motoru yazarken asıl soru şuydu: **kural ne zaman çalışmalı?**

Akla ilk gelen, "koşul doğru olduğu sürece" çalıştırmak (seviye tetiklemeli). Ama bu kötü bir deneyim yaratıyor: salon 23°C'nin üstündeyken lambayı elle açarsanız, bir sonraki sensör okumasında (3 saniye sonra) kural lambayı yine kapatır. Kullanıcı kendi evinin kontrolünü kaybetmiş olur.

Bu yüzden motoru **kenar tetiklemeli** yaptım: kural, koşul **yanlıştan doğruya geçtiği anda** bir kez çalışıyor. Koşul doğru kaldığı sürece tekrar çalışmıyor; koşul yanlışa dönünce yeniden kuruluyor.

```ts
const wasMet = this.lastMet.get(rule.id);
this.lastMet.set(rule.id, met);
// İlk gözlem sadece başlangıç durumunu kaydeder: zaten doğru olan bir kuralı
// açmak cihazları beklenmedik şekilde değiştirmemeli.
if (wasMet === undefined || wasMet || !met) continue;

if (pendingActions(state, [rule.then]).length > 0) {
  void this.store.setPower(rule.then.deviceId, rule.then.on);
}
this.onFired(rule, Date.now());
```

Burada üzerine düşündüğüm birkaç kenar durum var:

- **İlk gözlem sadece referans.** Salon zaten 24°C'deyken kuralı açarsanız lamba hemen kapanmıyor; motor önce mevcut durumu kaydediyor. Kullanıcı bir ayarı açtığında ev kendiliğinden değişmemeli.
- **Kapatılan kural unutuluyor.** Bir kuralı kapatıp açtığınızda eski bir "kenar" yüzünden tetiklenmesin diye, kapatılan veya silinen kuralların geçmişi temizleniyor.
- **Bağlantı yokken değerlendirme yok.** Bağlantı kopukken gelen eski veriyle karar verilmiyor.

Motor da çekirdekte, React'ten bağımsız. Mobil uygulamada onu uygulamanın köküne yerleştirdim, böylece hangi ekranda olursanız olun kurallar çalışmaya devam ediyor. Kurallar cihazda saklanıyor; uygulama yeniden açıldığında geri geliyor.

## Kalıcı ayarlar: usePersistentState

Tema, dil ve otomasyon kuralları uygulama kapatılıp açıldığında kaybolmamalı. Bunun için `useState` gibi davranan ama değeri AsyncStorage'a yazan küçük bir hook yazdım:

```ts
const [mode, setMode, ready] = usePersistentState<ThemeMode>('themeMode', 'system', isThemeMode);
```

Bu hook'u yazarken üç soruyu cevapladım:

1. **Kayıtlı değer okunana kadar ne gösterilecek?** AsyncStorage asenkron; okuma birkaç milisaniye sürüyor. Bu sırada varsayılan temayı gösterirsem, koyu tema seçmiş kullanıcı bir anlık beyaz bir ekran görür. Bu yüzden hook bir `ready` bayrağı döndürüyor ve tema sağlayıcısı hazır olana kadar hiçbir şey çizmiyor.
2. **Kayıtlı veri bozuksa ne olacak?** Uygulama güncellenip veri şekli değişebilir. Her çağrı bir doğrulama fonksiyonu (`isValid`) veriyor; ondan geçmeyen veri yok sayılıp varsayılana dönülüyor. Otomasyon kuralları için bu kontrol özellikle önemli, çünkü bozuk bir kural motoru çökertebilir.
3. **Yazma başarısız olursa?** Ekrandaki değer zaten güncellendi; kaybedilen sadece kayıtlı kopya. Bu yüzden yazma işlemi "at ve unut" şeklinde, hata kullanıcıyı engellemiyor.

Tüm anahtarlar `smart-home:` önekiyle saklanıyor, böylece uygulamanın kaydettiği her şeyi tek seferde temizleyebiliyorum.

## Paketsiz, tip güvenli çoklu dil

Uygulama Türkçe ve İngilizce destekliyor. `i18next` gibi bir kütüphane yerine kendi küçük çözümümü yazdım, çünkü iki dil ve birkaç yüz metin için TypeScript'in kendisi yeterince güçlü bir araç:

```ts
// Türkçe kaynak dil. İngilizce sözlük birebir aynı şekle sahip olmak zorunda
// (`typeof tr`); eksik ya da yanlış yazılmış bir anahtar çalışma zamanında boş
// bir etiket değil, derleme hatası olur.
export const tr = {
  tabs: { home: 'Ana sayfa', rooms: 'Odalar', scenes: 'Senaryolar', settings: 'Ayarlar' },
  card: {
    humidity: (value: string) => `Nem %${value}`,
  },
  // ...
};
export const en: Strings = { /* aynı anahtarlar */ };
```

Bu yaklaşımın getirdikleri:

- **Eksik çeviri derleme hatası.** İngilizce sözlükte bir anahtarı unutursam CI kırmızıya döner; kullanıcı hiçbir zaman boş bir etiket görmez.
- **Otomatik tamamlama.** Editör `t.home.` yazdığımda tüm anahtarları öneriyor.
- **Değer alan metinler fonksiyon.** "Nem %45" ile "Humidity 45%" gibi kelime sırası farklı metinler, dize birleştirme hatalarına düşmeden doğal yazılabiliyor.
- **`satisfies` ile tamlık kontrolü.** Örneğin bağlantı durumlarının çevirisi `satisfies Record<ConnectionStatus, string>` ile işaretli; çekirdeğe yeni bir durum eklersem çevirisini yazmadan derlenmiyor.

Telefonun dili ek bir paket olmadan, yerleşik `Intl` API'si ile okunuyor. Kullanıcı isterse Ayarlar'dan dili elle seçebiliyor; seçim yine `usePersistentState` ile saklanıyor.

Uygulama büyüyüp çoğul kuralları, onlarca dil veya çevirmenlerle çalışma gerektirirse bir kütüphaneye geçmek mantıklı olur. Ama bugünkü ihtiyaç için bağımlılık eklemek yerine tipleri kullanmak daha sade bir çözümdü.

## Kullanıcı deneyimi: yükleme, hata, animasyon, erişilebilirlik

Bir uygulamanın "bitmiş" hissettirmesi genellikle mutlu yol dışındaki durumlarda belli oluyor. Bunlara ayrı bir adım ayırdım.

**Yükleme durumları.** İlk bağlantı sırasında boş bir ekran ya da dönen bir çember yerine, gerçek kartların şeklinde iskelet (skeleton) kartlar gösteriliyor. İçerik geldiğinde sayfa zıplamıyor.

**Bağlantı kopması.** Bağlantı koptuğunda üstte bir uyarı bandı çıkıyor ve tek dokunuşla yeniden bağlanılabiliyor. Aşağı çekip yenileme de aynı `store.refresh()` metodunu kullanıyor. Yeniden bağlanırken ekrandaki cihazlar kaybolmuyor; kullanıcı son bilinen durumu görmeye devam ediyor.

**Animasyonlar.** Açma/kapama düğmesi **Reanimated** ile çalışıyor. Önemli nokta, animasyonun JavaScript thread'inde değil **UI thread'inde** çalışması; JS tarafı meşgulken bile (örneğin sensör verisi işlenirken) animasyon takılmıyor. Düğme bir yay (spring) eğrisiyle kayıyor ve rengi iki renk arasında yumuşakça geçiyor.

**Dokunsal geri bildirim.** Her dokunuşta hafif bir "tık", bir komut başarısız olduğunda daha belirgin bir titreşim var. Desteklenmeyen platformlarda (web gibi) sessizce hiçbir şey yapmıyor.

**Erişilebilirlik.** Bunu sonradan eklenen bir özellik olarak değil, her bileşenin parçası olarak düşündüm:

- Tüm dokunulabilir öğelerin ekran okuyucu etiketleri ve rolleri var (`button`, `switch`, `tab`, `alert`).
- Telefonda "hareketi azalt" ayarı açıksa animasyonlar atlanıyor (`useReducedMotion`).
- Hata mesajları ekran okuyucuyla sesli bildiriliyor (`AccessibilityInfo.announceForAccessibility`).
- Sensör kartları "Salon: 22.3 derece, nem yüzde 45" gibi anlamlı cümlelerle okunuyor.

**Tema.** Açık, koyu ve "sisteme uy" seçenekleri var. Renkler tek bir tema nesnesinde tanımlı; koyu tema açık temayı genişletip sadece değişen renkleri eziyor (`{ ...light, bg: ..., surface: ... }`). Bileşenler hiçbir zaman sabit renk yazmıyor, hep `theme.text`, `theme.surface` gibi anlamsal isimler kullanıyor.

## Test ve CI

### Neyi, nerede test ediyorum?

Toplam 24 test var ve ikiye ayrılıyor:

- **Çekirdek (Vitest):** İyimser güncelleme ve geri alma, sensör geçmişinin kaydı, yeniden bağlanırken cihazların ekranda kalması, grafik ölçekleme ve istatistikler, senaryolar ve otomasyon motorunun kenar tetikleme davranışı.
- **Mobil (Jest + Testing Library):** Cihaz kartları, sensör grafiği, bağlantı uyarı bandı ve dil değiştirme.

İş mantığını çekirdeğe koymanın en büyük kazancı burada ortaya çıkıyor: en karmaşık davranışlar (geri alma, kenar tetikleme) bir emülatör açmadan, sahte bir adapter ile saniyeler içinde test ediliyor. Bileşen testlerinde ise kullanıcının gördüğünü test etmeye çalıştım: "Bu metin ekranda mı, bu düğmeye basınca ne oluyor?" gibi. Dil testleri, makinenin dil ayarına bağlı kalmasın diye dil sağlayıcısına sabit bir dil (`force`) verilerek çalışıyor.

### GitHub Actions

Her PR'da ve `main`'e her push'ta iki iş paralel çalışıyor:

1. **Tip kontrolü, testler ve web build.** Monorepo'daki tüm paketlerin tip kontrolü, tüm testler ve web panelinin üretim derlemesi.
2. **Mobil bundle.** `expo export` ile Android ve iOS için JavaScript paketi derleniyor. Tip kontrolünün yakalayamadığı kırık import'ları ve Metro paketleyici sorunlarını bu adım yakalıyor.

Birkaç küçük ama bilinçli ayar:

- `pnpm install --frozen-lockfile`: lock dosyası ile `package.json` uyuşmazsa build kırılıyor; "benim makinemde çalışıyordu" sorunlarını önlüyor.
- `concurrency` + `cancel-in-progress`: aynı branch'e yeni push gelirse eski çalışma iptal ediliyor, boşa CI dakikası harcanmıyor.
- `permissions: contents: read`: iş akışı sadece okuma yetkisiyle çalışıyor.

## Çalışma şeklim: küçük adımlar, her adım bir PR

Projeyi tek seferde yazmak yerine küçük, anlamlı adımlara böldüm. Her adım ayrı bir branch ve ayrı bir pull request oldu:

| # | Adım |
| --- | --- |
| 1 | Açık / koyu tema |
| 2 | Ana ekranı yeniden kullanılabilir bileşenlere bölme |
| 3 | Expo Router ile sekme navigasyonu ve cihaz detay ekranı |
| 4 | Sensör geçmişi grafiği |
| 5 | Kalıcı ayarlar (AsyncStorage) |
| 6 | İskelet yükleme, çevrimdışı bandı, aşağı çekip yenileme |
| 7 | Animasyonlar, dokunsal geri bildirim, ikonlar, erişilebilirlik |
| 8 | Testler, README, ekran görüntüleri |
| 9 | GitHub Actions CI |
| 10 | Senaryolar ve otomasyonlar |
| 11 | Türkçe / İngilizce dil desteği |

Bu yöntemin faydası şu oldu: her PR tek bir konuya odaklandığı için hem gözden geçirmesi kolaydı hem de bir şey bozulduğunda hangi değişikliğin bozduğunu bulmak basitti. CI geldikten sonra her PR otomatik olarak kontrol edildi.

## Sırada ne var?

Yol haritasındaki son büyük adım **gerçek donanım bağlantısı**:

- **Donanım (lehimsiz):** ESP32-S (CH340C), DHT22 sıcaklık/nem sensörü, breadboard, LED'ler, 220Ω ve 10kΩ dirençler. LED'ler tavan lambalarını, bir röle kanalı da akıllı prizi temsil edecek.
- **Haberleşme:** ESP32, bir MQTT broker'ına bağlanıp her cihaz için konu (topic) yayınlayacak; örneğin `home/living-light/state` ve `home/living-light/set`. Uygulama tarafında `MqttAdapter`, MQTT'ye WebSocket üzerinden bağlanacak; böylece hem tarayıcıda hem telefonda aynı adapter çalışabilecek.
- **Neden MQTT?** IoT için tasarlanmış, çok hafif bir yayınla/abone ol protokolü. ESP32 gibi küçük cihazlarda HTTP sunucusu çalıştırmaktan çok daha verimli, ve bir cihazın durumunu bağlanan tüm istemcilere aynı anda iletmek doğal olarak destekleniyor.

En sevdiğim kısmı şu: `DeviceAdapter` arayüzü sayesinde bu adım için ekranlarda hiçbir değişiklik gerekmeyecek. Yeni bir adapter yazıp `new MockAdapter()` satırını `new MqttAdapter(...)` ile değiştirmek yeterli olacak.

## Neler öğrendim?

- **Sınırları erken çizmek her şeyi kolaylaştırıyor.** `DeviceAdapter` ve framework'ten bağımsız bir çekirdek, en başta biraz fazladan düşünmek gerektirdi; ama sonra test yazmak, web paneli eklemek ve donanım olmadan geliştirmek neredeyse bedava oldu.
- **İyi kullanıcı deneyimi hata durumlarında belli oluyor.** İyimser güncelleme, geri alma, iskelet ekranlar ve yeniden bağlanma, uygulamanın "çalışıyor" ile "güvenilir hissettiriyor" arasındaki farkı oluşturdu.
- **Her bağımlılık bir karar.** Grafik ve çoklu dil için kütüphane eklemedim, çünkü ihtiyaç küçüktü ve kendi çözümüm daha az riskliydi. Ama animasyon için Reanimated, navigasyon için Expo Router kullandım, çünkü oralarda kendi çözümümü yazmak hem zor hem gereksizdi. Doğru soru "kütüphane mi, kendim mi?" değil, "bu ihtiyacın gerçek boyutu ne?"
- **Tipler belge gibi çalışabiliyor.** `typeof tr` ile çeviri tamlığını, `satisfies` ile her durumun ele alındığını derleyiciye kontrol ettirmek, sonradan bulunan hataları derleme anına taşıdı.
- **Kenar durumlar ürün kararıdır.** Otomasyon motorunun ne zaman tetikleneceği teknik bir detay gibi görünse de aslında "kullanıcı kendi evini kontrol edebilmeli mi?" sorusunun cevabıydı.

---

Kodu incelemek veya kendi makinenizde çalıştırmak isterseniz:

```bash
git clone https://github.com/alioss8/smart-home-app.git
cd smart-home-app
pnpm install
pnpm dev:mobile   # QR kodu Expo Go ile okutun
pnpm dev:web      # http://localhost:5173
pnpm test
```

Sorularınız veya önerileriniz için [GitHub](https://github.com/alioss8) üzerinden bana ulaşabilirsiniz.
