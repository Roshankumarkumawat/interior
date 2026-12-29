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
compact.addEventListener("change", () => setMenu(false));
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
  const active = atEnd ? sections.length - 1 :
    sections.findLastIndex(section => section.getBoundingClientRect().top <= header.offsetHeight + 48);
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

function roomImage(index) {
  return scenes[index].children[daylight ? 1 : 0];
}

lights.forEach(button => button.addEventListener("click", () => {
  daylight = button.dataset.light === "day";
  hero.classList.toggle("day", daylight);
  lights.forEach(option => option.setAttribute("aria-pressed", String(option === button)));
  scenes.forEach(scene => {
    scene.children[0].setAttribute("aria-hidden", String(daylight));
    scene.children[1].setAttribute("aria-hidden", String(!daylight));
  });
}));

function changeSlide(step) {
  current = (current + step + projects.length) % projects.length;
  const project = projects[current];
  scenes.forEach((scene, index) => {
    scene.classList.toggle("active", index === current);
    scene.setAttribute("aria-hidden", String(index !== current));
  });
  document.querySelector("#index").textContent = String(current + 1).padStart(2, "0");
  document.querySelector(".track").style.setProperty("--offset", (current * 100) + "%");
  featured.dataset.project = current;
  thumbnail.src = cards[current].querySelector("img").currentSrc || cards[current].querySelector("img").src;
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
  fullPhoto.src = roomPhoto.src;
  fullPhoto.alt = roomPhoto.alt;
  photo.showModal();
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
  roomPhoto.src = image.src;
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
const serviceImages = [servicePhoto, scenes[2].firstElementChild, cards[2].querySelector("img"), document.querySelector("#studio img")];
const serviceSources = serviceImages.map(image => image.src);
services.forEach((item, index) => {
  item.addEventListener("toggle", () => {
    if (!item.open) return;
    servicePhoto.src = serviceSources[index];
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
