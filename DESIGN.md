---
name: Bataktro
description: Ay ışığında bir gölette kart oynayan dört karakter. Night Pond, İngilizce oyun için tek ana tema.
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

# Night Pond

## Sahne

Taçlı bir kurbağa dört kartını göğsünde saklıyor. Sol kıyıda nilüfer açmış, sağda mektuplu bir şişe suya takılmış. Koyu sazlıklar sahnenin kenarlarını çerçeveliyor. Masaüstünde kurbağa sağda ve menü solda. Telefonda kurbağa logonun arkasından yükseliyor. Ateşböceği ana menüdeki seçim işareti. Kurbağaya dokununca dilini uzatıp yakındaki ateşböceğini kapıyor.

## Baskı ve çizim

Kalın koyu kontur, az sayıda düz renk ve kâğıt dokusu kullan. Sarı eylemi ve tacı, yeşil olumlu sonucu, mercan cezayı anlatır. Başlıkta eğimli harfler, kartlarda çift uçlu el çizimi rakamlar var. Masaüstünde resimli yüzler, dar alanda iri değer ve renk işareti kullan. Aynı baskı kalıbını DOM ve WebGL paylaşır.

## Sıra ve hareket

İlk koltuk her zaman solda. Kurbağa, balıkçıl, aksolotl ve güve kendi nilüferlerinde bekler. Sıradaki oyuncunun altında su dalgalanır, bekleyenlerin gözü lideri izler. Eşlemede yeşil, kozda turuncu halkalar kartın altından çıkar. Kazananın portresi kartının köşesinden yükselir. Taç onunla ilk sıraya gider. Hız değişince zamanlamaları birlikte ölçekle. Azaltılmış harekette aynı bilgi isimler, sıra, etiketler ve taçtan okunur.

## Uygulama

- `src/ui/horizon.js` sahne, nilüfer, ön plan ve açılış illüstrasyonu
- `src/ui/players.js` karakterler, `src/ui/tokens.js` koleksiyon ve dükkân
- `src/render/print.js` kart kalıpları, `public/reed.svg` kart sırtı
- `src/ui/home.css` ana menü, `src/ui/pond.css` ortak çizim kuralları
- `src/ui/flight.js` kart, su ve toplama hareketi
- `tools/pond-check.mjs` açılış etkileşimi ve kazanan portresinin konum testleri

Kullanıcı kaydı, deste ve ağ protokolü görsel temadan bağımsız kalır.
