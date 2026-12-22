# Utopia Realization – firemní web

Jednostránkový web firmy Utopia Realization s.r.o. (weby, e-shopy a aplikace). Ukazuje proball.cz, handballturnaje.cz, LIONS Handball, Handball Camp, Meandrie a ClubOrg.

## Co web umí
- **3D scéna v reálném čase** – logo z leštěného chromu přistane na víku notebooku, ten se otevře s prvním projektem. Projekty se střídají samy (jde zastavit), nebo klikem v liště, šipkami a přejetím prstu
- **Rolování nedrží** – úvod je jen o půl obrazovky delší, pak stránka normálně pokračuje
- **Projekty zblízka** – každý má panel přesně na výšku okna a další přes něj přijede; fotorealistický záběr od kraje ke kraji podle tématu projektu, na displejích telefonů se obsah opravdu posouvá. Na mobilu a na výšku jsou to karty pod sebou
- **Kontakt** – výběr služby, čtyři kroky spolupráce, obyčejný čitelný formulář
- **Načítání** – logo se plní podle skutečného načítání a pak se proletí výřezem U na stránku (`assets/js/intro.js`). Při návratu v rámci jedné návštěvy je kratší, s omezeným pohybem se vynechá
- **Patička** – fotorealistický snímek kovové cedule na betonové zdi (`cedule.webp`, pro mobil `cedule-mobil.webp`). Stín stromu je zvlášť (`cedule-stin*.webp`) a lehce se hýbe, odlesk na kovu jde za myší (maska `cedule-kov.webp`). Pod ním věcné údaje a odkazy
- **Velikosti** – vše se řídí proměnnou `--u` v `main.css`, která hlídá šířku i výšku okna
- **Bez 3D to funguje taky** – při `prefers-reduced-motion` nebo bez WebGL jsou projekty pod sebou jako obyčejná stránka
- **Formulář v PHP** – validace, limit z jedné IP, ukládání do `storage/`, volitelně e-mail

Jediná barva navíc je oranžová `#ff4a0a` (`--accent` v CSS a `ACCENT` v `models.js`, odkud se odráží v chromu).

## Struktura
- `index.html`, `assets/css/main.css`
- `assets/js/show.js` – rolování, lišta projektů a texty
- `assets/js/motion.js` – nadpisy, texty, karty a kroky při rolování, štítek u kurzoru, odlesk na ceduli
- `assets/js/scene.js` – 3D scéna, kompozice a přechody
- `assets/js/models.js` – světla, notebook a telefon (vymodelované v kódu)
- `assets/js/logo-shape.js` – předpočítaný 3D tvar loga (ploché logo: `assets/img/logo.svg`)
- `assets/js/ui.js` – hlavička, formulář a nápis v patičce
- `assets/js/vendor/three.js` – zmenšený balík knihovny three.js (licence MIT)
- `assets/img/sceny/` – vyrenderované záběry projektů (1900 × 1520, poměr 5 : 4) a služeb (1100 × 880). Osvětlení z volných HDR snímků prostředí (CC0, balíček `@pmndrs/assets`). Polohu živého displeje určují čtyři rohy v `data-live` v `index.html`
- `assets/img/laptop/` (1920×1200) a `assets/img/phone/` (šířka 780) – co běží na obrazovkách; nový projekt = dva obrázky a jeden `<article data-panel>` v `index.html`

Bez sestavování. Lokálně: `php -S localhost:8000`

## Před spuštěním
- v `kontakt.php` vyplnit `RECIPIENT` (jinak se zprávy jen ukládají do `storage/zpravy.jsonl`)
- do patičky v `index.html` doplnit IČO, sídlo a zápis v obchodním rejstříku

---
Autor: Daniel Kuchválek
