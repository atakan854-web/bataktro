---
name: Bataktro
description: Ay ışığında bir gölette kart oynayan dört karakter. Night Pond, İngilizce oyunun başlangıç noktası.
colors:
  ink: "#10231e"
  felt: "#091f1b"
  ivory: "#fff0cc"
  gold: "#ffd261"
  leaf: "#c9ec82"
  print-red: "#bd332b"
  print-black: "#122e26"
typography:
  display:
    fontFamily: "Caprasimo, Georgia, serif"
    fontSize: "clamp(30px, 6vw, 58px)"
    fontWeight: 400
    lineHeight: 1
  title:
    fontFamily: "Bree Serif, Georgia, serif"
    fontSize: "28px"
    fontWeight: 400
    lineHeight: 1
  body:
    fontFamily: "Rubik, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.4
---

# The Stolen Sunrise

Night Pond menünün, Batak’ın ve ilk Solo masasının evi. Solo’da her dağıtımın bir manzarası, baskı renkleri ve üç rakibi var. Portal bir sonraki dünyanın görüntüsünü taşır. Oyuncu yolunu seçince halka 760 ms içinde kadrajı doldurur. Ardından aynı manzara dairesel bir geçişle masayı gösterir. Boss sonrası ışık huzmesi yeni manzarayı tarar. Azaltılmış hareket tercihinde doğrudan ihaleye geçilir.

İhale ekranında eldeki kartlar, kapalı dörtlü ve açık Sidecard farklı gruplarda. Sarı plaka rakibi gösterir. İhaleyi açan rakibin adı oyun sırasında altı çizili kalır. Üstteki sayaçlar sırasıyla hedefi, ihaleyi ve kozu gösterir. Her löveden sonra dolan ve artık kazanılamayacak çentikler güncellenir. Kapı sayacı haritayı ve rakip defterini açar.

Kazanan boss kartı altı ışık yuvasından birine dönüşür. Altı ışın dolduğunda gölette zambak açılır. Rakip portresine dokunmak ya da klavyeden seçmek hikâye ve oyun tarzını açar. Rakip yalnızca birden çok geçerli kart arasından kendine özgü bir hamle yaptığında masada o hamlenin adı görünür.

## Night Pond

## Sahne

Taçlı bir kurbağa dört kartını göğsünde saklıyor. Sol kıyıda nilüfer açmış, sağda mektuplu bir şişe suya takılmış. Koyu sazlıklar sahnenin kenarlarını çerçeveliyor. Masaüstünde kurbağa sağda ve menü solda. Telefonda kurbağa logonun arkasından yükseliyor. Ateşböceği ana menüdeki seçim işareti. Kurbağaya dokununca dilini uzatıp yakındaki ateşböceğini kapıyor.

## Baskı ve çizim

Kalın koyu kontur, az sayıda düz renk ve kâğıt dokusu kullan. Sarı eylemi ve tacı, yeşil olumlu sonucu, mercan cezayı anlatır. Başlıkta eğimli harfler, kartlarda çift uçlu el çizimi rakamlar var. Masaüstünde resimli yüzler, dar alanda iri değer ve renk işareti kullan. Aynı baskı kalıbını DOM ve WebGL paylaşır.

## Sıra ve hareket

Oyuncu altta, boss tam karşıda, diğer rakipler solda ve sağda kalır. Sıra numaraları her lövenin başlangıcında yeniden dağıtılır. Merkezde skor, ihale, koz ve sıradaki hedef görünür. Skor hesabı sırasında aynı alan kartı ve ona etki eden çarpanları sırayla gösterir. Hız değişince zamanlamalar birlikte ölçeklenir. Azaltılmış harekette isimler, sıra, sonuç ve taç görünür kalır.

Skiff’in denizinde kartın düştüğü yerden su sıçrar. Rime’ın buzunda kırıklar, Pyre’ın ocağında korlar, Vesper’ın göğünde yıldızlar çıkar. Bram’ın masası ahşap, Lace’in sahnesi ipliklerle örülü. Her boss ayrı bir silüet ve hareketle tanınır. Telefon yatay oynanır. Masa solda, eldeki kartlar ve dokunma düğmeleri sağda. Dikeyde yönlendirme gösterilir.

## Uygulama

- `src/ui/horizon.js` sahne, nilüfer, ön plan ve açılış illüstrasyonu
- `src/ui/players.js` karakterler, `src/ui/tokens.js` koleksiyon ve dükkân
- `src/render/print.js` kart kalıpları, `public/reed.svg` kart sırtı
- `src/ui/home.css` ana menü, `src/ui/pond.css` ortak çizim kuralları
- `src/ui/flight.js` kart, su ve toplama hareketi
- `tools/pond-check.mjs` açılış etkileşimi ve kazanan portresinin konum testleri

Kullanıcı kaydı, deste ve ağ protokolü görsel temadan bağımsız kalır.
