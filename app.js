import * as THREE from "three";

const mount = document.querySelector("#scene");
const intro = document.querySelector("#intro");
const startButton = document.querySelector("#start-button");
const toast = document.querySelector("#toast");
const countNode = document.querySelector("#book-count strong");
const help = document.querySelector("#help");

const menuToggle = document.querySelector("#menu-toggle");
const settingsMenu = document.querySelector("#settings-menu");
const themeToggle = document.querySelector("#theme-toggle");

menuToggle.addEventListener("click", () => {
  const isOpening = settingsMenu.hidden;
  settingsMenu.hidden = !isOpening;
  menuToggle.setAttribute("aria-expanded", String(isOpening));
});

themeToggle.addEventListener("change", () => {
  document.body.classList.toggle("light-theme", themeToggle.checked);
});


const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x080b14, 0.012);
const camera = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.1, 180);
camera.position.set(0, 0, 0);
camera.lookAt(0, 0, -1);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
mount.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xffffff, 1.8));

const world = new THREE.Group();
scene.add(world);

const starGeometry = new THREE.BufferGeometry();
const starPositions = [];
for (let i = 0; i < 900; i++) {
  const v = new THREE.Vector3(
    (Math.random() - 0.5) * 110,
    (Math.random() - 0.5) * 85,
    (Math.random() - 0.5) * 110
  );
  if (v.length() < 23) v.setLength(23 + Math.random() * 35);
  starPositions.push(v.x, v.y, v.z);
}
starGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({
  color: 0x9eacc8, size: 0.075, transparent: true, opacity: 0.62, sizeAttenuation: true
}));
scene.add(stars);

const rings = [];
const clickable = [];
function createRoundedCardGeometry(width = 1.05, height = 1.48, radius = 0.085) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.absarc(x + width - radius, y + radius, radius, -Math.PI / 2, 0, false);
  shape.lineTo(x + width, y + height - radius);
  shape.absarc(x + width - radius, y + height - radius, radius, 0, Math.PI / 2, false);
  shape.lineTo(x + radius, y + height);
  shape.absarc(x + radius, y + height - radius, radius, Math.PI / 2, Math.PI, false);
  shape.lineTo(x, y + radius);
  shape.absarc(x + radius, y + radius, radius, Math.PI, Math.PI * 1.5, false);

  const geometry = new THREE.ShapeGeometry(shape, 8);
  const positions = geometry.attributes.position;
  const uvs = new Float32Array(positions.count * 2);
  for (let i = 0; i < positions.count; i++) {
    uvs[i * 2] = (positions.getX(i) + width / 2) / width;
    uvs[i * 2 + 1] = (positions.getY(i) + height / 2) / height;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  return geometry;
}
const sharedBookGeometry = createRoundedCardGeometry();
const sharedBookMaterials = Array.from({ length: 6 }, (_, i) => new THREE.MeshStandardMaterial({
  map: makeCoverTexture(i), roughness: 0.78, metalness: 0.025, transparent: true, alphaTest: 0.12
}));
const viewedIds = new Set();
let replacementSerial = 1;
const MIN_WORK_ID = 1;
const MAX_WORK_ID = 1000000;
const AUTHOR_API_PROXY = "https://booksphere-api.booksphere-vitya.workers.dev";
let yaw = 0;
let pitch = 0;
let dragging = false;
let lastX = 0;
let lastY = 0;
let downX = 0;
let downY = 0;
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2600);
}

function makeCoverTexture(index) {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 450;
  const ctx = canvas.getContext("2d");
  const palettes = [
    ["#142d62", "#315fa5", "#a9c8ff"],
    ["#482044", "#8c3f78", "#f0b6d9"],
    ["#124b42", "#23856c", "#a9e6c7"],
    ["#71372c", "#bd6547", "#ffd0a5"],
    ["#12465e", "#16839a", "#a4e8e8"],
    ["#38265f", "#7650a5", "#d4baff"]
  ];
  const [deep, bright, accent] = palettes[index % palettes.length];
  const gradient = ctx.createLinearGradient(0, 0, 320, 450);
  gradient.addColorStop(0, deep);
  gradient.addColorStop(1, bright);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 320, 450);

  // Symmetrical ornamental filigree: crisp linework, no glow, lens flare or floating sparkles.
  function drawFiligree(mirrorX, mirrorY) {
    ctx.save();
    ctx.translate(160, 225);
    ctx.scale(mirrorX, mirrorY);
    ctx.strokeStyle = "rgba(255,245,232,.62)";
    ctx.lineWidth = 2.1;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Mirrored corner tendrils with restrained leaf-shaped curls.
    ctx.beginPath();
    ctx.moveTo(-126, -174);
    ctx.bezierCurveTo(-96, -174, -91, -150, -110, -137);
    ctx.bezierCurveTo(-127, -126, -145, -143, -132, -155);
    ctx.bezierCurveTo(-123, -163, -112, -151, -121, -145);
    ctx.moveTo(-126, -174);
    ctx.bezierCurveTo(-126, -143, -105, -120, -82, -112);
    ctx.bezierCurveTo(-62, -105, -58, -88, -73, -79);
    ctx.bezierCurveTo(-89, -70, -102, -87, -90, -97);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-126, 174);
    ctx.bezierCurveTo(-96, 174, -91, 150, -110, 137);
    ctx.bezierCurveTo(-127, 126, -145, 143, -132, 155);
    ctx.bezierCurveTo(-123, 163, -112, 151, -121, 145);
    ctx.moveTo(-126, 174);
    ctx.bezierCurveTo(-126, 143, -105, 120, -82, 112);
    ctx.bezierCurveTo(-62, 105, -58, 88, -73, 79);
    ctx.bezierCurveTo(-89, 70, -102, 87, -90, 97);
    ctx.stroke();
    ctx.restore();
  }
  drawFiligree(1, 1);
  drawFiligree(-1, 1);
  drawFiligree(1, -1);
  drawFiligree(-1, -1);

  // Fine, balanced ornamental arcs frame the central question mark.
  ctx.strokeStyle = "rgba(255,245,232,.34)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(160, 72);
  ctx.bezierCurveTo(133, 93, 132, 116, 160, 128);
  ctx.bezierCurveTo(188, 116, 187, 93, 160, 72);
  ctx.moveTo(160, 378);
  ctx.bezierCurveTo(133, 357, 132, 334, 160, 322);
  ctx.bezierCurveTo(188, 334, 187, 357, 160, 378);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.shadowBlur = 0;
  ctx.font = "italic 88px Georgia";
  ctx.fillText("?", 160, 207);
  ctx.shadowBlur = 0;

  const edge = ctx.createLinearGradient(0, 0, 320, 450);
  edge.addColorStop(0, "rgba(255,255,255,.62)");
  edge.addColorStop(.5, "rgba(255,255,255,.08)");
  edge.addColorStop(1, "rgba(255,255,255,.36)");
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(4, 4, 312, 442, 23);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const mistColors = [0x477bd0, 0xb45a9a, 0x35a889, 0xd17b52, 0x27a6b8, 0x8d68c7];

function createBook(id, ringIndex, angle, slotIndex) {
  const materialIndex = Math.floor(Math.random() * sharedBookMaterials.length);
  const mesh = new THREE.Mesh(sharedBookGeometry, sharedBookMaterials[materialIndex]);
  mesh.userData = { bookId: id, ringIndex, angle, slotIndex, mistColor: mistColors[materialIndex] };
  mesh.position.set(
    Math.cos(angle) * rings[ringIndex].radius,
    rings[ringIndex].height,
    Math.sin(angle) * rings[ringIndex].radius
  );
  mesh.lookAt(0, 0, 0);
  rings[ringIndex].group.add(mesh);
  clickable.push(mesh);
  rings[ringIndex].books.push(mesh);
}

function createRing({ sphere, sphereRadius, latitude, count, speed, phase }) {
  const height = Math.sin(latitude) * sphereRadius;
  const radius = Math.cos(latitude) * sphereRadius;
  const ringGroup = new THREE.Group();
  sphere.group.add(ringGroup);
  const curve = new THREE.EllipseCurve(0, 0, radius, radius, 0, Math.PI * 2, false, 0);
  const points = curve.getPoints(160).map(p => new THREE.Vector3(p.x, height, p.y));
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const line = new THREE.LineLoop(geometry, new THREE.LineBasicMaterial({
    color: 0x9eacc8, transparent: true, opacity: 0.13
  }));
  ringGroup.add(line);
  rings.push({ radius, height, speed, phase, books: [], group: ringGroup, sphereGroup: sphere.group });
  const index = rings.length - 1;
  for (let i = 0; i < count; i++) {
    createBook(`orbit-slot-${index}-${i}`, index, phase + i * Math.PI * 2 / count, i);
  }
}

const sphereConfigs = [
  { radius: 8.5, axis: new THREE.Vector3(0.12, 1, 0.18).normalize(), speed: 0.010, phase: 0.0 },
  { radius: 12.5, axis: new THREE.Vector3(0.82, 0.48, -0.31).normalize(), speed: -0.008, phase: 0.7 },
  { radius: 16.5, axis: new THREE.Vector3(-0.38, 0.62, 0.69).normalize(), speed: 0.006, phase: 1.4 },
  { radius: 20.5, axis: new THREE.Vector3(0.35, -0.28, 0.89).normalize(), speed: -0.005, phase: 2.1 }
];
// Twelve latitude rings per sphere. Polar rings are deliberately sparse: the nearest sphere has two reduced rings at each pole, and outer spheres have one. Freed cards are redistributed across less polar rings.
const latitudeBands = [-1.42, -1.2, -0.98, -0.72, -0.42, -0.14, 0.14, 0.42, 0.72, 0.98, 1.2, 1.42];
const countsBySphereAndBand = [
  [4, 4, 16, 18, 21, 22, 22, 21, 18, 16, 4, 4],
  [4, 14, 20, 23, 26, 28, 28, 26, 23, 20, 14, 4],
  [5, 17, 23, 28, 32, 34, 34, 32, 28, 23, 17, 5],
  [5, 19, 26, 33, 38, 40, 40, 38, 33, 26, 19, 5]
];
// Each orbit gets its own steady speed and direction. The tightest polar rings
// need a much stronger boost because their small radius makes motion hard to see.
function getRingSpeed(sphereIndex, bandIndex) {
  const pattern = [0.024, -0.029, 0.027, -0.032, 0.025, -0.030, 0.028, -0.026, 0.031, -0.027, 0.029, -0.025];
  const sphereOffset = [0, 0.003, -0.002, 0.004][sphereIndex];
  const polarBoost = (bandIndex === 0 || bandIndex === 11) ? 3.2
    : (bandIndex === 1 || bandIndex === 10) ? 2.4
    : 1;
  const direction = (sphereIndex + bandIndex) % 2 === 0 ? 1 : -1;
  return direction * (Math.abs(pattern[(bandIndex + sphereIndex * 3) % pattern.length]) + sphereOffset) * polarBoost;
}

sphereConfigs.forEach((config, sphereIndex) => {
  const group = new THREE.Group();
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), config.axis);
  group.rotateY(Math.random() * Math.PI * 2);
  world.add(group);
  const sphere = { ...config, group };
  latitudeBands.forEach((latitude, bandIndex) => {
    createRing({
      sphere,
      sphereRadius: config.radius,
      latitude,
      count: countsBySphereAndBand[sphereIndex][bandIndex],
      speed: getRingSpeed(sphereIndex, bandIndex),
      phase: Math.random() * Math.PI * 2
    });
  });
  sphere.group.userData.spinSpeed = config.speed;
});
for (const book of clickable) viewedIds.add(book.userData.bookId);

countNode.textContent = String(clickable.length);

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const actionPanel = document.createElement("section");
actionPanel.className = "book-actions";
actionPanel.setAttribute("aria-live", "polite");
actionPanel.innerHTML = `
  <div class="book-actions-status" id="book-actions-status">Карточка выбрана</div>
  <div class="book-actions-buttons">
    <button type="button" id="choose-book-button">Выбрать</button>
    <button type="button" id="flip-book-button" hidden>Перевернуть</button>
    <button type="button" id="open-book-button" hidden disabled>Открыть книгу</button>
    <button type="button" id="close-book-button" hidden>Закрыть</button>
  </div>`;
document.querySelector("#app").appendChild(actionPanel);
const actionStatus = actionPanel.querySelector("#book-actions-status");
const chooseButton = actionPanel.querySelector("#choose-book-button");
const flipButton = actionPanel.querySelector("#flip-book-button");
const openButton = actionPanel.querySelector("#open-book-button");
const closeButton = actionPanel.querySelector("#close-book-button");

let selectedBook = null;
let selectedRing = null;
let selectedWork = null;
let interactionBusy = false;

function setActionStage(stage, message) {
  actionPanel.classList.add("visible");
  actionStatus.textContent = message;
  chooseButton.hidden = stage !== "selected";
  flipButton.hidden = stage !== "arrived";
  openButton.hidden = stage !== "revealed";
  closeButton.hidden = stage !== "revealed";
}

function hideActionPanel() {
  actionPanel.classList.remove("visible");
  selectedBook = null;
  selectedRing = null;
  selectedWork = null;
}

function pickBook(event) {
  if (interactionBusy || selectedBook) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(clickable, false);
  if (!hits.length) return;
  selectedBook = hits[0].object;
  selectedRing = rings[selectedBook.userData.ringIndex];
  selectedWork = null;
  chooseButton.disabled = false;
  setActionStage("selected", "Карточка готова к выбору");
}

function getNextDemoId() {
  return `orbit-replacement-${replacementSerial++}`;
}

function createWorkInfoTexture(work) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 720;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 512, 720);
  gradient.addColorStop(0, "#263c68");
  gradient.addColorStop(.52, "#29264f");
  gradient.addColorStop(1, "#171d38");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 720);

  const glow = ctx.createRadialGradient(380, 130, 12, 380, 130, 360);
  glow.addColorStop(0, "rgba(129,190,255,.32)");
  glow.addColorStop(1, "rgba(129,190,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 720);

  ctx.strokeStyle = "rgba(255,255,255,.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(18, 18, 476, 684, 34);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,.62)";
  ctx.font = "600 18px sans-serif";
  ctx.letterSpacing = "5px";
  ctx.fillText("BOOKSPHERE", 256, 110);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 36px Georgia";
  ctx.letterSpacing = "0px";
  const title = work.title || "Название произведения";
  wrapCanvasText(ctx, title, 256, 292, 410, 48);
  ctx.fillStyle = "rgba(255,255,255,.30)";
  ctx.fillRect(214, 426, 84, 2);
  ctx.fillStyle = "#d4d9f5";
  ctx.font = "25px sans-serif";
  wrapCanvasText(ctx, (work.authors || []).join(", ") || "Автор не указан", 256, 505, 410, 38);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text).split(/\s+/);
  let line = "";
  let lineY = y;
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, lineY);
      line = word;
      lineY += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, lineY);
}

// Pick random work IDs directly. No catalogue/search endpoint is used.
// Each candidate is checked through the individual work-details endpoint,
// and age-restricted or unavailable works are rejected.
async function requestAuthorApi(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      mode: "cors",
      cache: "no-store",
      signal: controller.signal
    });
    if (!response.ok) {
      const error = new Error(`Author.Today API: HTTP ${response.status}`);
      error.status = response.status;
      throw error;
    }
    const body = await response.text();
    try {
      return JSON.parse(body);
    } catch {
      throw new Error(`Прокси вернул не JSON (HTTP ${response.status}, Content-Type: ${response.headers.get("content-type") || "не указан"}). Возможно, Author.Today показал страницу защиты вместо данных API.`);
    }
  } catch (error) {
    if (error.name === "AbortError") throw new Error("Запрос к прокси Author.Today превысил 10 секунд.");
    if (!error.status && !/Прокси вернул не JSON/.test(error.message || "")) {
      throw new Error(`Не удалось связаться с Cloudflare Worker. Проверь доступность прокси и CORS. Детали: ${error.message || error}`);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function unwrapWork(payload) {
  let current = payload;
  for (let depth = 0; depth < 4 && current && typeof current === "object"; depth++) {
    if (current.id || current.workId || current.title || current.name) return current;
    current = current.work || current.details || current.data || current.result;
  }
  return current && typeof current === "object" ? current : null;
}

function isAgeRestricted(item) {
  const flags = [
    item.adultOnly, item.isAdultOnly, item.isAdult, item.adult,
    item.containsAdultContent, item.is18Plus, item.ageRestricted
  ];
  if (flags.some(value => value === true || value === 1 || value === "true")) return true;
  const labels = [item.ageLimit, item.ageRating, item.rating, item.restriction]
    .filter(value => value !== undefined && value !== null)
    .map(value => String(value).toLowerCase());
  return labels.some(value => /(^|\D)(18|21)(\+|\s|$)|adult|эрот|18\s*\+/.test(value));
}

function normalizeWork(item, expectedId) {
  if (!item || typeof item !== "object" || isAgeRestricted(item)) return null;
  const id = Number(item.id ?? item.workId ?? item.workID ?? expectedId);
  if (!Number.isSafeInteger(id) || id <= 0 || id !== expectedId) return null;

  if (item.isDraft === true || item.draft === true || item.isPublished === false ||
      item.isPublic === false || item.isAvailable === false || item.deleted === true) return null;

  const authorsList = Array.isArray(item.authors) ? item.authors : [];
  // Profile usernames are URL slugs, not additional public author names.
  const cleanAuthorName = value => {
    if (typeof value !== "string") return null;
    const name = value.trim();
    if (!name || /^\d+$/.test(name) || /^https?:\/\//i.test(name)) return null;
    return name;
  };
  const uniqueNames = values => values.map(cleanAuthorName)
    .filter((value, index, all) => value && all.indexOf(value) === index);
  const publicAuthors = uniqueNames([
    item.authorFIO, item.coAuthorFIO,
    item.authorDisplayName, item.coAuthorDisplayName,
    item.authorPseudonym, item.coAuthorPseudonym,
    ...authorsList.map(author => typeof author === "string"
      ? author
      : author?.fio || author?.fullName || author?.displayName ||
        author?.name || author?.pseudonym || author?.nickName ||
        author?.nickname)
  ]);
  // Only fall back to profile usernames when no public name is available.
  const authors = publicAuthors.length ? publicAuthors : uniqueNames([
    ...authorsList.map(author => typeof author === "object"
      ? author?.userName || author?.username
      : null),
    item.authorUserName, item.authorUsername,
    item.coAuthorUserName, item.coAuthorUsername
  ]);

  const title = item.title || item.name;
  if (typeof title !== "string" || !title.trim()) return null;
  return {
    id,
    title: title.trim(),
    authors: authors.length ? authors : [item.authorFIO || "Автор не указан"],
    url: `https://author.today/work/${id}`
  };
}

async function requestWorkById(id) {
  const payload = await requestAuthorApi(`${AUTHOR_API_PROXY}/work/${id}/details`);
  return normalizeWork(unwrapWork(payload), id);
}

async function resolveRandomWork() {
  const MAX_ATTEMPTS = 80;
  const tried = new Set();

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    let id;
    do {
      id = MIN_WORK_ID + Math.floor(Math.random() * (MAX_WORK_ID - MIN_WORK_ID + 1));
    } while (tried.has(id));
    tried.add(id);

    try {
      const work = await requestWorkById(id);
      if (work && !viewedIds.has(work.id)) {
        viewedIds.add(work.id);
        return work;
      }
    } catch (error) {
      if (error.status !== 404) {
        console.warn(`BookSphere: не удалось проверить ID ${id}`, error);
        throw error;
      }
    }
  }
  throw new Error("80 случайных ID оказались пустыми или недоступными. Попробуй ещё раз.");
}

// Let the selected card clear its orbit slot before the replacement appears.
function animateReplacementCard(book) {
  book.material = book.material.clone();
  book.material.transparent = true;
  book.material.opacity = 0;
  book.material.depthWrite = false;
  book.scale.setScalar(0.001);

  const delay = 520;
  const duration = 820;
  const startedAt = performance.now() + delay;

  function reveal(now) {
    if (!book.parent) {
      book.material.dispose();
      return;
    }
    if (now < startedAt) {
      requestAnimationFrame(reveal);
      return;
    }

    const progress = Math.min(1, (now - startedAt) / duration);
    // A soft overshoot gives the card a small, deliberate "materialising" pop.
    const eased = 1 - Math.pow(1 - progress, 3);
    const pop = progress < 1
      ? 1 + Math.sin(progress * Math.PI) * 0.16
      : 1;
    const scale = Math.max(0.001, eased * pop);
    book.scale.setScalar(scale);
    book.material.opacity = eased;
    if (!book.userData.mistStarted && progress > 0.02) {
      book.userData.mistStarted = true;
      animateCardMist(book);
    }

    if (progress < 1) requestAnimationFrame(reveal);
    else {
      book.scale.setScalar(1);
      book.material.opacity = 1;
      book.material.depthWrite = true;
    }
  }

  requestAnimationFrame(reveal);
}

function animateCardMist(book) {
  const particleCount = 42;
  const positions = new Float32Array(particleCount * 3);
  const velocities = [];
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 0.48;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 0.62;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 0.12;
    velocities.push({
      x: (Math.random() - 0.5) * 0.72,
      y: 0.22 + Math.random() * 0.62,
      z: (Math.random() - 0.5) * 0.42
    });
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: book.userData.mistColor || 0x687d9c,
    size: 0.22,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    sizeAttenuation: true,
    blending: THREE.AdditiveBlending
  });
  const mist = new THREE.Points(geometry, material);
  mist.position.copy(book.position);
  book.parent.add(mist);

  const startedAt = performance.now();
  const duration = 1350;
  function drift(now) {
    if (!mist.parent) return;
    const progress = Math.min(1, (now - startedAt) / duration);
    const currentPositions = geometry.attributes.position.array;
    for (let i = 0; i < particleCount; i++) {
      const velocity = velocities[i];
      currentPositions[i * 3] += velocity.x * 0.016;
      currentPositions[i * 3 + 1] += velocity.y * 0.016;
      currentPositions[i * 3 + 2] += velocity.z * 0.016;
    }
    geometry.attributes.position.needsUpdate = true;
    material.opacity = 0.52 * (1 - progress) * (1 - progress);
    material.size = 0.16 + progress * 0.15;
    if (progress < 1) requestAnimationFrame(drift);
    else {
      mist.parent.remove(mist);
      geometry.dispose();
      material.dispose();
    }
  }
  requestAnimationFrame(drift);
}

function chooseSelectedBook() {
  if (!selectedBook || interactionBusy) return;
  interactionBusy = true;
  chooseButton.disabled = true;
  flipButton.disabled = true;
  selectedWork = null;
  let flightArrived = false;
  let workLoadError = false;
  const book = selectedBook;
  const ring = selectedRing;
  const slot = book.userData.slotIndex;
  const ringIndex = book.userData.ringIndex;

  const worldPosition = new THREE.Vector3();
  const worldQuaternion = new THREE.Quaternion();
  const worldScale = new THREE.Vector3();
  book.updateWorldMatrix(true, false);
  book.getWorldPosition(worldPosition);
  book.getWorldQuaternion(worldQuaternion);
  book.getWorldScale(worldScale);

  const bookIndex = ring.books.indexOf(book);
  if (bookIndex !== -1) ring.books.splice(bookIndex, 1);
  const clickableIndex = clickable.indexOf(book);
  if (clickableIndex !== -1) clickable.splice(clickableIndex, 1);
  ring.group.remove(book);

  // A fresh card takes the exact same orbit slot while the selected card flies forward.
  const replacement = getNextDemoId();
  createBook(replacement, ringIndex, book.userData.angle, slot);
  const newBook = ring.books[ring.books.length - 1];
  newBook.userData.slotIndex = slot;
  animateReplacementCard(newBook);

  scene.add(book);
  book.position.copy(worldPosition);
  book.quaternion.copy(camera.quaternion);
  book.scale.set(1.72, 1.72, 1.72);
  book.material = book.material.clone();
  book.material.side = THREE.DoubleSide;

  setActionStage("flying", "Подбираем случайное произведение…");
  const targetDirection = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const targetPosition = camera.position.clone().add(targetDirection.multiplyScalar(3.5));
  const startPosition = book.position.clone();
  const startQuaternion = book.quaternion.clone();
  const startTime = performance.now();
  const duration = 950;

  const workPromise = resolveRandomWork();
  function fly(now) {
    const raw = Math.min(1, (now - startTime) / duration);
    const t = 1 - Math.pow(1 - raw, 3);
    book.position.lerpVectors(startPosition, targetPosition, t);
    book.quaternion.slerpQuaternions(startQuaternion, camera.quaternion, t);
    if (raw < 1) requestAnimationFrame(fly);
    else {
      book.position.copy(targetPosition);
      flightArrived = true;
      setActionStage("arrived", selectedWork
        ? "Произведение подготовлено — переверните карточку"
        : workLoadError
          ? "Не удалось найти книгу. Закрой карточку и попробуй ещё раз."
          : "Карточка перед вами — загружаем данные произведения");
      flipButton.disabled = false;
      interactionBusy = false;
      chooseButton.disabled = false;
    }
  }
  requestAnimationFrame(fly);

  workPromise.then(work => {
    selectedWork = work;
    if (flightArrived) {
      actionStatus.textContent = workLoadError
        ? "Карточку можно перевернуть, но данные произведения недоступны"
        : "Произведение подготовлено — переверните карточку";
      flipButton.disabled = false;
    }
  }).catch(error => {
    console.error("BookSphere randomizer error:", error);
    selectedWork = {
      title: "Не удалось загрузить книгу",
      authors: [error.message || "Неизвестная ошибка"],
      url: null
    };
    workLoadError = true;
    actionStatus.textContent = error.message || "Не удалось загрузить данные книги.";
    if (flightArrived) {
      flipButton.disabled = false;
      interactionBusy = false;
    }
  });
  selectedBook = book;
  selectedRing = null;
}

function flipSelectedBook() {
  if (!selectedBook || !selectedWork || interactionBusy) return;
  interactionBusy = true;
  flipButton.disabled = true;
  const book = selectedBook;
  // Prepare the reverse side before the animation so it is revealed naturally
  // as the card turns, rather than appearing after the turn has finished.
  const texture = createWorkInfoTexture(selectedWork);
  const reverseMaterial = new THREE.MeshBasicMaterial({
    map: texture,
    side: THREE.FrontSide
  });
  const reverseSide = new THREE.Mesh(sharedBookGeometry, reverseMaterial);
  reverseSide.position.z = -0.004;
  reverseSide.rotation.y = Math.PI;
  book.add(reverseSide);
  book.userData.reverseSide = reverseSide;

  const startQuaternion = book.quaternion.clone();
  const flipQuaternion = startQuaternion.clone().multiply(
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)
  );
  const startTime = performance.now();
  const duration = 700;
  function flip(now) {
    const raw = Math.min(1, (now - startTime) / duration);
    const t = raw * raw * (3 - 2 * raw);
    book.quaternion.slerpQuaternions(startQuaternion, flipQuaternion, t);
    if (raw < 1) requestAnimationFrame(flip);
    else {
      book.quaternion.copy(flipQuaternion);
      setActionStage("revealed", "Случайная книга Author.Today");
      openButton.disabled = !selectedWork.url;
      openButton.title = "Открыть произведение на Author.Today";
      interactionBusy = false;
    }
  }
  requestAnimationFrame(flip);
}

chooseButton.addEventListener("click", chooseSelectedBook);
flipButton.addEventListener("click", flipSelectedBook);
openButton.addEventListener("click", () => {
  if (selectedWork?.url) window.open(selectedWork.url, "_blank", "noopener,noreferrer");
});

closeButton.addEventListener("click", () => {
  if (interactionBusy) return;
  if (selectedBook) {
    scene.remove(selectedBook);
    const reverseSide = selectedBook.userData.reverseSide;
    reverseSide?.material?.map?.dispose();
    reverseSide?.material?.dispose();
    selectedBook.material?.map?.dispose();
    selectedBook.material?.dispose();
  }
  hideActionPanel();
});

function handlePick(event) {
  pickBook(event);
}

function updateCamera() {
  camera.rotation.order = "YXZ";
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;
}

function onPointerDown(event) {
  dragging = true;
  lastX = downX = event.clientX;
  lastY = downY = event.clientY;
  renderer.domElement.setPointerCapture?.(event.pointerId);
}
function onPointerMove(event) {
  if (!dragging) return;
  const dx = event.clientX - lastX;
  const dy = event.clientY - lastY;
  lastX = event.clientX;
  lastY = event.clientY;
  yaw -= dx * 0.0045;
  pitch = THREE.MathUtils.clamp(pitch - dy * 0.004, -1.35, 1.35);
  updateCamera();
}
function onPointerUp(event) {
  if (!dragging) return;
  dragging = false;
  if (Math.hypot(event.clientX - downX, event.clientY - downY) < 7) handlePick(event);
}
renderer.domElement.addEventListener("pointerdown", onPointerDown);
renderer.domElement.addEventListener("pointermove", onPointerMove);
renderer.domElement.addEventListener("pointerup", onPointerUp);
renderer.domElement.addEventListener("pointercancel", () => { dragging = false; });

startButton.addEventListener("click", () => {
  intro.classList.add("hidden");
  help.style.opacity = "1";
  setTimeout(() => { intro.hidden = true; }, 650);
});
let introDismissed = false;
renderer.domElement.addEventListener("pointerdown", () => {
  if (!introDismissed) {
    introDismissed = true;
    intro.classList.add("hidden");
    setTimeout(() => { intro.hidden = true; }, 650);
  }
}, { once: true });

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  for (const ring of rings) ring.group.rotation.y += ring.speed * dt;
  stars.rotation.y += dt * 0.002;
  renderer.render(scene, camera);
}
animate();

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
