#!/usr/bin/env python3
"""Собирает одностраничный просмотрщик src/omad-3d.html из частей.

python3 build.py [выход.html] [--project другой-проект.js или папка]

Что и в каком порядке склеивается:
  page/template.html       — страница: панели, кнопки, подписи
  page/style-*.css         — стили, по порядку имён
  data/*.js                — размеры здания и участка (OMAD_MODEL), по порядку имён
  project/*.js             — проект: каждое изменение в своём файле (OMAD_PROJECT), по порядку имён
  private/*.js             — закрытая часть (в репозиторий не входит), если есть
  viewer/*/*.js            — построение и просмотрщик, по порядку папок и имён
Части viewer/ — это куски ОДНОЙ функции-обёртки: переменные из ранних частей видны в поздних,
поэтому порядок папок и номеров в именах важен. Правила размера файлов — tools/check-size.js."""
import sys, pathlib

d = pathlib.Path(__file__).parent


def files(folder, pattern):
    """Файлы папки (и её подпапок) по порядку пути: 1-base/01-… раньше 2-building/05-…"""
    root = d / folder
    if root.is_file():
        return [root]
    return sorted(root.rglob(pattern), key=lambda p: p.relative_to(root).as_posix())


def join(paths):
    return ''.join(p.read_text(encoding='utf-8') for p in paths)


args = sys.argv[1:]
proj = d / 'project'
if '--project' in args:
    i = args.index('--project')
    proj = pathlib.Path(args[i + 1]).resolve()
    del args[i:i + 2]

style = join(files('page', 'style-*.css'))
model = '\n'.join(p.read_text(encoding='utf-8') for p in files('data', '*.js'))
if proj.exists():
    model += '\n' + '\n'.join(p.read_text(encoding='utf-8') for p in files(proj, '*.js'))
if (d / 'private').exists():
    model += ''.join('\n' + p.read_text(encoding='utf-8') for p in files('private', '*.js'))
viewer = join(files('viewer', '*.js'))

t = (d / 'page' / 'template.html').read_text(encoding='utf-8')
t = t.replace('/*__STYLE__*/', style)
t = t.replace('/*__MODEL__*/', model)
t = t.replace('/*__VIEWER__*/', viewer)
out = pathlib.Path(args[0]) if args else d / 'omad-3d.html'
out.write_text(t, encoding='utf-8')
print(out, len(t))
