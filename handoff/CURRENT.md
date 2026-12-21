# Bataktro · The Stolen Sunrise v2.3

Durum: active — codex — 2026-12-21 22:35
Son agent: codex (gpt-6.3-astra, effort high)
Son oturum: 2026-12-21 22:35
Son log: handoff/log/2026-12-21-2235-codex.md

## Güncel sürüm

- [Chrome](http://localhost:4173/) ve [tek dosyalık oyun](../renders/final/Bataktro.html). Oyun İngilizce. Night Pond başlangıç. Solo’da 18 farklı durak var. [Çizim ve hareket notları](../DESIGN.md).
- Solo’da kapı sayacı rakip defterini açar. İhale ekranındaki Meet rivals bölümünde sıradaki masalar var. Tur sonundaki dükkândan Open portal ile geçilir.
- Klasik Batak ayrı. Dört dağıtım, 12 kart, ayrı kayıt. İhaleli masalarda 4 kapalı kart ve Mirror Joker. İhaleyi alan dört kartı görür. Ortadan seçtiği kadar kartı elinden verir. 0–4 kart takas edebilir.
- Eşitlikte en son eşleşen kart kazanır. İlk renk sabit, koz üstün. Pas veren rakibi batırmaya çalışır. Solo savunmasında yasal açık kart takası ve Undo var. İhale ödemesi tekrar denemeye taşınır.
- Solo gerçek dört kişilik löve, Sidecard, 18 blind, altı gece, 6 tarz, 48 damga, Daily Deal ve Endless içeriyor. Kayıtlar yerel. İlk öğretici How to play düğmesinde. [Kılavuz](../README.md).
- Aynı ağda 2–6 oyunculu PvP. Kalıcı desteden 4 puan kart değişikliği ve 3 joker taşınıyor. Tur bonusu en fazla +4. Kayıt farklı cihazlara Profile içindeki kodla aktarılıyor.
- 17 yol eşyası, 54 rakip için açılış ve hamle tercihleri, artan ateş ödülü, bağlayıcı ihale, boss’ta üç kat skorla ücretsiz yenileme ve son lövesi üç güneşlik final düellosu.
- İlk mağazada ücretsiz Joker, artan hedefler, işaretli kartlar, Rescue, Showdown, Hunt ve 54 rozet var. Gate 2’de yeni ateş seçimleri en az iki löve istiyor. D takas ve savunma takasını geri alma, R kart çekme veya Rescue. Günlük ve PvP’de rozet etkisi yok.
- İlk Joker ödülünün ardından Steal the key açılıyor. Toplam 11 kısa rota, Switch ve açık eller var. Glass açılışını seçince Foxglove’da One quiet theft çıkıyor. Tam bir löve kazan. F tuşu Shadow, Burn veya son hamlede Grit ya da mühür harcar. Gate safe savunmada kalan löveleri ihale sahibine verir.
- [v2.3 oynanış raporu ve ekranlar](log/2026-12-21-2235-codex.md). Dört grupta 12 yeni ajan, 396 löve, 10 yeni koşu. Son grup 8/10 sarma, 7/10 tekrar açma. 10/10 hedefine ulaşılmadı. İkinci ışından sonra koşu uzunluğu ve bazı kombinasyonların puan hedefini erken tüketmesi açık. 181 test, typecheck, üretim paketi ve Chrome kontrolleri geçti.
- v2.2 geçmişi · [Beş tur bağımsız değerlendirme ve denge ölçümleri](log/2026-12-21-2128-codex.md). 15 ajan 500 löve oynadı. Yedisi tekrar denedi, ikisi yeni koşu açtı. Son grubun sarma ortalaması 7,2 ve tekrar açma ortalaması 5,7. 154 otomatik test, tip kontrolü, build ve Chrome testleri geçti. [Önceki teknik testler](log/2026-12-21-1939-codex.md). Fiziksel telefon, harici PeerJS ve uzun vadeli insan testi bekliyor.
- Motor değişmedi. Remote değiştirilmedi. Yayın ve push yok.

## Sıradaki

Kullanıcıyla açık Chrome sürümü üzerinden devam. Yerel sunucuyu başlatmak gerekirse proje klasöründe `npm run build && npm run preview -- --port 4173 --strictPort`. Sunucuyu yeniden başlatmadan önce etkin maçları kontrol et.
