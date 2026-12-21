"""Download the raw wikitext of all German Wikibooks cookbook pages (Kochbuch/...).

Usage: python scripts/fetch_wikibooks.py out.json
Content: Wikibooks-Autoren, CC BY-SA 4.0 (https://de.wikibooks.org/wiki/Kochbuch).
Polite: sequential requests, batches of 50 pages, a pause between calls.
"""
import json
import sys
import time
import urllib.parse
import urllib.request

API = 'https://de.wikibooks.org/w/api.php'
UA = 'HealthAppRecipeImport/0.1 (personal open-source nutrition app; one-off import)'


def call(params: dict) -> dict:
    params = {**params, 'format': 'json', 'formatversion': '2', 'maxlag': '5'}
    url = API + '?' + urllib.parse.urlencode(params)
    for attempt in range(6):
        req = urllib.request.Request(url, headers={'User-Agent': UA})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                text = r.read().decode('utf-8')
            if text.startswith('{'):
                data = json.loads(text)
                if 'error' not in data:
                    return data
        except Exception as e:  # noqa: BLE001
            print('retry', e, file=sys.stderr)
        time.sleep(10 * (attempt + 1))
    raise RuntimeError('API failed: ' + url)


def main(out: str) -> None:
    titles = []
    cont = {}
    while True:
        d = call({'action': 'query', 'list': 'allpages', 'apprefix': 'Kochbuch/', 'apnamespace': '0',
                  'aplimit': '500', 'apfilterredir': 'nonredirects', **cont})
        titles += [p['title'] for p in d['query']['allpages']]
        if 'continue' not in d:
            break
        cont = {'apcontinue': d['continue']['apcontinue']}
        time.sleep(2)
    print(len(titles), 'pages', file=sys.stderr)
    pages = {}
    for i in range(0, len(titles), 50):
        batch = titles[i:i + 50]
        d = call({'action': 'query', 'prop': 'revisions', 'rvprop': 'content', 'rvslots': 'main',
                  'titles': '|'.join(batch)})
        for p in d['query']['pages']:
            revs = p.get('revisions')
            if revs:
                pages[p['title']] = revs[0]['slots']['main']['content']
        print(f'{len(pages)}/{len(titles)}', file=sys.stderr)
        time.sleep(3)
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(pages, f, ensure_ascii=False)


if __name__ == '__main__':
    main(sys.argv[1])
