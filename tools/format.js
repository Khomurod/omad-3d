// Приводит код к одному виду (Prettier): строки до 120 знаков, отступ 2 пробела, точки с запятой.
// node tools/format.js          — переписать файлы
// node tools/format.js --check  — только показать, какие файлы не в порядке (код выхода 1)
// Части src/viewer/ — куски одной функции, поодиночке их не разобрать. Поэтому они склеиваются
// с метками между файлами, форматируются вместе и снова раскладываются по своим файлам.
// Длинные комментарии и строки Prettier не переносит: их переносят руками (см. tools/check-size.js).
const fs = require("fs"),
  path = require("path");
const prettier = require("prettier");
const ROOT = path.join(__dirname, "..");
const OPT = { printWidth: 120, quoteProps: "preserve", trailingComma: "none" };
const CHECK = process.argv.includes("--check");

function list(dir, re) {
  // файлы папки и подпапок по порядку пути (как в src/build.py)
  if (!fs.existsSync(dir)) return [];
  const out = [];
  (function walk(d) {
    for (const n of fs.readdirSync(d)) {
      const p = path.join(d, n);
      if (fs.statSync(p).isDirectory()) walk(p);
      else if (re.test(n)) out.push(p);
    }
  })(dir);
  return out.sort((a, b) =>
    path.relative(dir, a).split(path.sep).join("/") < path.relative(dir, b).split(path.sep).join("/") ? -1 : 1
  );
}

const changed = [];
function put(file, text) {
  if (fs.readFileSync(file, "utf8") === text) return;
  changed.push(path.relative(ROOT, file));
  if (!CHECK) fs.writeFileSync(file, text);
}

(async () => {
  // 1. части viewer/ — вместе
  const V = list(path.join(ROOT, "src", "viewer"), /\.js$/);
  const MARK = (f) => "/*@@FILE " + path.relative(ROOT, f).split(path.sep).join("/") + "@@*/";
  const all = V.map((f) => MARK(f) + "\n" + fs.readFileSync(f, "utf8")).join("\n");
  const done = await prettier.format(all, Object.assign({ parser: "babel" }, OPT));
  const pieces = done.split(/^[ \t]*\/\*@@FILE (.+?)@@\*\/[ \t]*\n/m);
  for (let i = 1; i < pieces.length; i += 2) put(path.join(ROOT, pieces[i]), pieces[i + 1].replace(/\n+$/, "") + "\n");

  // 2. остальные файлы JS и CSS — по одному
  const one = list(path.join(ROOT, "src", "data"), /\.js$/)
    .concat(list(path.join(ROOT, "src", "project"), /\.js$/))
    .concat(list(path.join(ROOT, "src", "private"), /\.js$/))
    .concat(list(path.join(ROOT, "tools"), /\.js$/));
  for (const f of one)
    put(f, await prettier.format(fs.readFileSync(f, "utf8"), Object.assign({ parser: "babel" }, OPT)));
  for (const f of list(path.join(ROOT, "src", "page"), /\.css$/))
    put(f, await prettier.format(fs.readFileSync(f, "utf8"), Object.assign({ parser: "css" }, OPT)));

  if (!changed.length) console.log("Вид кода: всё в порядке");
  else console.log((CHECK ? "Не в общем виде: " : "Переписаны: ") + changed.join(", "));
  process.exit(CHECK && changed.length ? 1 : 0);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
