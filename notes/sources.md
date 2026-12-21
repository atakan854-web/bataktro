# Kaynaklar · 2026-12-21
- Mevcut oyun ve tasarım belgeleri, patronun Bataktro klasörü (879f08a).
- notes/papaz-v1.png (önceki menü) · dahili imagegen (GPT Image), bu oyun için özgün üretim. İstem aşağıda.
- Rubik ve önceki menüde Fraunces · Fontsource paketleri, SIL OFL 1.1. Sesler Web Audio ile üretilir.
- PeerJS ve ws · MIT. Diğer bağımlılıklar ve sürümleri package-lock.json içinde.

One transparent game menu emblem illustration. Wide landscape 3:2 tightly cropped, all edges fully visible. A gorgeous, extremely bold, humorous 1950s Turkish coffeehouse screenprint. A fan of three oversized cream playing cards, central card upright in front, two rotated out to the sides, dark outlines. Left card shows red heart ace A♥, right black club ace A♣. On central card a custom king of spades K♠: original charismatic black-mustachioed Turkish tea house king with an ornate gold crown, bushy brows, winking knowingly at us, holds up a little tulip glass of ruby Turkish tea and saucer in a toast, bold steam curl, his head and crown pop out over the top border of his card. Strong graphic flat limited palette of deep ink teal almost black, warm ivory, marigold yellow, and tomato red. Traditional vintage engraved hatching, tactile speckled ink, elegant punchy comic silhouette and expressive face, beautiful designed proportions. A few gold star glints and little speed marks left and right. The bottom third of the fan will be overlaid with a title later so concentrate face and tea toward top. No words, NO title, no banner, no watermark, no frame or surrounding scene, genuine transparent background.

## İkindi · v1.2
- notes/ikindi-v12.png ve notes/masa-v12.png bu proje için yerleşik OpenAI ImageGen ile üretildi. İki özgün istem [gorsel-istemleri.md](gorsel-istemleri.md) ve PNG meta verisinde.
- Başlık, küçük resimler, 14 joker, Usta ve Fal simgeleri, iskambil yüzleri ve sekme simgesi oyun için kodla çizildi. Kaynaklar src/ui/pixels.js, src/ui/tokens.js, src/render/print.js ve public/koz.svg.
- Başlıklarda Jersey 10, açıklamalarda Rubik. Fontsource üzerinden yerel, SIL OFL 1.1. Paket ve sürüm package-lock.json içinde.

## Orbit · v1.5
- public/orbit.png başlık sahnesi ve public/flight.png oyun masası. Yerleşik OpenAI ImageGen ile özgün üretim. [İstemler](orbit-prompts.md).
- Mobil arka plan public/port.svg, robot portreleri src/ui/players.js ve 16 simge src/ui/tokens.js içinde kodla çizildi. Başlık, kart desenleri ve Fontsource yazı tipleri korunuyor.
- Etkileşim ve skor sesleri Web Audio ile cihazda üretiliyor. Harici ses veya görsel isteği yok.

## Orbit · v1.7
- 2026-12-21 tarihli kural taraması. [Boombala](https://boombala.net/rehber/batak-nasil-oynanir) dört kişiye 12 kart ve 4 kapalı kart dağıtımını, [Speys](https://cardgames.speys.app/gommeli-batak) ihaleyi alanın önce gömüyü görüp dört kartı geri kapattığı varyantı açıklıyor. [COM](https://com.com.tr/batak/kurallar) ve [JojuGames](https://www.jojugames.com/oyunlar/batak/) renk takibi, yükseltme ve koz açılışı için incelendi. Masalarda oyuncu sayısı ve koz seçimi sırası değişiyor. Bataktro'ya özgü kurallar README'de.
- Mirror Joker piksel çizimi src/render/print.js, kart arkası src/ui/cache.css. Yeni dış görsel veya ses yok.

## Orbit · v1.8
- Ufuk çizgisi, fırlatma kuleleri, taç, üzgün pilot ve görsel efektler proje içinde üretildi. Kaynaklar `src/ui/horizon.js`, `players.js`, `flight.js` ve `orbit.css`. Önceki Orbit arka planları ve kart çizimleri korundu. Yeni üçüncü taraf görsel, ses veya kütüphane eklenmedi.

## Night Pond · v1.9

- Açılış, sazlık, karakterler, kart yüzleri, lotus sırtı, simgeler ve SVG doku bu proje için kodla çizildi. Çizim dosyaları [DESIGN.md](../DESIGN.md) içinde. Önceki temanın arşiv görselleri `notes/orbit/` altında ve dağıtıma girmiyor.
- Başlık [Caprasimo](https://github.com/docrepair-fonts/caprasimo-fonts), alt başlıklar Bree Serif (TypeTogether), açıklamalar Rubik. Fontsource paketleri `package-lock.json` içinde sürüm sabitli. Her pakette `LICENSE` altında SIL OFL 1.1 metni var. Yazı tipleri ilk açılışta ağ gerektirmiyor.

## The Stolen Sunrise · v2.0
- Öykü, 18 durak ve 54 karakter bu sürüm için yazıldı. Manzaralar, portal ve rakip portreleri yerel SVG çizimleri. Kaynak kodu `src/core/voyage.js`, `src/ui/world.js`, `src/ui/keepers.js` ve ilk masa için `src/ui/players.js`.
- Portalın sesleri oyunun kendi Web Audio ses üreticisinden. Harici sanat, servis veya yeni paket eklenmedi.

## The Stolen Sunrise · v2.1
- Karakter konuşmaları ve 17 eşya görevi `src/core/fables.js` içinde. Işınlar, zaferde açılan zambak, ateş geçişi ve sesleri proje için yerel SVG, CSS, Web Animations ve Web Audio ile üretildi. Yeni bağımlılık veya dış kaynak yok.
