"""Fusionne scripts/i18n/en-*.tsv (index<TAB>anglais) avec la liste des chaînes françaises → src/content/en-overrides.json (clé = texte français).
Les chaînes générées par modèle (explications de problèmes, « Mat en N coups ») sont traduites par motif dans src/content/english.ts."""
import json, glob, re, sys
fr = json.load(open(sys.argv[1]))
tr = {}
for f in sorted(glob.glob('scripts/i18n/en-*.tsv')):
    for line in open(f, encoding='utf-8'):
        line = line.rstrip('\n')
        if line:
            i, t = line.split('\t', 1); tr[int(i)] = t
out = {fr[i]: t for i, t in tr.items() if i < len(fr)}
json.dump(out, open('src/content/en-overrides.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)
print(len(out), 'traductions')
