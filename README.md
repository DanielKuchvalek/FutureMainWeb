# Utopia Realization – firemní web

Jednostránkový web firmy Utopia Realization s.r.o. (weby, e-shopy a aplikace). Ukazuje proball.cz, handballturnaje.cz, LIONS Handball, Handball Camp, Meandrie a ClubOrg.

## Co web umí
- **3D scéna v reálném čase** – logo z leštěného kovu přistane na víku notebooku, rozsvítí se studio a notebook se otevře s prvním projektem; mezi projekty se zavře, otočí a otevře s dalším
- **Projekty na jeden klik** – lišta dole je vidět hned od začátku, každý projekt má vlastní adresu (`#proball`, `#cluborg`…); jde i rolovat
- **Bez 3D to funguje taky** – při `prefers-reduced-motion` nebo bez WebGL jsou projekty pod sebou jako obyčejná stránka
- **Kontaktní formulář v PHP** – validace, limit z jedné IP, ukládání do `storage/`, volitelně e-mail

## Struktura
- `index.html`, `assets/css/main.css`
- `assets/js/show.js` – rolování, lišta projektů a texty
- `assets/js/scene.js` – 3D scéna, kompozice a přechody
- `assets/js/models.js` – světla, notebook a telefon (vymodelované v kódu)
- `assets/js/logo-shape.js` – předpočítaný 3D tvar loga (ploché logo: `assets/img/logo.svg`)
- `assets/js/ui.js` – formulář
- `assets/js/vendor/three.js` – zmenšený balík knihovny three.js (licence MIT)
- `assets/img/laptop/` (1920×1200) a `assets/img/phone/` (šířka 780) – co běží na obrazovkách; nový projekt = dva obrázky a jeden `<article data-panel>` v `index.html`

Bez sestavování. Lokálně: `php -S localhost:8000`

## Před spuštěním
- v `kontakt.php` vyplnit `RECIPIENT` (jinak se zprávy jen ukládají do `storage/zpravy.jsonl`)
- do patičky v `index.html` doplnit IČO, sídlo a zápis v obchodním rejstříku

---
Autor: Daniel Kuchválek
