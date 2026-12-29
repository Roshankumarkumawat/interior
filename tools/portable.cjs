const { readFileSync, writeFileSync } = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = file => readFileSync(path.join(root, file), "utf8");
const types = { svg: "image/svg+xml", webp: "image/webp", woff2: "font/woff2" };

function inline(source) {
  return source.replace(/assets\/[\w/-]+\.(webp|woff2|svg)/g, (file, type) => {
    const data = readFileSync(path.join(root, file)).toString("base64");
    return "data:" + types[type] + ";base64," + data;
  });
}

const page = read("index.html")
  .replace(/^\s*<source [^>]+>/gm, "")
  .replace(/(data-src|src)="assets\/images\/screen\/[^"]+" data-full="([^"]+)"/g, '$1="$2"')
  .replace(/ data-thumb="[^"]+"/g, "")
  .replace('  <script defer src="site.js"></script>', "")
  .replace('<link rel="stylesheet" href="style.css">', () => "<style>\n" + read("style.css") + "\n</style>");
const notices = ["cormorant-garamond", "dm-sans"].map(font => read("assets/fonts/" + font + "-LICENSE.txt")).join("\n");
const html = inline(page).replace("</body>", () =>
  "<!--\n" + notices + "\n-->\n<script>\n" + read("site.js") + "\n</script>\n</body>");
writeFileSync(path.join(root, "R3-Interior.html"), html);
