# Utopia Realization – firemní web

Jednostránkový web firmy Utopia Realization s.r.o. (weby, e-shopy a aplikace). Ukazuje proball.cz, handballturnaje.cz, LIONS Handball, Handball Camp, Meandrie a ClubOrg.

## Co web umí
- **Všechny projekty na první obrazovce** – seznam a jeden list, který se při změně prohne a odletí (vlastní WebGL, bez knihoven)
- **Detail projektu** – otevírá se přes stránku, má vlastní adresu (`#proball`, `#cluborg`…), telefon v detailu jde rolovat
- **Logo** – při příchodu se dlaždice s U promění v R a odletí do hlavičky
- **Přístupnost** – při `prefers-reduced-motion` bez animací, vše jde ovládat klávesnicí
- **Kontaktní formulář v PHP** – validace, limit z jedné IP, ukládání do `storage/`, volitelně e-mail

## Struktura
- `index.html`, `assets/css/main.css`
- `assets/js/stage.js` – první obrazovka a list ve WebGL
- `assets/js/cases.js` – detaily projektů
- `assets/js/logo.js`, `mark.js` – logo a jeho proměna (soubor s logem: `assets/img/logo.svg`)
- `assets/js/ui.js` – formulář
- `assets/img/list/` – náhledy projektů 1440×810

Bez sestavování. Lokálně: `php -S localhost:8000`

## Před spuštěním
- v `kontakt.php` vyplnit `RECIPIENT` (jinak se zprávy jen ukládají do `storage/zpravy.jsonl`)
- do patičky v `index.html` doplnit IČO, sídlo a zápis v obchodním rejstříku

---
Autor: Daniel Kuchválek
