# Bataktro · Night Pond v1.9

Durum: active — codex — 2026-12-21 18:44
Son agent: codex (gpt-6.3-astra, effort high)
Son oturum: 2026-12-21 18:44
Son log: handoff/log/2026-12-21-1844-codex.md

## Güncel sürüm

- [Chrome](http://localhost:4173/) ve [tek dosyalık oyun](../renders/final/Bataktro.html). Oyun İngilizce. Night Pond tek ana tema. [Çizim ve hareket notları](../DESIGN.md).
- İlk inceleme Batak girişinden. Dört dağıtım, 12 kart, ayrı kayıt. Tüm modlarda 4 kapalı kart ve Mirror Joker. İhaleyi alan dört kartı görür. Ortadan seçtiği kadar kartı elinden verir. 0–4 kart takas edebilir.
- Eşitlikte en son eşleşen kart kazanır. İlk renk sabit, koz üstün. Pas veren rakibi batırmaya çalışır. Solo savunmasında yasal açık kart takası ve Undo var. İhale ödemesi tekrar denemeye taşınır.
- Solo gerçek dört kişilik löve, Sidecard, 18 blind, altı gece, 6 tarz, 48 damga, Daily Deal ve Endless içeriyor. Kayıtlar yerel. İlk öğretici How to play düğmesinde. [Kılavuz](../README.md).
- Aynı ağda 2–6 oyunculu PvP. Kalıcı desteden 4 puan kart değişikliği ve 3 joker taşınıyor. Tur bonusu en fazla +4. Kayıt farklı cihazlara Profile içindeki kodla aktarılıyor.
- 110 otomatik test, tip kontrolü, build ve Chrome testleri geçti. [Test notları](log/2026-12-21-1844-codex.md). Fiziksel telefon, harici PeerJS ve uzun vadeli insan testi bekliyor.
- Motor değişmedi. Remote değiştirilmedi. Yayın ve push yok.

## Sıradaki

Kullanıcıyla açık Chrome sürümü üzerinden devam. Yerel sunucuyu başlatmak gerekirse proje klasöründe `npm run build && npm run preview -- --port 4173 --strictPort`. Sunucuyu yeniden başlatmadan önce etkin maçları kontrol et.
