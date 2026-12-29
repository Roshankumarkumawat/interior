const sharp = require("sharp");
const { mkdirSync } = require("node:fs");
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
