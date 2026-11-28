# NS-design-skill

**NS Design** tasarım sistemi için bir Claude Code skill'i. Kağıt, mürekkep ve mor bir çizgi. [sakuga-vfx](https://github.com/finktheartist/sakuga-vfx)'in renk paleti, şekil dili ve fontlarından esinlenmiş, abartılı efektleri çıkarılmış bir arayüz kütüphanesi ve Claude Code skill'i. Kontroller dururken sade, basınca ezilip bırakınca yay gibi taşıyor.

## Neler var

- **tokens.css**: açık ve koyu mod renkleri, fontlar, boşluklar, köşe yarıçapları, düz ofset gölgeler
- **ui.css**: `kl-*` sınıfları: buton, menü, kart, form alanları, arama, temalı açılır liste, anahtar, onay kutusu, radyo, chip, seçim kartı, liste ve ayar satırı, slider, sekmeler ve segment kontrolü, progress, spinner, skeleton, rozet, avatar grubu, tablo, uyarı, toast, modal, ipucu, boş durum, navbar, sidebar, alt menü ve masaüstü düzeni (`kl-shell`)
  - yeni: akordeon, yol izi, sayfalama, adımlar, sayı alanı, etiket ve etiket girişi, çekmece (drawer), komut paleti (Ctrl+K), istatistik kutusu, zaman çizelgesi, dosya bırakma, kod bloğu
- **spring.js**: bağımlılığı olmayan yay motoru (`squash`, `springVar`, `bind()`, `toast()`)
- **components.tsx**: aynı sınıfları kullanan React bileşenleri ve hook'lar (`useTheme`, `useSquash`, `useSpringVar`, `useToast`)
- **scripts/add-to-project.mjs**: projeye kurulum (React için `src/ui`, düz HTML için `--plain`)
- **scripts/check-ui.mjs**: kural denetleyicisi (ham renk, yabancı font, gradyan, bulanık gölge, başka UI ya da animasyon kütüphanesi)
- **assets/demo/**: tüm bileşenler düz HTML (`gallery.html`) ve React (`App.tsx`) olarak, ayrıca iki hazır ekran şablonu: masaüstü panel (`dashboard.html`) ve tanıtım sayfası (`landing.html`)
- **references/patterns.md**: ekran tasarlama yöntemi: beş soru, ekran başına vurgu bütçesi, boşluk ritmi, hazır düzen tarifleri, durumlar (boş, yükleniyor, hata), metin dili, yap/yapma listesi ve bitirmeden önce eleştiri turu

## Kurulum

Skill'i Claude Code'un skill klasörüne klonla (klasör adı küçük harf olmalı):

```
git clone https://github.com/bilikenes/NS-design-skill.git ~/.claude/skills/ns-design-skill
```

Güncellemek için o klasörde `git pull`.

## Kullanım

Claude Code'da "NS-design-skill ile yap" ya da "NS Design ile yap" demen yeterli. Skill sadece adıyla istendiğinde ya da eğlenceli, çizgi film tarzı bir arayüz istendiğinde devreye girer, varsayılan sistem amber-ui olarak kalır.

Elle kurulum (Tauri + React):

```
npm create tauri-app@latest uygulamam -- --template react-ts
node ~/.claude/skills/ns-design-skill/scripts/add-to-project.mjs uygulamam
cd uygulamam && npm i @fontsource-variable/inter @fontsource/nunito
```

Galeriyi görmek için skill klasörünü bir http sunucusuyla aç ve `assets/demo/gallery.html` sayfasına git (ES modülleri `file://` ile yüklenmez):

```
cd ~/.claude/skills/ns-design-skill
python -m http.server 5175
```

Sonra http://localhost:5175/assets/demo/gallery.html (ayrıca `dashboard.html` ve `landing.html`).

Düz HTML projesine şablonla başlamak için:

```
node ~/.claude/skills/ns-design-skill/scripts/add-to-project.mjs sitem --plain --template=dashboard
```

## Kurallar özetle

Sadece token kullan · iki ton artı bir çizgi · gölgeler bulanık değil, kaydırılmış · pembe sadece vurgu için · mor "açık" durumu için · her ekranda tek mor buton · hareket için easing değil yay · çıkarken solmak yerine küçülerek kaybol · her ekran hem açık hem koyu modda çalışsın.
