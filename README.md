# Kuzey'in Dinozor Dünyası (Kuzey's Dinosaur World)

2 yaş için güvenli, reklamsız, dış bağlantısız, Türkçe sesli rehberli ve çevrimdışı (PWA) çalışabilen dinozor oyunları ve çizgi film uygulaması.

Tüm görsel karakter tasarımları, oyun sahneleri, animasyonlu çizgi film videoları ve arka plan müziği doğrudan **Google Flow** projesinden (`Dec 22 - 15:39`) alınmıştır; hiçbir yapay yedek görsel üretilmemiştir.

## İçerikler ve Oyunlar

1. **Dinozor Çizgi Filmleri**: 7 orijinal Google Flow videosu, kapak görselleri, büyük Oynat/Duraklat, Tekrar Oynat, Ses ve Tam Ekran kontrolleri.
2. **Dinozor Yapboz (Phaser 3)**: 2 parça (kolay) ve 4 parça seçenekli, dokun-sürükle, manyetik otomatik yerleştirme ve kutlama animasyonlu yapbozlar.
3. **Dinozor Blokları (Phaser 3)**: Hızlı düşen bloklar ve süre baskısı olmadan dokunarak veya sürükleyerek dev dinozor kuleleri kurma.
4. **Zıplama Macerası (Phaser 3)**: Otomatik ilerleyen Bebek T-Reks, tek dokunuşla zıplama, zararsız engeller, dinozor yumurtaları ve yıldız toplama.
5. **Fosil Macerası (Phaser 3)**: Dinozor kemiklerini sürükleyip iskelet gölgelerine yerleştirme ve canlı dinozor keşfi (T-Reks, Brakiyozor, Stegozor).
6. **Dinozor Eşleştirme**: 2 çiftten başlayıp 3 ve 4 çifte ilerleyen, cezasız hafıza kartları.
7. **Dinozor Keşfi**: Tüm 15 bebek dinozor karakteri, Türkçe isimler, sesli anlatım, zıpla/kükre animasyonu, orijinal poz sayfaları ve ilgili çizgi filmlere doğrudan geçiş.

## Çalıştırma (Geliştirme ve Üretim)

```bash
cd C:\Users\Emir_\.gemini\antigravity\scratch\kuzeys-dinosaur-world
npm install
npm run dev      # Geliştirme sunucusu: http://127.0.0.1:5173
npm run build    # Üretim PWA derlemesi (dist/)
npm run preview  # Yerel üretim önizleme: http://127.0.0.1:4173
```

## Telefon / Tablete PWA Olarak Kurma (Çevrimdışı Kullanım)

Uygulamayı yerel ağda telefon/tabletten açmak için:
```bash
npx vite preview --host 0.0.0.0 --port 4173
```
(Aynı Wi-Fi ağındaki Android/iPhone cihazdan bilgisayarın yerel IP adresiyle `http://<BILGISAYAR-IP>:4173` adresini açın; veya `dist/` klasörünü HTTPS destekli bir sunucuya / Netlify / Vercel / Railway üzerine yükleyin.)

- **Android (Chrome)**: Adres çubuğundaki **"Uygulamayı Yükle"** veya Ebeveyn Ayarları içindeki **"Uygulamayı Cihaza Kur"** düğmesine dokunun.
- **iPhone / iPad (Safari)**: Alt menüdeki **Paylaş (Share)** simgesine dokunun -> **"Ana Ekrana Ekle" (Add to Home Screen)** seçin.

Kurulum sonrası tüm 40 görsel, uygulama arayüzü ve ses dosyaları çevrimdışı önbelleğe alınır; izlenen çizgi filmler de cihaz önbelleğinde saklanır.
