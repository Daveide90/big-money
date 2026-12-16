#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Estrae il blocco di funzioni pure di Big Money in un modulo node.

Uso: python3 tools/extract_engine.py app/src/main/assets/index.html tools/engine.js
Il blocco è delimitato nell'HTML da /* ==== ENGINE START ==== */ e /* ==== ENGINE END ==== */.
Dentro ci stanno i calcoli (clientCalc, monthCalc, yearCalc, speseCalc) più seed() e migrate(),
che servono ai test per costruire uno stato valido.
"""
import re, sys, json

# costanti definite fuori dal blocco ma usate dentro: le rimettiamo nel preambolo
PREAMBOLO = (
    'const MONTHS=["Gennaio","Febbraio","Marzo","Aprile","Maggio","Giugno",'
    '"Luglio","Agosto","Settembre","Ottobre","Novembre","Dicembre"];\n'
)


def main(src, out):
    html = open(src, encoding='utf-8').read()
    m = re.search(r'/\* ==== ENGINE START ==== \*/(.*?)/\* ==== ENGINE END ==== \*/', html, re.S)
    if not m:
        print('marcatori ENGINE non trovati', file=sys.stderr); sys.exit(1)
    engine = m.group(1)
    # il seed incorporato: l'ordine degli attributi del tag non è garantito, li accettiamo entrambi
    seed = re.search(
        r'<script[^>]*\bid="seed-data"[^>]*>(.*?)</script>', html, re.S)
    seed_json = seed.group(1).strip() if seed else '{}'
    # nel file il seed è salvato con "<" reso come <: JSON lo rilegge da solo
    # solo i simboli di primo livello: nell'HTML stanno a due spazi di rientro,
    # quelli dentro le funzioni ne hanno di più e non vanno esportati
    names = re.findall(r'^  function ([A-Za-z0-9_]+)\s*\(', engine, re.M)
    names += re.findall(r'^  const ([A-Za-z0-9_]+)\s*=', engine, re.M)
    with open(out, 'w', encoding='utf-8') as f:
        f.write('// generato da tools/extract_engine.py, non modificare a mano\n')
        f.write(PREAMBOLO)
        f.write(engine)
        f.write('\nconst SEED=' + json.dumps(json.loads(seed_json), ensure_ascii=False) + ';\n')
        f.write('module.exports={SEED,MONTHS,' + ','.join(sorted(set(names))) + '};\n')
    print('scritto', out, 'con', len(set(names)), 'simboli')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
