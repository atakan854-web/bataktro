# Bataktro · Dawn Run v3.0

Durum: active — codex — 2026-12-22 00:31
Son agent: codex (gpt-6.3-astra, effort high)
Son oturum: 2026-12-22 00:31
Son log: handoff/log/2026-12-22-0031-codex.md

## Güncel sürüm

- [Chrome](http://localhost:4173/) · [Tek dosyalık oyun](../renders/final/Bataktro.html) · [Oynanış, ekranlar ve QC](log/2026-12-22-0031-codex.md) · [Balatro+ incelemesi](../notes/balatro-review.md). Yerel dal `codex/bataktro-dawn`.
- Oyun İngilizce. İki bölüm, sekiz kapı, sekiz deste. Açılış, sol Small Blind, sağ Big Blind ve karşıdan başlayan Boss Blind. Gömüden 0–4 kart takas edilir. Koz dışı son eşleşme kazanır. Açılış renginden kart varken aynı değerde kozla kesilemez. Klasik Batak, 18 kapılı Long voyage, eski kayıtlar ve PvP ayrı.
- [Claude’un kararı kaydettiği handoff](log/2026-12-22-0001-claude-code-audit.md) ve [Gemini denetimi](../ops/audit-2026-12-22-gemini.md) işlendi. Vesper son güneş hesabı, Wild sinerjisi, saat yönü, masaüstü dikey kilidi, Joker sayaçları ve tekrar takas düzeltildi.
- 214 test, tip kontrolü, üretim, Chrome ve çevrimdışı kontrol geçti. 12 oyuncu ajan 444 löve oynadı, dört oyuncu yeni koşuda kart oynadı. Son grubun sarma puanı 8/10, tekrar açma isteği 7/10. Son görsel incelemeler 8,5–8,9/10. Ortak GOTY hükmü yok.
- [Önceki v2.3](log/2026-12-21-2235-codex.md) ve [v2.2](log/2026-12-21-2128-codex.md) saklı. Motor ve uzak repo değişmedi. Yayın ve push yok.

## Sıradaki

İlk boss sonrası oyuncunun devam edip etmemesi, yüksek çarpanlarda puan hedefinin ağırlığı, fiziksel telefon ve gerçek kişilerle PvP açık. Vite giriş kodu 900 kB uyarı sınırını geçiyor. İsim ve dağıtım kararları yayın öncesinde kullanıcıya ait.

4173 önizlemesi açıksa etkin maçı kesme. Gerekirse proje dizininde `npm run build && npm run preview -- --port 4173 --strictPort`. Balatro+ kişisel kaydında ikinci boss sonrası Ante 5/8, tur 9, bakiye 75 ve Cash Out 13 bekliyor.
