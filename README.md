# 🃏 Bataktro

**A poker-hand roguelike with Batak's trumps and bids.** Grind alone to forge your own permanent deck, then sit down at a table with up to 5 friends and play it against theirs. HTML + Three.js, played in the browser on your phone.

## v1.2 · İkindi · 21 Aralık 2026

Açılışta İstanbul, masada piksel iskambil yüzleri ve 14 joker var. Telefon ve masaüstü kayıtları birbirinden bağımsızdır. Ana menüde fare, dokunma veya yukarı ve aşağı oklarla seçim yap. Enter seçimi açar. Türkçe arayüzde soru işareti kuralları, sol üstteki oyuncu adı profili ve yedeklemeyi açar. Proje notları ilk tasarımı anlatır. Çalışan sürümün kuralları aşağıdadır.

- **Yalnız** · 6 bölüm × 3 masa. Temel hedefler 300, 800, 1.600, 3.000, 5.200 ve 8.000. Bölüm içinde çarpanlar 1, 1,5 ve 2. Üç usta kuralı, 14 joker, Fal ve Usta var. İhaleden önce ilk elini ve kozları görürsün. El seçerken puan vermeyen kartlar soluk görünür. Kasa seçimi her iki bölümde bir artar. Finali kazanırsan beş hakkın olur.
- **Destem** · 30 puan, 40–60 kart ve en fazla 3 joker. Kopya ile üstündeki güç ayrı seçimlerdir. Kasa açıkken bir seçimi geri alırsan hakkın iade edilir. Kopyayı geri almak üzerindeki seçimleri de iade eder. Aktif koşu ve profil tarayıcıda aynı kayıtta saklanır. BTK1 yedeği yalnızca kalıcı profili taşır. Aynı tarayıcı ve aynı adresi kullan.
- **Masa** · Masa kur, davet bağlantısını kopyala. Aynı Wi-Fi üzerinden 2–6 kişi, boş koltuklara isteğe bağlı botlar. Üç el, her elde beş löve. Masa sahibi sonuçlardan sonraki löveye geçer. Bağlantı koparsa aynı sekme ve adres üzerinden dört harfli kodla dön. Yerel maçta masa sahibinin geri dönmesi için iki dakika var. Masa sahibi kopan konuğun yerine geçici bot atayabilir. Konuk aynı sekmede Masaya dön ile yerini geri alır.

## Yerel çalışma

Node 24 ve npm ile proje klasöründe çalıştır.

```sh
npm ci
npm run build
npm run preview -- --port 4173 --strictPort
```

[Oyunu aç](http://localhost:4173/). Bu sunucu derlenmiş oyunu yerel ağda sunar. Geliştirme için `npm run dev` kullan. İki komut da yerel Masa hakemini başlatır. Tek başına statik dosya sunucusunda Masa için PeerJS ve internet gerekir. Yerel ağ sürümü önceliklidir. Herkese açık yayın yapılmadı.

```sh
npm test
npm run typecheck
npm run simulate -- 100
BAT_URL=http://localhost:4173/ npm run check:browser
BAT_URL=http://localhost:4173/ node tools/screens.mjs
```

Tarayıcı testi Chrome kullanır. Ekran kanıtları `renders/review/` altındadır. `?seed=KOZ7` aynı desteyle aynı dağıtımları üretir. `&dev` deneme güçlendirmeleri ekler. 1–8 kart seçer, Enter oynar, D değiştirir, S sıralar. Esc seçimi temizler. Seçim yoksa Yalnız modunda duraklatır, Masa modunda çıkış onayını açar.

Görsel ve paket kaynakları [notes/sources.md](notes/sources.md) içinde. Güncel çalışma kaydı [handoff/CURRENT.md](handoff/CURRENT.md) içinde.

## İlk tasarım belgeleri

| File | What's in it |
|---|---|
| [NOTES.md](NOTES.md) | **Your notebook** — open questions, inbox, parking lot, play-log & dev-log templates |
| [docs/01-balatro-teardown.md](docs/01-balatro-teardown.md) | Why Balatro works: loop, numbers, scoring pipeline, pillars, scope traps |
| [docs/02-game-design.md](docs/02-game-design.md) | Both modes: Koz, İhale, Destem + banking + budget, Masa rules |
| [docs/03-jokers-draft.md](docs/03-jokers-draft.md) | ~23 original joker ideas with hooks + table suitability |
| [docs/04-tech-plan.md](docs/04-tech-plan.md) | Stack, architecture, folder layout, Three.js, profile/backup code, PeerJS networking |
| [docs/05-sprint-plan.md](docs/05-sprint-plan.md) | Day-by-day Dec 1–10, cut list, risks |
| [docs/decisions.md](docs/decisions.md) | Decisions log |
