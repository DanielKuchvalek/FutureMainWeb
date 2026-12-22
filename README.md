# Utopia Realization – firemní web

Jednostránkový web firmy Utopia Realization s.r.o. (weby, e-shopy a aplikace). Ukazuje proball.cz, handballturnaje.cz, LIONS Handball, Handball Camp, Meandrie a ClubOrg.

## Co web umí
- **Úvod s logem** – dlaždice s vyříznutým U se promění v R, uvnitř běží mozaika naší práce; při rolování se do loga vletí (Canvas 2D)
- **Každý projekt má vlastní ukázku** – míče, které se dají házet, funkční filtr turnajů, výsledková tabule, řeka kreslená rolováním, telefony s aplikací ClubOrg
- **Postup** – jeden web vzniká před očima od zadání přes skicu po spuštění
- **Přístupnost** – při `prefers-reduced-motion` je stránka statická a úplná, videa jdou zastavit
- **Kontaktní formulář v PHP** – validace, limit z jedné IP, ukládání do `storage/`, volitelně e-mail

## Struktura
- `index.html`, `assets/css/main.css`
- `assets/js/mark.js` – tvar loga (U → R), používá ho úvod i hlavička
- `assets/js/hero.js`, `balls.js`, `demos.js`, `scenes.js`, `stretch.js` – jednotlivé scény
- `assets/js/scroll.js` – společná smyčka pro animace řízené rolováním
- `assets/js/vendor/lenis.js` – plynulé rolování (MIT)
- `assets/img/logo.svg` – logo

Bez sestavování. Lokálně: `php -S localhost:8000`

## Před spuštěním
- v `kontakt.php` vyplnit `RECIPIENT` (jinak se zprávy jen ukládají do `storage/zpravy.jsonl`)
- do patičky v `index.html` doplnit IČO, sídlo a zápis v obchodním rejstříku

---
Autor: Daniel Kuchválek
