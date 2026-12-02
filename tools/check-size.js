// Правило порядка в файлах: в файле не больше 500 строк, в строке не больше 120 знаков.
// Когда файл подходит к 500 строкам, его делят на два по смыслу (в src/viewer/ — по порядку номеров,
// например 14a-…, 14b-…), а не дописывают дальше. Строку с длинной веб-ссылкой можно оставить длинной.
// node tools/check-size.js — печатает нарушения, код выхода 1, если они есть. Запускается первым в npm test.
const fs = require("fs"),
  path = require("path");
const ROOT = path.join(__dirname, "..");
const MAX_LINES = 500,
  MAX_WIDTH = 120;

function walk(dir, out) {
  if (!fs.existsSync(dir)) return out;
  for (const n of fs.readdirSync(dir)) {
    const p = path.join(dir, n);
    if (fs.statSync(p).isDirectory()) walk(p, out);
    else if (/\.(js|css|html|py)$/.test(n) && n !== "omad-3d.html") out.push(p);
  }
  return out;
}

const files = walk(path.join(ROOT, "src"), []).concat(walk(path.join(ROOT, "tools"), []));
const bad = [];
let longest = { n: 0, f: "" };
for (const f of files) {
  const rel = path.relative(ROOT, f).split(path.sep).join("/");
  const lines = fs.readFileSync(f, "utf8").replace(/\n$/, "").split("\n");
  if (lines.length > longest.n) longest = { n: lines.length, f: rel };
  if (lines.length > MAX_LINES)
    bad.push(rel + ": " + lines.length + " строк (можно " + MAX_LINES + ") — разделите файл");
  lines.forEach((l, i) => {
    if (l.length <= MAX_WIDTH || /https?:\/\/\S{40,}/.test(l)) return;
    bad.push(rel + ":" + (i + 1) + ": строка " + l.length + " знаков (можно " + MAX_WIDTH + ")");
  });
}
if (bad.length) {
  console.log("Порядок в файлах — нарушения:\n  " + bad.slice(0, 60).join("\n  "));
  if (bad.length > 60) console.log("  … и ещё " + (bad.length - 60));
  process.exit(1);
}
console.log(
  "Порядок в файлах: " + files.length + " файлов в норме, самый длинный — " + longest.f + " (" + longest.n + " строк)"
);
