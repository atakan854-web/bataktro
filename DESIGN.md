---
name: Bataktro
description: İstanbul’da ikindi vakti, piksel çizimli bir kahvehanede kart oyunu.
colors:
  gold: "#ffcb56"
  play: "#ffcc58"
  plum: "#2e142d"
  tea: "#ab3047"
  cream: "#fff6d5"
  sea: "#124556"
  ticket: "#ffdfa3"
  felt: "#032e38"
  ink: "#110d26"
  ivory: "#fff3d1"
  field: "#071d2b"
  menu: "#2c1d47"
  menu-type: "#fff2cd"
  menu-lit: "#ffca50"
  menu-ink: "#331632"
  print-red: "#bd213c"
  print-black: "#19152c"
typography:
  display:
    fontFamily: "Jersey 10, Rubik, sans-serif"
    fontSize: "clamp(38px, 7vw, 58px)"
    fontWeight: 400
    lineHeight: 1
  title:
    fontFamily: "Jersey 10, Rubik, sans-serif"
    fontSize: "28px"
    fontWeight: 400
    lineHeight: 1
  body:
    fontFamily: "Rubik, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.4
  action:
    fontFamily: "Rubik, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.18
  label:
    fontFamily: "Rubik, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    letterSpacing: "0.1em"
rounded:
  square: "0px"
  paper: "3px"
spacing:
  card: "4px"
  icon: "8px"
  row: "10px"
  grid: "12px"
  stack: "14px"
  panel: "16px"
  dialog: "22px"
components:
  button-primary:
    backgroundColor: "{colors.play}"
    textColor: "{colors.plum}"
    typography: "{typography.action}"
    padding: "11px 15px"
    rounded: "{rounded.square}"
  button-alt:
    backgroundColor: "{colors.tea}"
    textColor: "{colors.cream}"
    typography: "{typography.action}"
    padding: "11px 15px"
  button-default:
    backgroundColor: "{colors.sea}"
    textColor: "{colors.ivory}"
    typography: "{typography.action}"
    padding: "11px 15px"
  button-text:
    textColor: "{colors.ivory}"
    padding: "4px"
  room-code:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ivory}"
    padding: "11px 15px"
    rounded: "{rounded.square}"
  menu-row:
    backgroundColor: "{colors.menu}"
    textColor: "{colors.menu-type}"
  menu-row-active:
    backgroundColor: "{colors.menu-lit}"
    textColor: "{colors.menu-ink}"
  joker:
    backgroundColor: "{colors.ticket}"
    textColor: "{colors.ink}"
    padding: "8px 11px"
  card:
    backgroundColor: "{colors.ivory}"
    textColor: "{colors.ink}"
    rounded: "{rounded.paper}"
---
# Design System: Bataktro

## Overview

**Creative North Star: "İkindi"**

Papaz, Galata’nın önünde elini açar. Kahvehanenin erik moru gölgeleri arasında ışık önce tabelaya, sonra oyuncunun seçtiği satıra düşer.

Masaya oturunca çuha kadrajı doldurur. Oyuncunun eli en açık yüzeydir. Kartlarla puan hesabı arasındaki boşluk, dağıtılan ve oynanan kartlara yer bırakır.

**Key Characteristics:**
- Elle dizilmiş tabela ve basamaklı iskambil simgeleri
- Altın ışık, kızıl çay ve petrol yeşili çuha
- Telefon ve masaüstünde aynı elin iki ayrı kadrajı

## Colors

### Primary
Altın, puanı, kozu ve odağı işaretler. Oyna düğmesinde altın zemin üzerine koyu erik yazı gelir. Menüde ışık alan satırın da yazısı koyulaşır.

### Secondary
Çay kırmızısı, Değiştir gibi ikinci bir hamleyi ayırır. Petrol mavisi yardımcı düğmelere, açık bal rengi joker etiketlerine ayrılır.

### Neutral
Çuhanın üstündeki paneller koyu, metin fildişidir. Kâğıtta bu ilişki tersine döner. Kupa ve karo kızıl, maça ve sinek koyu mürekkeple basılır.

**The Koz Rule.** İhalede kozu altın çerçeve, açık zemin ve kartın altındaki baklava işaretiyle göster.

## Typography

Jersey 10 başlıklara, puanlara ve hamlelere köşeli bir ritim verir. Rubik, açıklamalarda ve küçük etiketlerde Türkçe karakterleri açık tutar. Puan hesabında eş genişlikli rakamlar kullan.

**The Tabela Rule.** Bataktro adını tabelada özgün SVG harfleriyle koru. Kartların köşe değerlerini de baskı kalıbından al.

## Layout

- Yatay girişte sol duvar menüye, sağ taraf Papaz’a ayrılır. Dikeyde manzara üstte, tabela ve seçenekler altta ortalanır. Kısa yatay ekranda satır araları daralır.
- Temel sütun 660 px, deste kataloğu en çok 720 px genişliğindedir. En az 921 × 740 px alanda oyun 1110 px’e, puan ve hamle şeritleri 760 px’e kadar açılır.
- 430 px ve altında yan pay 16 px’e iner. Katalog 620 px altında 13 sütundan 7’ye düşer. İhalede sekiz kart aynı sırayı korur.
- Yükseklik 539 px veya altındaysa HTML elini göster. Genişlik de en az 540 px ise başlıkla puanı yan yana yerleştir ve eli tek sıraya al.

## Elevation & Depth

**The Tuş Rule.** Düğmenin üstüne ince bir ışık, altına koyu bir iç kenar ver. Basıldığında kenarı kaldır ve yüzeyi 2 px indir.

Kartın altındaki kâğıt çizgisi ve kısa gölge, üst üste binen yüzleri ayırır. Diyalog açıldığında arka alan kararır. Hareket azaltıldığında buhar, parıltı ve havada yükselen puanlar gizlenir.

## Shapes

Düğme ve puan panellerinin köşelerini 4 ve 7 px basamaklarla kes. Kâğıtla diyalogda hafif kavis kullan. İskambil simgeleri 9 × 9 alana oturur. Tam kart baskısı 56 × 78 birimdir.

## Components

- **Menü.** Simge, ad, kısa bilgi ve ok aynı satırdadır. Fare veya klavye odağı altın vurguyu taşır. Ok tuşları gezinir, Enter seçer.
- **Hamleler.** Standart düğme en az 44 px yüksekliğindedir. Klavye odağında içte altın çizgi görünür. Kullanılamayan oyun hamlelerinin parlaklığı ve doygunluğu düşer.
- **Masa kodu.** Dört harfi ortala, büyük harflerle ve geniş aralıkla göster. Alan adını ekran okuyucuya ver.
- **Kartlar.** WebGL ve SVG aynı kalıbı kullanır. Küçük önizlemelerde değer ve simgeyi öne çıkar. Seçili kartı yükselt, puan getirmeyen seçimi karart.
- **Jokerler.** Küçük çizimle adı bir arada tut. Etikete basınca etkisini göster.

## Do's and Don'ts

### Do
- Kart seçildiğinde el adını, fiş × çarpan hesabını ve hedefe etkisini birlikte güncelle.
- İhalede ödül ve cezayı artı ve eksi işaretleriyle ayır.
- Klavyeyle seçilen kartı HTML görünümünde de belirgin tut.

### Don't
- Papaz’ın yüzünü menüyle kapatma.
- Piksel simgelerini sistem emojileriyle değiştirme.
- Oyun alanındaki boşluğu ek panellerle doldurma.
