#!/usr/bin/env python3
"""Собирает одностраничный просмотрщик: template.html + model-data.js + project.js + части viewer/*.js -> omad-3d.html.
python3 build.py [выход.html] [--project другой-проект.js]
Части viewer/ — это куски ОДНОЙ функции-обёртки, склеиваются по порядку номеров (01, 02, …): переменные из ранних частей видны в поздних."""
import sys, pathlib
d = pathlib.Path(__file__).parent
viewer = ''.join(p.read_text(encoding='utf-8') for p in sorted((d/'viewer').glob('[0-9][0-9]-*.js')))
t = (d/'template.html').read_text(encoding='utf-8')
# необязательная закрытая часть (src/private/*.js, в репозиторий не входит) дописывается после данных
# проект (то, чего сейчас нет): src/project.js — только изменения к оригиналу; --project ФАЙЛ берёт другой список (для проверок)
args = sys.argv[1:]
proj = d/'project.js'
if '--project' in args:
    i = args.index('--project'); proj = pathlib.Path(args[i + 1]); del args[i:i + 2]
model = (d/'model-data.js').read_text(encoding='utf-8') + ('\n' + proj.read_text(encoding='utf-8') if proj.exists() else '') \
    + ''.join('\n' + p.read_text(encoding='utf-8') for p in sorted((d/'private').glob('*.js')))
t = t.replace('/*__MODEL__*/', model)
t = t.replace('/*__VIEWER__*/', viewer)
out = pathlib.Path(args[0]) if args else d/'omad-3d.html'
out.write_text(t, encoding='utf-8'); print(out, len(t))
