const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { readFile } = require("node:fs/promises");
const path = require("node:path");
const root = path.resolve(__dirname, "..");

async function checkMobileImages(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
  page.setDefaultTimeout(5000);
  const photos = [];
  page.on("request", req => {
    if (req.url().endsWith(".webp")) photos.push(new URL(req.url()).pathname.split("/images/").pop());
  });
  await page.goto(pathToFileURL(path.join(root, "index.html")).href);
  const currentPhoto = ".hero:not([aria-busy]) .scene.active img.visible";
  await page.locator(currentPhoto).evaluate(img => img.decode());
  assert.deepEqual(photos, ["phone/salon.webp"], "Only the first room should download on mobile launch");
  await page.evaluate(() => {
    document.querySelector('[data-slide="1"]').click();
    document.querySelector('[data-light="day"]').click();
    document.querySelector('[data-slide="1"]').click();
  });
  await page.locator(currentPhoto).evaluate(img => img.decode());
  assert.match(await page.locator(currentPhoto).evaluate(img => img.currentSrc), /\/phone\/kitchen\.webp$/);
  await page.close();
  console.log("Mobile image selection, initial downloads and rapid room changes passed");
}

async function check(browser, file) {
  const errors = [];
  const page = await browser.newPage({ reducedMotion: "reduce", hasTouch: true });
  page.setDefaultTimeout(5000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
  page.on("requestfailed", req => errors.push(req.url().slice(0, 120)));
  page.on("request", req => { if (/^https?:/.test(req.url())) errors.push("Unexpected remote request"); });
  await page.goto(pathToFileURL(path.join(root, file)).href);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(Array.from(document.images).filter(img => img.src).map(img => {
      img.loading = "eager";
      return img.decode();
    }));
  });
  for (const [width, height] of [[320,568], [360,800], [390,844], [768,1024], [844,390], [905,680], [1024,768], [1366,768], [1920,1080]]) {
    await page.setViewportSize({ width, height });
    const bounds = await page.evaluate(() => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth > innerWidth,
        headerOverlap: rect(".brand").right > rect(".outline").left,
        titleOverflow: rect("h1").right > innerWidth,
        captionOverlap: rect(".controls").right > rect(".featured").left
      };
    });
    assert(!Object.values(bounds).some(Boolean), width + " " + JSON.stringify(bounds));
  }
  console.log(file, "All images, fonts and nine screen sizes checked");
  await page.setViewportSize({width: 1366, height: 768});
  for (const lighting of ["day", "dusk"]) {
    await page.click('[data-light="' + lighting + '"]');
    assert.equal(await page.getAttribute('[data-light="' + lighting + '"]', "aria-pressed"), "true");
    for (let i = 0; i < 3; i++) {
      await page.waitForSelector(".hero:not([aria-busy]) .scene.active img.visible");
      await page.click("#featured-project");
      const matches = await page.evaluate(() => {
        const room = document.querySelector(".scene.active img:not([aria-hidden=true])");
        return room.src === document.querySelector("#room-photo").src;
      });
      assert(matches, "The project should open in the selected light");
      await page.click(".enlarge");
      await page.locator("#photo img").evaluate(img => img.decode());
      await page.keyboard.press("Escape");
      assert(await page.isVisible("#gallery"));
      await page.keyboard.press("Escape");
      await page.click('[data-slide="1"]');
    }
  }
  console.log(file, "Day and dusk in all three rooms and full-size viewer passed");
  await page.click('[data-slide="-1"]');
  assert.equal(await page.textContent(".project-name"), "Skyline Residence");
  await page.keyboard.press("ArrowRight");
  await page.click('[data-slide="1"]');
  assert.equal(await page.textContent(".project-name"), "Palm Retreat");
  await page.click("#featured-project");
  assert.equal(await page.textContent("#gallery-title"), "Palm Retreat");
  await page.keyboard.press("Escape");
  await page.click(".solid");
  for (const card of await page.locator(".project").all()) {
    await card.click();
    for (const room of [1, 0]) {
      await page.click('[data-view="' + room + '"]');
      await page.locator("#room-photo").evaluate(img => img.decode());
      assert.equal(await page.locator("#materials li").count(), 3);
      assert.equal(await page.getAttribute('[data-view="' + room + '"]', "aria-pressed"), "true");
    }
    const title = await page.textContent("#gallery-title");
    await page.click("#next-project");
    assert.notEqual(await page.textContent("#gallery-title"), title);
    await page.click("#gallery .close");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click(".menu");
  await page.click('nav [href="#services"]');
  assert(page.url().endsWith("#services"));
  assert.equal(await page.isVisible("nav"), false);
  await page.locator("summary").nth(1).click();
  assert.equal(await page.locator("details[open]").count(), 1);
  await page.locator('.service-photo img[data-service="1"]').evaluate(img => img.decode());
  await page.click(".foot a:last-child");
  await page.evaluate(() => {
    const hero = document.querySelector(".hero");
    const touch = x => new Touch({ identifier: 1, target: hero, clientX: x, clientY: 400 });
    hero.dispatchEvent(new TouchEvent("touchstart", {touches: [touch(300)]}));
    hero.dispatchEvent(new TouchEvent("touchend", {changedTouches: [touch(70)]}));
  });
  assert.equal(await page.textContent(".project-name"), "Skyline Residence");
  await page.click(".outline");
  await page.click("#planner button");
  assert(await page.isVisible("#planner"));
  await page.fill('[name="city"]', "जयपुर");
  await page.selectOption('[name="home"]', "Villa");
  await page.fill("textarea", "Study with a window seat");
  await page.click("#planner button");
  const [download] = await Promise.all([page.waitForEvent("download"), page.click("#save")]);
  const saved = await readFile(await download.path(), "utf8");
  assert(saved.includes("Villa in जयपुर") && saved.includes("window seat"));
  await page.click("#edit");
  assert.equal(await page.inputValue("textarea"), "Study with a window seat");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("dialog[open]").count(), 0);
  assert.deepEqual(errors, []);
  console.log(file, "Gallery, navigation, swipe, validation, download and edit passed without browser errors");
  await page.close();
}

(async () => {
  const browser = await chromium.launch({channel: "chrome", headless: true});
  try {
    await checkMobileImages(browser);
    for (const file of ["index.html", "R3-Interior.html"]) await check(browser, file);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
