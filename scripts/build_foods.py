"""Convert the BLS 4.0 spreadsheet into public/data/foods.json.

Usage: python scripts/build_foods.py path/to/BLS_4_0_Daten_2025_DE.xlsx

Source: Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0,
Deutsche Nährstoffdatenbank. Karlsruhe. DOI: 10.25826/Data20251217-134202-0, CC BY 4.0.
Download: https://www.blsdb.de (Download BLS-Daten).
"""
import json
import sys
from pathlib import Path

import openpyxl

# BLS component code -> (app nutrient key, factor to the app's unit)
MAPPING = {
    'ENERCC': ('kcal', 1), 'PROT625': ('protein', 1), 'FAT': ('fat', 1), 'FASAT': ('satFat', 1),
    'CHO': ('carbs', 1), 'SUGAR': ('sugar', 1), 'FIBT': ('fiber', 1), 'NACL': ('salt', 1),
    'WATER': ('water', 1), 'VITAA': ('vitA', 1), 'VITD': ('vitD', 1), 'VITE': ('vitE', 1),
    'VITK': ('vitK', 1), 'VITC': ('vitC', 1), 'THIA': ('vitB1', 1), 'RIBF': ('vitB2', 1),
    'NIAEQ': ('niacin', 1), 'VITB6': ('vitB6', 0.001), 'FOL': ('folate', 1),
    'VITB12': ('vitB12', 1), 'CA': ('calcium', 1), 'MG': ('magnesium', 1), 'FE': ('iron', 1),
    'ZN': ('zinc', 1), 'ID': ('iodine', 1), 'K': ('potassium', 1), 'NA': ('sodium', 1),
    'FAPUN3': ('omega3', 1),
}

GROUPS = {
    'B': 'Brot und Brötchen', 'C': 'Getreide und Getreideprodukte', 'D': 'Backwaren und Gebäck',
    'E': 'Teigwaren und Eier', 'F': 'Obst', 'G': 'Gemüse', 'H': 'Hülsenfrüchte, Nüsse und Samen',
    'K': 'Kartoffeln, Stärke und Pilze', 'M': 'Milch und Milchprodukte', 'N': 'Alkoholfreie Getränke',
    'P': 'Alkoholische Getränke', 'Q': 'Fette und Öle', 'R': 'Gewürze, Würzmittel und Saucen',
    'S': 'Süßwaren und Zucker', 'T': 'Fisch und Meeresfrüchte', 'U': 'Fleisch',
    'V': 'Wild, Geflügel und Innereien', 'W': 'Wurst und Fleischwaren', 'X': 'Gerichte und Zubereitungen',
    'Y': 'Gerichte und Zubereitungen',
}


def round_sig(v: float) -> float:
    if v == 0:
        return 0
    if abs(v) >= 100:
        return round(v)
    if abs(v) >= 10:
        return round(v, 1)
    if abs(v) >= 1:
        return round(v, 2)
    return float(f'{v:.3g}')


def main(src: str) -> None:
    wb = openpyxl.load_workbook(src, read_only=True)
    ws = wb.worksheets[0]
    rows = ws.iter_rows(values_only=True)
    header = next(rows)
    cols = {}
    for i, h in enumerate(header):
        if not h:
            continue
        code = str(h).split(' ')[0]
        if code in MAPPING and '[' in str(h):
            cols[i] = MAPPING[code]
    foods = []
    for r in rows:
        if not r[0]:
            continue
        values = {}
        for i, (key, factor) in cols.items():
            v = r[i]
            if isinstance(v, (int, float)):
                values[key] = round_sig(v * factor)
        foods.append({'k': r[0], 'n': r[1], 'c': GROUPS.get(r[0][0], 'Sonstiges'), 'v': values})
    out = Path(__file__).resolve().parent.parent / 'public' / 'data' / 'foods.json'
    out.write_text(json.dumps(foods, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'{len(foods)} foods, {len(cols)} nutrients -> {out} ({out.stat().st_size // 1024} KB)')


if __name__ == '__main__':
    main(sys.argv[1])
