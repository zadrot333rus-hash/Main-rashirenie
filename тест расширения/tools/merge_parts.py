#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Сборка единого content.js из модулей content/01..16 (порядок по номеру).

Формат идентичен сборкам v221/v222: тексты модулей склеиваются через '\\n'
(каждый модуль уже заканчивается переводом строки — между модулями остаётся
ровно одна пустая строка). Заголовки модулей НЕ срезаются — так собирался
content.js, который сейчас у оператора, и байт-в-байт такой же файл получаем
здесь (минимальный диф при обновлении).

ВАЖНО: content/content.js (старая сборка, лежит рядом с модулями) в glob
не попадает — иначе она приклеилась бы в конец новой сборки и код задвоился.

Использование:
    python3 tools/merge_parts.py            # собрать content.js (корень + content/)
    python3 tools/merge_parts.py --check    # проверить совпадение байт-в-байт
"""
import os, sys, glob, re

HERE = os.path.dirname(os.path.abspath(__file__))
EXT_ROOT = os.path.dirname(HERE)
PARTS_DIR = os.path.join(EXT_ROOT, 'content')
OUTS = [os.path.join(EXT_ROOT, 'content.js'), os.path.join(PARTS_DIR, 'content.js')]

files = sorted(
    p for p in glob.glob(os.path.join(PARTS_DIR, '*.js'))
    if re.match(r'^\d{2}_', os.path.basename(p))
)
assert files, f'В {PARTS_DIR} нет модулей'

merged = '\n'.join(open(p, encoding='utf-8').read() for p in files)

if '--check' in sys.argv:
    ok = all(os.path.exists(o) and open(o, encoding='utf-8').read() == merged for o in OUTS)
    print('СОВПАДАЕТ байт-в-байт' if ok else 'ОТЛИЧАЕТСЯ от существующего content.js')
    sys.exit(0 if ok else 1)

for out in OUTS:
    with open(out, 'w', encoding='utf-8') as f:
        f.write(merged)
print(f'Собрано {len(files)} модулей, {merged.count(chr(10))} строк → ' + ', '.join(os.path.basename(os.path.dirname(o)) or 'корень' for o in OUTS))
