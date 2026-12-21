"""Build public/data/recipes.json from Wikibooks (German cookbook) and TheMealDB.

Usage: python scripts/build_recipes.py wikibooks_pages.json themealdb_meals.json

- wikibooks_pages.json: {title: wikitext} for all "Kochbuch/..." pages, e.g. extracted
  from the dewikibooks pages-articles dump (dumps.wikimedia.org) or scripts/fetch_wikibooks.py.
- themealdb_meals.json: list of meal objects from https://www.themealdb.com/api/json/v1/1/search.php?f=a..z

Ingredients are matched to BLS 4.0 foods via scripts/ingredients.py. Quantities are converted
to grams with rough household measures. Recipes whose ingredients cannot be matched well are dropped.
"""
import json
import re
import sys
from fractions import Fraction
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from ingredients import ENTRIES, SPICES  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
FOODS = {f['k']: f for f in json.loads((ROOT / 'public' / 'data' / 'foods.json').read_text(encoding='utf-8'))}

SYN = []  # (synonym, code, piece, density)
for code, piece, dens, syns in ENTRIES:
    for s in syns.split(';'):
        SYN.append((s.strip().lower(), code, piece, dens or 1.0))
SPICE_SET = {s.strip().lower() for s in SPICES.split(';')}
SYN.sort(key=lambda x: -len(x[0]))

FRACS = {'½': '1/2', '¼': '1/4', '¾': '3/4', '⅓': '1/3', '⅔': '2/3', '⅛': '1/8'}
WORDNUM = {'ein': 1, 'eine': 1, 'einen': 1, 'einem': 1, 'einer': 1, 'zwei': 2, 'drei': 3, 'vier': 4, 'fünf': 5,
           'sechs': 6, 'acht': 8, 'zehn': 10, 'halbe': 0.5, 'halben': 0.5, 'a': 1, 'an': 1, 'one': 1, 'two': 2,
           'three': 3, 'four': 4, 'half': 0.5}

# unit -> (kind, factor). kind 'g': grams; 'ml': millilitres (times density); 'piece': entry piece weight
UNITS = {
    'g': ('g', 1), 'gr': ('g', 1), 'gramm': ('g', 1), 'kg': ('g', 1000), 'mg': ('g', 0.001),
    'l': ('ml', 1000), 'liter': ('ml', 1000), 'ml': ('ml', 1), 'cl': ('ml', 10), 'dl': ('ml', 100),
    'el': ('ml', 15), 'esslöffel': ('ml', 15), 'tl': ('ml', 5), 'teelöffel': ('ml', 5),
    'prise': ('g', 0.5), 'prisen': ('g', 0.5), 'msp': ('g', 0.3), 'messerspitze': ('g', 0.3),
    'tasse': ('ml', 150), 'tassen': ('ml', 150), 'becher': ('g', 200), 'glas': ('ml', 200), 'gläser': ('ml', 200),
    'dose': ('g', 400), 'dosen': ('g', 400), 'päckchen': ('piece', 10), 'pck': ('piece', 10), 'pkg': ('piece', 10),
    'packung': ('g', 250), 'packungen': ('g', 250), 'bund': ('g', 30), 'zehe': ('g', 4), 'zehen': ('g', 4),
    'scheibe': ('g', 25), 'scheiben': ('g', 25), 'zweig': ('g', 2), 'zweige': ('g', 2), 'handvoll': ('g', 30),
    'würfel': ('piece', 42), 'stück': ('piece', 50), 'stk': ('piece', 50), 'stange': ('g', 40), 'stangen': ('g', 40),
    'blatt': ('g', 2), 'blätter': ('g', 2), 'kopf': ('piece', 300), 'knolle': ('piece', 300), 'schuss': ('ml', 10),
    'spritzer': ('ml', 2), 'tropfen': ('ml', 0.05), 'flasche': ('ml', 750), 'flaschen': ('ml', 750),
    'tube': ('g', 50), 'kanten': ('g', 50), 'bottle': ('ml', 750),
    'cup': ('ml', 240), 'cups': ('ml', 240), 'tbsp': ('ml', 15), 'tbs': ('ml', 15), 'tblsp': ('ml', 15),
    'tablespoon': ('ml', 15), 'tablespoons': ('ml', 15), 'tsp': ('ml', 5), 'teaspoon': ('ml', 5),
    'teaspoons': ('ml', 5), 'oz': ('g', 28), 'ounce': ('g', 28), 'ounces': ('g', 28), 'lb': ('g', 454),
    'lbs': ('g', 454), 'pound': ('g', 454), 'pounds': ('g', 454), 'pinch': ('g', 0.5), 'handful': ('g', 30),
    'bunch': ('g', 30), 'can': ('g', 400), 'tin': ('g', 400), 'tins': ('g', 400), 'cans': ('g', 400),
    'clove': ('g', 4), 'cloves': ('g', 4), 'slice': ('g', 25), 'slices': ('g', 25), 'dash': ('ml', 1),
    'splash': ('ml', 10), 'stick': ('g', 113), 'sprigs': ('g', 2), 'sprig': ('g', 2), 'knob': ('g', 15),
    'large': ('scale', 1.3), 'medium': ('scale', 1.0), 'small': ('scale', 0.7), 'big': ('scale', 1.3),
    'große': ('scale', 1.3), 'großen': ('scale', 1.3), 'kleine': ('scale', 0.7), 'kleinen': ('scale', 0.7),
    'mittelgroße': ('scale', 1.0),
}

NUM_RE = r'(\d+\s+\d+/\d+|\d+/\d+|\d+(?:[.,]\d+)?(?:\s*[-–]\s*\d+(?:[.,]\d+)?)?)'


def parse_qty(s: str):
    s = s.strip().replace(',', '.')
    if re.match(r'^\d+\s+\d+/\d+$', s):
        a, b = s.split()
        return float(a) + float(Fraction(b))
    if '/' in s:
        return float(Fraction(s.replace(' ', '')))
    m = re.match(r'^(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)$', s)
    if m:
        return (float(m.group(1)) + float(m.group(2))) / 2
    return float(s)


def match_food(name: str):
    n = ' ' + re.sub(r'[^a-zäöüßéèêàâç&\- ]', ' ', name.lower()) + ' '
    n = re.sub(r'\s+', ' ', n)
    for spice in sorted(SPICE_SET, key=len, reverse=True):
        if re.search(r'(?<![a-zäöüß])' + re.escape(spice) + r'(?![a-zäöüß])', n):
            # spice words only count when nothing more specific matches first
            spice_hit = spice
            break
    else:
        spice_hit = None
    for syn, code, piece, dens in SYN:
        if re.search(r'(?<![a-zäöüß])' + re.escape(syn) + r'(?![a-zäöüß])', n):
            if spice_hit and len(spice_hit) > len(syn):
                return 'SPICE', None, 1
            return code, piece, dens
    if spice_hit:
        return 'SPICE', None, 1
    # German compound nouns: "Bio-Zuchtlachs" ends with "lachs"
    for word in n.split():
        for syn, code, piece, dens in SYN:
            if len(syn) >= 4 and ' ' not in syn and word.endswith(syn):
                return code, piece, dens
    return None, None, 1


def parse_line(qty_text: str, unit_text: str, name: str):
    """Returns (code, grams) or (None, None) when unmatched; grams None when amount unknown."""
    code, piece, dens = match_food(name)
    if code is None:
        return None, None
    if code == 'SPICE':
        return 'SPICE', 0
    qty = None
    if qty_text:
        try:
            qty = parse_qty(qty_text)
        except (ValueError, ZeroDivisionError):
            qty = WORDNUM.get(qty_text.lower())
    unit = UNITS.get((unit_text or '').lower().rstrip('.'))
    if qty is None and unit is None:
        fat = FOODS[code]['v'].get('fat', 0) > 80
        return code, 10 if fat else 5
    qty = 1 if qty is None else qty
    if unit is None or unit[0] == 'scale':
        scale = unit[1] if unit else 1
        return code, qty * (piece or 50) * scale
    kind, factor = unit
    if kind == 'g':
        return code, qty * factor
    if kind == 'ml':
        return code, qty * factor * dens
    return code, qty * (piece or factor)


# ---------- Wikibooks ----------
def clean_wiki(s: str) -> str:
    s = re.sub(r'\[\[(?:Bild|Image|Datei|File):[^\]]*\]\]', '', s)
    s = re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', r'\1', s)
    s = re.sub(r'\[https?://\S+\s([^\]]*)\]', r'\1', s)
    s = re.sub(r"'''?|<ref[^>]*>.*?</ref>|<[^>]+>|\{\{[^}]*\}\}|&nbsp;?|&thinsp;?", ' ', s)
    return re.sub(r'[ \t]+', ' ', s).strip()


DE_LINE = re.compile(r'^\s*(' + NUM_RE + r'|[½¼¾⅓⅔]|ein(?:e[nmr]?)?|zwei|drei|vier|fünf|sechs|acht|zehn|halbe[n]?)?\s*'
                     r'(?:(' + '|'.join(sorted((u for u in UNITS if not u.isascii() or u in (
                         'g', 'gr', 'gramm', 'kg', 'mg', 'l', 'liter', 'ml', 'cl', 'dl', 'el', 'tl', 'prise', 'prisen',
                         'msp', 'tasse', 'tassen', 'becher', 'glas', 'dose', 'dosen', 'pck', 'pkg', 'packung',
                         'packungen', 'bund', 'zehe', 'zehen', 'scheibe', 'scheiben', 'zweig', 'zweige', 'handvoll',
                         'stk', 'stange', 'stangen', 'blatt', 'kopf', 'knolle', 'schuss', 'spritzer', 'tropfen',
                         'esslöffel', 'teelöffel', 'messerspitze', 'kleine', 'kleinen', 'flasche', 'flaschen', 'tube', 'kanten')), key=len, reverse=True))
                     + r')\.?(?=\s|$))?\s*(.*)$', re.I)


def parse_de_ingredient(line: str):
    line = clean_wiki(line).strip(' *:#')
    for a, b in FRACS.items():
        line = line.replace(a, b)
    line = re.sub(r'(\d)(g|kg|ml|l)\b', r'\1 \2', line)
    line = re.sub(r'\(.*?\)', ' ', line)
    main = re.split(r'\s+oder\s+|;|,(?!\d)| zum | für | nach ', line)[0]
    m = DE_LINE.match(main)
    if not m:
        return None
    qty, unit, name = m.group(1), m.group(3), m.group(4)
    if not name.strip():
        return None
    return qty, unit, name.strip(), line


def wikibooks_recipes(pages: dict):
    out = []
    for title, text in pages.items():
        if 'Zutaten' not in text:
            continue
        page = title.split('/', 1)[1].strip()
        box = re.search(r'Portionen\s*=\s*([^\n|]*)', text)
        servings_default = None
        if box:
            mm = re.search(r'\d+', box.group(1))
            if mm:
                servings_default = max(1, min(24, int(mm.group())))
        cat = re.search(r'Kategorie\s*=\s*([^\n|]*)', text)
        tags = [cat.group(1).strip()] if cat and cat.group(1).strip() else []
        # Split variants by level-1 headings "=Name="
        parts = re.split(r'\n=([^=\n][^\n]*?)=\s*\n', '\n' + text)
        sections = [(page, parts[0])] + [(parts[i].strip(), parts[i + 1]) for i in range(1, len(parts) - 1, 2)]
        for name, body in sections:
            zm = re.search(r'==\s*Zutaten[^=\n]*==(.*?)(?=\n==[^=]|\Z)', body, flags=re.S)
            if not zm:
                continue
            ingr_lines = [ln for ln in zm.group(1).split('\n') if ln.strip().startswith('*')]
            im = re.search(r'==\s*Zubereitung[^=\n]*==(.*?)(?=\n==[^=]|\n=[^=]|\Z)', body, flags=re.S)
            instructions = ''
            if im:
                instructions = '\n'.join(clean_wiki(ln).lstrip('*#: ').strip() for ln in im.group(1).split('\n'))
                instructions = re.sub(r'\n{2,}', '\n', instructions).strip()
            parsed = [parse_de_ingredient(ln) for ln in ingr_lines]
            out.append({
                'name': name if name and len(name) < 80 else page, 'servings': servings_default, 'tags': tags,
                'lines': [p for p in parsed if p], 'instructions': instructions[:4000],
                'url': 'https://de.wikibooks.org/wiki/' + title.replace(' ', '_'),
                'attribution': 'Rezept aus dem Wikibooks-Kochbuch (de.wikibooks.org), Autoren: Wikibooks-Beitragende, Lizenz CC BY-SA 4.0.',
                'source': 'wb',
            })
    return out


# ---------- TheMealDB ----------
EN_MEASURE = re.compile(r'^\s*(' + NUM_RE + r'|a|an|one|two|three|four|half)?\s*([a-zA-Z]+)?\.?\s*(.*)$')


def mealdb_recipes(meals: list):
    out = []
    for m in meals:
        lines = []
        for i in range(1, 21):
            ing = (m.get(f'strIngredient{i}') or '').strip()
            if not ing:
                continue
            meas = (m.get(f'strMeasure{i}') or '').strip().lower()
            for a, b in FRACS.items():
                meas = meas.replace(a, b)
            meas = re.sub(r'(\d)(g|kg|ml|l|oz|lb|lbs)\b', r'\1 \2', meas)
            mm = EN_MEASURE.match(meas)
            qty, unit = (mm.group(1), mm.group(3)) if mm else (None, None)
            if unit and unit.lower() not in UNITS:
                unit = None
            if qty is None and unit is None and meas and not re.search(r'taste|serve|garnish|frying|dust', meas):
                qty = None
            lines.append((qty, unit, ing, f'{meas} {ing}'.strip()))
        tags = [t for t in [m.get('strCategory'), m.get('strArea') or m.get('strCountry')] if t]
        out.append({
            'name': m['strMeal'], 'servings': None, 'tags': tags, 'lines': lines,
            'instructions': (m.get('strInstructions') or '').replace('\r', '').strip()[:4000],
            'url': f"https://www.themealdb.com/meal/{m['idMeal']}",
            'attribution': 'Rezept von TheMealDB (themealdb.com), englischsprachig.',
            'source': 'mdb', 'id': m['idMeal'],
        })
    return out


BAKED = (r'kuchen|torte|plätzchen|gebäck|keks|stollen|brot|brötchen|muffin|waffel|strudel|lebkuchen|cookie|cake|'
         r'bread|muffin|brownie|tart|pie|dessert|backwaren|süßspeise|pudding|crêpe|pfannkuchen')


def build(raw: dict):
    ingredients = []
    total_lines = 0
    unmatched = 0
    for qty, unit, name, original in raw['lines']:
        if re.match(r'^(zutat|optional|für |for |dekoration|garnitur|teig|füllung|belag)', name.lower()):
            continue
        total_lines += 1
        code, grams = parse_line(qty, unit, name)
        if code is None:
            unmatched += 1
            continue
        if code == 'SPICE' or not grams or grams <= 0:
            continue
        if FOODS[code]['v'].get('fat', 0) > 80 and grams > 300:
            grams *= 0.1  # oil for deep-frying: only a small part ends up in the food
        ingredients.append([code, round(min(grams, 5000), 1), original[:80]])
    if total_lines < 2 or not ingredients or unmatched / total_lines > 0.25:
        return None
    total_g = sum(i[1] for i in ingredients)
    # Without a serving count assume ~350 g per serving for meals and ~100 g for baked goods.
    baked = re.search(BAKED, (raw['name'] + ' ' + ' '.join(raw['tags'])).lower())
    servings = raw['servings'] or max(2, min(24, round(total_g / (100 if baked else 350))))
    kcal = sum(FOODS[c]['v'].get('kcal', 0) * g / 100 for c, g, _ in ingredients) / servings
    if not 40 <= kcal <= 2500:
        return None
    return {'n': raw['name'], 's': servings, 'i': ingredients, 't': raw['instructions'], 'g': raw['tags'],
            'u': raw['url'], 'a': raw['attribution']}


def main(wb_path: str, mdb_path: str) -> None:
    pages = json.loads(Path(wb_path).read_text(encoding='utf-8'))
    meals = json.loads(Path(mdb_path).read_text(encoding='utf-8'))
    raws = wikibooks_recipes(pages) + mealdb_recipes(meals)
    out, seen = [], set()
    stats = {'wb': [0, 0], 'mdb': [0, 0]}
    for r in raws:
        stats[r['source']][0] += 1
        b = build(r)
        if not b or (b['n'].lower(), r['source']) in seen:
            continue
        seen.add((b['n'].lower(), r['source']))
        stats[r['source']][1] += 1
        b['k'] = f"{r['source']}:{len(out)}"
        out.append(b)
    dest = ROOT / 'public' / 'data' / 'recipes.json'
    dest.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'{len(out)} recipes ({stats}) -> {dest} ({dest.stat().st_size // 1024} KB)')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
