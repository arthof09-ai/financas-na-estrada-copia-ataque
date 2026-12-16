// Compilação determinística. A demonstração não recebe identificadores oficiais.
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { transformSync } from "esbuild";
const demo = process.argv[2] === "--demo";
const destino = demo ? process.argv[3] : ".";
if (!destino || (demo && resolve(destino) === process.cwd()))
  throw Error("Defina uma pasta separada para a demonstração");
const ler = (p) => readFileSync(p, "utf8");
const salvar = (p, conteudo) => writeFileSync(join(destino, p), conteudo);
const min = (src, loader) =>
  transformSync(src, {
    loader,
    minify: true,
    charset: "utf8",
    target: "es2021",
    legalComments: "none",
  }).code;
if (demo) {
  mkdirSync(join(destino, "assets"), { recursive: true });
  for (const arq of [
    "index.html",
    "versao-app.json",
    "manifest.webmanifest",
    "badge-96.png",
    ...[
      "dm.woff2",
      "estrada.svg",
      "icons.svg",
      "LICENSE-dm-sans",
      "LICENSE-lucide-static",
      "LICENSE-supabase-js",
    ].map((p) => "assets/" + p),
  ])
    copyFileSync(arq, join(destino, arq));
}
const desenho = ler("assets/marca.svg");
for (const [arquivo, lado] of [
  ["icon-192.png", 192],
  ["icon-512.png", 512],
  ["apple-touch-icon.png", 180],
  ["maskable-512.png", 512],
]) {
  const svg = arquivo.startsWith("maskable")
    ? desenho
    : desenho.replace(
        '<g id="estrada">',
        '<g id="estrada" transform="translate(-51.2 -51.2) scale(1.2)">',
      );
  salvar(
    arquivo,
    new Resvg(svg, { fitTo: { mode: "width", value: lado } }).render().asPng(),
  );
}
let app = ["app", "sync", "painel", "demo", "inicio"]
  .map((f) => ler(f + ".js"))
  .join("\n;\n");
if (demo) {
  app = app
    .replace(
      /const (SUPABASE_URL|SUPABASE_ANON_KEY|VAPID_PUBLIC_KEY|DONO_EMAIL) =\s*"[^"]*";/g,
      'const $1 = "demo@example.org";',
    )
    .replace(/const DEMO =[^;]*;/, "const DEMO = true;");
  if (/supabase\.co\b|@gmail\.com|eyJhb|github\.io/.test(app))
    throw Error("Configuração oficial encontrada");
}
salvar("app.min.css", min(ler("app.css"), "css"));
salvar("app.min.js", min(app, "js"));
if (!demo)
  salvar("assets/supabase.min.js", min(ler("assets/supabase.js"), "js"));
const worker = ler("worker.js");
salvar(
  "sw.js",
  min(demo ? worker.replace(/^ +".*supabase.*",$/gm, "") : worker, "js"),
);
