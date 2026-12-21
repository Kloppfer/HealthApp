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

Jeder Push auf `main` wird per GitHub Actions auf GitHub Pages veröffentlicht.

## Daten

- Nährwerte: Bundeslebensmittelschlüssel (BLS) 4.0, Max Rubner-Institut. Die
  aufbereitete Datei liegt unter `public/data/foods.json` und wird mit
  `scripts/` aus den Originaldaten erzeugt.
- Bedarfswerte: gerundete D-A-CH-Referenzwerte (DGE) für Erwachsene,
  siehe `src/lib/nutrients.ts`. Alle Werte sind Richtwerte zur Orientierung.

## Aufbau

- `src/lib/db.ts` – lokales Datenmodell (Dexie/IndexedDB). Jeder eigene Datensatz
  hat `id`, `updatedAt` und `deleted`, damit Geräte später zusammengeführt werden können.
- `src/lib/nutrients.ts` – Nährstoffe und Referenzwerte
- `src/lib/energy.ts` – Grundumsatz (Mifflin-St Jeor) und Tagesbedarf
- `src/pages/` – Seiten der App
