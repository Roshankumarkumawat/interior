"use strict";

const projects = [
  {
    title: "Aranya House", city: "Jaipur",
    rooms: [
      {
        name: "Living Room",
        description: "A curve of ivory upholstery follows the sweep of the glass leaves overhead. At dusk, a ribbon of fire picks out the bronze veins in the bookmatched marble.",
        palette: [["Marble", "#d6c1a2"], ["Bronze", "#805337"], ["Ivory bouclé", "#efe4d0"]]
      },
      {
        name: "Dining Room",
        description: "An oval table leaves an easy path to the courtyard. The chairs have woven backs so light can pass through them, just as it does through the carved stone screen.",
        palette: [["Cane", "#b89062"], ["Walnut", "#58331d"], ["Olive wool", "#675e3f"]]
      }
    ]
  },
  {
    title: "Palm Retreat", city: "Goa",
    rooms: [
      {
        name: "Bedroom",
        description: "The bedside tables float above the floor, keeping the view towards the palms open. Two small pendants bring a soft reading light down to pillow height.",
        palette: [["Linen", "#efe4ce"], ["Walnut", "#77452d"], ["Sage cotton", "#86805e"]]
      },
      {
        name: "Garden Bath",
        description: "The stone bath sits at the edge of a private garden. A band of leaves carved into the stone echoes the planting outside the glass.",
        palette: [["Sandstone", "#d5b68e"], ["Bronze", "#a67340"], ["Teak", "#7d4c26"]]
      }
    ]
  },
  {
    title: "Skyline Residence", city: "Mumbai",
    rooms: [
      {
        name: "Kitchen",
        description: "The island curves at the corner where the family walks in. An open shelf puts everyday dishes within reach and keeps the long view across the kitchen clear.",
        palette: [["Marble", "#e8d5c5"], ["Smoked oak", "#3d2b20"], ["Leather", "#a35e2e"]]
      },
      {
        name: "Reading Nook",
        description: "A deep leather chair turns towards the last light of the day. After sunset, a brass lamp lights the page while the shelves give the corner a quieter glow.",
        palette: [["Leather", "#a35e2e"], ["Walnut", "#58331d"], ["Brass", "#bb914d"]]
      }
    ]
  }
];

const header = document.querySelector(".masthead");
const menu = document.querySelector(".menu");
const nav = document.querySelector("nav");
const links = Array.from(nav.querySelectorAll("a"));
const sections = links.map(link => document.querySelector(link.hash));
const compact = matchMedia("(max-width: 900px)");

function setMenu(open) {
  header.classList.toggle("menu-open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  nav.inert = compact.matches && !open;
}

menu.addEventListener("click", event => {
  const opening = !header.classList.contains("menu-open");
  setMenu(opening);
  if (opening && event.detail === 0) links[0].focus();
});
const resetMenu = () => setMenu(false);
if (compact.addEventListener) compact.addEventListener("change", resetMenu);
else compact.addListener(resetMenu);
document.addEventListener("click", event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener("focusin", event => {
  if (!header.contains(event.target)) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && header.classList.contains("menu-open")) {
    setMenu(false);
    menu.focus();
  }
});
setMenu(false);

function syncHeader() {
  header.classList.toggle("scrolled", window.scrollY > 35);
  const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  let active = sections.length - 1;
  const edge = header.offsetHeight + 48;
  while (!atEnd && active > 0 && sections[active].getBoundingClientRect().top > edge) active--;
  links.forEach((link, i) => {
    if (i === active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
window.addEventListener("scroll", syncHeader, { passive: true });
window.addEventListener("resize", syncHeader);
syncHeader();

const hero = document.querySelector(".hero");
const scenes = document.querySelectorAll(".scene");
const cards = document.querySelectorAll(".project");
const featured = document.querySelector("#featured-project");
const thumbnail = document.querySelector("#detail-preview");
const lights = hero.querySelectorAll("[data-light]");
let current = 0;
let daylight = false;

function loadImage(image) {
  if (!image.dataset.src) return;
  const source = image.parentElement.querySelector("source[data-srcset]");
  if (source) {
    source.srcset = source.dataset.srcset;
    source.removeAttribute("data-srcset");
  }
  image.src = image.dataset.src;
  image.removeAttribute("data-src");
}

// Retry the original WebP if a small rendition is unavailable.
function useOriginal(image) {
  if (!image.dataset.full || image.getAttribute("src") === image.dataset.full) return false;
  const source = image.parentElement.querySelector("source");
  if (source) source.removeAttribute("srcset");
  image.src = image.dataset.full;
  return true;
}

const belowFold = document.querySelectorAll("img[loading=lazy][data-src]");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      loadImage(target);
    }
  }, { rootMargin: "140px 0px" });
  belowFold.forEach(image => observer.observe(image));
} else {
  belowFold.forEach(loadImage);
}

function roomImage(index) {
  return scenes[index].querySelectorAll("img")[daylight ? 1 : 0];
}

// Retry once after a temporary connection reset, or when the device comes back online.
const failedPhotos = new Set();
function retryPhoto(image) {
  if (navigator.onLine && failedPhotos.has(image) && image.complete) image.src = image.src;
}
window.addEventListener("online", () => failedPhotos.forEach(retryPhoto));

// Keep the previous photograph on screen until the requested one is ready.
function displayScene() {
  const selected = roomImage(current);
  loadImage(selected);
  if (failedPhotos.has(selected)) {
    retryPhoto(selected);
    hero.removeAttribute("aria-busy");
    return;
  }
  if (!selected.complete || !selected.naturalWidth) {
    hero.setAttribute("aria-busy", "true");
    return;
  }
  hero.removeAttribute("aria-busy");
  scenes.forEach((scene, index) => {
    scene.classList.toggle("active", index === current);
    scene.setAttribute("aria-hidden", String(index !== current));
    scene.querySelectorAll("img").forEach(image => {
      if (index === current) image.classList.toggle("visible", image === selected);
      image.setAttribute("aria-hidden", String(image !== selected));
    });
  });
}

hero.querySelectorAll(".scene img").forEach(image => {
  image.addEventListener("load", () => {
    if (image === roomImage(current)) displayScene();
  });
});
document.addEventListener("error", event => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || !image.dataset.full || useOriginal(image)) return;
  if (image === roomImage(current)) hero.removeAttribute("aria-busy");
  if (failedPhotos.has(image)) return;
  failedPhotos.add(image);
  image.classList.add("unavailable");
  image.addEventListener("load", () => {
    failedPhotos.delete(image);
    image.classList.remove("unavailable");
  }, {capture: true, once: true});
  setTimeout(() => retryPhoto(image), 2500);
}, true);
const first = roomImage(0);
if (first.complete && !first.naturalWidth) useOriginal(first);

lights.forEach(button => button.addEventListener("click", () => {
  daylight = button.dataset.light === "day";
  lights.forEach(option => option.setAttribute("aria-pressed", String(option === button)));
  displayScene();
}));

function updateThumbnail() {
  if (compact.matches) return;
  const card = cards[current].querySelector("img");
  thumbnail.dataset.full = card.dataset.full || "";
  thumbnail.src = card.dataset.thumb || card.dataset.src || card.src;
}
if (compact.addEventListener) compact.addEventListener("change", updateThumbnail);
else compact.addListener(updateThumbnail);

function changeSlide(step) {
  current = (current + step + projects.length) % projects.length;
  const project = projects[current];
  displayScene();
  document.querySelector("#index").textContent = String(current + 1).padStart(2, "0");
  document.querySelector(".track").style.setProperty("--offset", (current * 100) + "%");
  featured.dataset.project = current;
  updateThumbnail();
  featured.querySelector(".project-name").textContent = project.title;
  featured.querySelector(".location").textContent = project.city + " · " + project.rooms[0].name;
}

changeSlide(0);
hero.querySelectorAll("[data-slide]").forEach(button => {
  button.addEventListener("click", () => changeSlide(Number(button.dataset.slide)));
});

function listenForSwipe(area, change) {
  let start;
  area.addEventListener("touchstart", event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  area.addEventListener("touchend", event => {
    if (!start) return;
    const x = start.clientX - event.changedTouches[0].clientX;
    const y = start.clientY - event.changedTouches[0].clientY;
    if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y) * 1.5) change(Math.sign(x));
    start = null;
  }, { passive: true });
}
listenForSwipe(hero, changeSlide);

const gallery = document.querySelector("#gallery");
const roomPhoto = document.querySelector("#room-photo");
const photo = document.querySelector("#photo");
const fullPhoto = photo.querySelector("img");
gallery.querySelector(".enlarge").addEventListener("click", () => {
  fullPhoto.dataset.full = roomPhoto.dataset.full || "";
  fullPhoto.src = roomPhoto.src;
  fullPhoto.alt = roomPhoto.alt;
  photo.showModal();
  if (roomPhoto.dataset.full) {
    const original = new Image();
    const preview = roomPhoto.src;
    original.onload = () => {
      if (photo.open && fullPhoto.src === preview) fullPhoto.src = original.src;
    };
    original.src = roomPhoto.dataset.full;
  }
});
fullPhoto.addEventListener("click", () => photo.close());
const roomButtons = gallery.querySelectorAll("[data-view]");
let projectIndex = 0;
let roomIndex = 0;

function showRoom(index) {
  roomIndex = index;
  const project = projects[projectIndex];
  const room = project.rooms[index];
  roomButtons.forEach((button, i) => {
    button.textContent = project.rooms[i].name;
    button.setAttribute("aria-pressed", String(i === index));
  });
  gallery.classList.toggle("portrait", index === 1);
  const image = index === 0 ? roomImage(projectIndex) : cards[projectIndex].querySelector("img");
  roomPhoto.dataset.full = image.dataset.full || "";
  roomPhoto.src = image.dataset.src || image.src;
  roomPhoto.alt = image.alt;
  document.querySelector("#room-description").textContent = room.description;
  const materials = room.palette.map(([name, color]) => {
    const item = document.createElement("li");
    item.style.setProperty("--sample", color);
    item.textContent = name;
    return item;
  });
  document.querySelector("#materials").replaceChildren(...materials);
}

function showProject(index, room = 0) {
  projectIndex = index;
  const project = projects[index];
  document.querySelector("#gallery-city").textContent = project.city + " · Concept";
  document.querySelector("#gallery-title").textContent = project.title;
  showRoom(room);
  if (!gallery.open) gallery.showModal();
  gallery.scrollTop = 0;
}
document.querySelectorAll("[data-project]").forEach(button => {
  button.addEventListener("click", () => showProject(Number(button.dataset.project), Number(button.dataset.room || 0)));
});
roomButtons.forEach(button => button.addEventListener("click", () => showRoom(Number(button.dataset.view))));
document.querySelector("#next-project").addEventListener("click", () => showProject((projectIndex + 1) % projects.length));
listenForSwipe(roomPhoto, () => showRoom(1 - roomIndex));

document.addEventListener("keydown", event => {
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!step) return;
  if (photo.open) return;
  if (gallery.open) showRoom(1 - roomIndex);
  else if (!document.querySelector("dialog[open]") && hero.getBoundingClientRect().bottom > innerHeight / 2) changeSlide(step);
});

document.querySelectorAll("dialog").forEach(dialog => {
  dialog.querySelector(".close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
});

// Use the same local photos in both the site and the single-file preview.
const servicePhoto = document.querySelector(".service-photo img");
const services = document.querySelectorAll(".services details");
const serviceImages = [servicePhoto, scenes[2].querySelector("img"), cards[2].querySelector("img"), document.querySelector("#studio img")];
const serviceSources = serviceImages.map(image => ({ src: image.dataset.src || image.src, full: image.dataset.full || "" }));
services.forEach((item, index) => {
  item.addEventListener("toggle", () => {
    if (!item.open || index === Number(servicePhoto.dataset.service || 0)) return;
    servicePhoto.removeAttribute("data-src");
    servicePhoto.dataset.full = serviceSources[index].full;
    servicePhoto.src = serviceSources[index].src;
    servicePhoto.dataset.service = index;
  });
});

const startDialog = document.querySelector("#start");
const planner = document.querySelector("#planner");
const result = document.querySelector("#brief-result");
const summary = document.querySelector("#summary");
const statusLine = document.querySelector("#copy-status");
const save = document.querySelector("#save");

document.querySelectorAll("[data-start]").forEach(button => {
  button.addEventListener("click", () => {
    statusLine.textContent = "";
    startDialog.showModal();
  });
});

planner.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(planner);
  const brief = [
    "R3 Interior | Home design brief",
    "",
    data.get("home") + " in " + data.get("city").trim(),
    data.get("service"),
    "",
    data.get("notes").trim()
  ].join("\n").trim();
  summary.textContent = brief;
  if (save.href) URL.revokeObjectURL(save.href);
  save.href = URL.createObjectURL(new Blob([brief], { type: "text/plain;charset=utf-8" }));
  planner.hidden = true;
  result.hidden = false;
  summary.focus();
  startDialog.scrollTop = 0;
});

document.querySelector("#edit").addEventListener("click", () => {
  result.hidden = true;
  planner.hidden = false;
  statusLine.textContent = "";
  planner.elements.city.focus();
});

document.querySelector("#copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(summary.textContent);
    statusLine.textContent = "Brief copied.";
  } catch {
    const range = new Range();
    range.selectNodeContents(summary);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    statusLine.textContent = "Your brief is selected. Use your device’s Copy command.";
  }
});
