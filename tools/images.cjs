const sharp = require("sharp");
const { mkdirSync, readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const root = join(__dirname, "..", "assets", "images");
const rooms = { salon: .73, bedroom: .61, kitchen: .64 };

async function build() {
  for (const folder of ["screen", "phone", "thumb"]) {
    mkdirSync(join(root, folder), { recursive: true });
  }
  const scenes = ["salon", "salon-day", "bedroom", "bedroom-dusk", "kitchen", "kitchen-dusk"];
  for (const name of [...scenes, "living", "dining", "study", "bath", "studio"]) {
    const file = name + ".webp";
    const source = sharp(join(root, file));
    const {width, height} = await source.metadata();
    if (name === "salon") {
      // Keep a small first frame in the page even if the network drops during image loading.
      const preview = await source.clone().resize(400).webp({ quality: 42, effort: 6 }).toBuffer();
      const index = join(root, "..", "..", "index.html");
      const page = readFileSync(index, "utf8");
      const scene = /<div class="scene active"(?: style="background-image: url\(data:image\/webp;base64,[^"]+\)")?>/;
      if (!scene.test(page)) throw Error("Cannot find the initial scene");
      writeFileSync(index, page.replace(scene, '<div class="scene active" style="background-image: url(data:image/webp;base64,' + preview.toString("base64") + ')">'));
    }
    const view = await source.clone().resize({ width: width > height ? 1600 : 800, withoutEnlargement: true })
      .webp({ quality: 80, effort: 5 }).toFile(join(root, "screen", file));
    console.log(name, view.size);
    if (scenes.includes(name)) {
      // Match the CSS focal point, keeping the full height for portrait phones.
      const focus = rooms[name.split("-")[0]];
      const crop = Math.ceil(height * .96);
      await source.clone().extract({ left: Math.round((width - crop) * focus), top: 0, width: crop, height })
        .webp({ quality: 77, effort: 5 }).toFile(join(root, "phone", file));
    }
    if (["dining", "bath", "study"].includes(name)) {
      await source.clone().resize(172, 116).webp({ quality: 73 }).toFile(join(root, "thumb", file));
    }
  }
}
build().catch(error => { console.error(error); process.exitCode = 1; });
