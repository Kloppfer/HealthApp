# HealthApp

Persönliche, serverlose App zum Tracken von Ernährung, Sport, Schlaf und Gewicht.
Läuft als installierbare Web-App (PWA) auf Handy und PC. Alle Daten bleiben lokal
im Gerät (IndexedDB); eine Synchronisation zwischen Geräten folgt.

## Entwicklung

```bash
npm install
npm run dev      # lokaler Entwicklungsserver
npm run build    # Produktions-Build nach dist/
```

Veröffentlicht wird auf GitHub Pages nur bewusst: per Versions-Tag (`git tag v0.2.0 && git push --tags`)
oder manuell über „Run workflow“ im Actions-Tab (so wird es derzeit gemacht). So werden keine Actions-Minuten bei jedem Commit verbraucht.

## Daten

- Nährwerte: Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS),
  Version 4.0 – Deutsche Nährstoffdatenbank. Karlsruhe.
  DOI: 10.25826/Data20251217-134202-0, Lizenz CC BY 4.0, https://www.blsdb.de.
  Die aufbereitete Auswahl (28 Nährstoffe) liegt unter `public/data/foods.json` und
  wird mit `python scripts/build_foods.py <BLS_4_0_Daten_2025_DE.xlsx>` erzeugt.
- Rezepte (`public/data/recipes.json`, erzeugt mit `python scripts/build_recipes.py <wikibooks.json> <themealdb.json>`):
  - Wikibooks-Kochbuch (https://de.wikibooks.org/wiki/Kochbuch), Autoren: Wikibooks-Beitragende,
    Lizenz CC BY-SA 4.0. Die Rezeptdaten sind daher ebenfalls unter CC BY-SA 4.0 weitergegeben.
  - TheMealDB (https://www.themealdb.com), englischsprachige Rezepte.
  - Zutaten werden über `scripts/ingredients.py` den BLS-Lebensmitteln zugeordnet; Mengen und
    Portionen sind automatisch geschätzt.
- Barcodes: Open Food Facts (https://world.openfoodfacts.org), ODbL, Abfrage nur bei Bedarf online.
- Bedarfswerte: gerundete D-A-CH-Referenzwerte (DGE) für Erwachsene,
  siehe `src/lib/nutrients.ts`. Alle Werte sind Richtwerte zur Orientierung.

## Aufbau

- `src/lib/db.ts` – lokales Datenmodell (Dexie/IndexedDB). Jeder eigene Datensatz
  hat `id`, `updatedAt` und `deleted`, damit Geräte später zusammengeführt werden können.
- `src/lib/nutrients.ts` – Nährstoffe und Referenzwerte
- `src/lib/energy.ts` – Grundumsatz (Mifflin-St Jeor) und Tagesbedarf
- `src/pages/` – Seiten der App
