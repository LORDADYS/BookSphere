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

scene.add(new THREE.AmbientLight(0xffffff, 1.65));
const glow = new THREE.PointLight(0xc5a77a, 22, 70);
glow.position.set(-7, 9, 3);
scene.add(glow);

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
const sharedBookGeometry = new THREE.PlaneGeometry(1.05, 1.48);
const sharedBookMaterials = Array.from({ length: 6 }, (_, i) => new THREE.MeshStandardMaterial({
  map: makeCoverTexture(i), roughness: 0.82, metalness: 0.02
}));
const viewedIds = new Set();
let replacementSerial = 1;
let catalogueCache = [];
let catalogueLoadedAt = 0;
let catalogueLoading = null;
const CATALOGUE_CACHE_MS = 5 * 60 * 1000;
const CATALOGUE_PAGE_SIZE = 100;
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
  canvas.width = 256;
  canvas.height = 360;
  const ctx = canvas.getContext("2d");
  const palettes = [
    ["#18283d", "#426078"], ["#33243a", "#855c70"], ["#25372f", "#607e65"],
    ["#3d3025", "#98764c"], ["#202c42", "#687d9c"], ["#392b28", "#956d59"]
  ];
  const colors = palettes[index % palettes.length];
  const gradient = ctx.createLinearGradient(0, 0, 256, 360);
  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(1, colors[1]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 360);
  ctx.strokeStyle = "rgba(230,211,177,.28)";
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, 228, 332);
  ctx.strokeStyle = "rgba(230,211,177,.16)";
  ctx.beginPath();
  ctx.arc(128, 165, 73, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(128, 165, 57, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(245,235,215,.9)";
  ctx.font = "42px Georgia";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("?", 128, 165);
  ctx.fillStyle = "rgba(245,235,215,.48)";
  ctx.font = "10px sans-serif";
  ctx.letterSpacing = "3px";
  ctx.fillText("BOOKSPHERE", 128, 310);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const mistColors = [0x426078, 0x855c70, 0x607e65, 0x98764c, 0x687d9c, 0x956d59];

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
  // This texture is applied after the card turns around its local Y axis.
  // Draw the reverse-side artwork mirrored so it reads normally to the viewer.
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  const gradient = ctx.createLinearGradient(0, 0, 512, 720);
  gradient.addColorStop(0, "#26374b");
  gradient.addColorStop(1, "#101827");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 720);
  ctx.strokeStyle = "rgba(225,205,170,.55)";
  ctx.lineWidth = 4;
  ctx.strokeRect(25, 25, 462, 670);
  ctx.textAlign = "center";
  ctx.fillStyle = "#d9bd91";
  ctx.font = "22px sans-serif";
  ctx.fillText("BOOKSPHERE", 256, 105);
  ctx.fillStyle = "#f4f1eb";
  ctx.font = "bold 34px Georgia";
  const title = work.title || "Название произведения";
  wrapCanvasText(ctx, title, 256, 290, 410, 48);
  ctx.fillStyle = "#c2cada";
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

// Author.Today exposes a v1 catalogue API. We request metadata only:
// title, author pseudonyms, numeric ID and the adultOnly flag. No covers or book text.
async function requestCataloguePage(page) {
  const url = new URL("https://api.author.today/v1/catalog/search");
  url.searchParams.set("page", String(page));
  // Author.Today's API uses "ps" for page size. Keep pageSize as a
  // compatibility alias because some deployments/proxies accept it instead.
  url.searchParams.set("ps", String(CATALOGUE_PAGE_SIZE));
  url.searchParams.set("pageSize", String(CATALOGUE_PAGE_SIZE));

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, {
      headers: { Authorization: "Bearer guest", Accept: "application/json" },
      mode: "cors",
      cache: "no-store",
      signal: controller.signal
    });
    if (!response.ok) throw new Error(`Author.Today API ответил HTTP ${response.status}`);
    return await response.json();
  } catch (error) {
    if (error.name === "AbortError") throw new Error("Author.Today не ответил за 12 секунд.");
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function extractCatalogueItems(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];

  // The API response shape has varied between versions. Check common
  // wrappers, but never treat arbitrary object properties as book records.
  const candidates = [
    payload.searchResults, payload.items, payload.results, payload.works,
    payload.data, payload.result, payload.catalog
  ];
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
    if (candidate && typeof candidate === "object") {
      const nested = extractCatalogueItems(candidate);
      if (nested.length) return nested;
    }
  }
  return [];
}

function isAgeRestricted(item) {
  // Be conservative: any explicit adult/18+ marker excludes the work.
  const flags = [
    item.adultOnly, item.isAdultOnly, item.isAdult, item.adult,
    item.containsAdultContent, item.is18Plus, item.ageRestricted
  ];
  if (flags.some(value => value === true || value === 1 || value === "true")) return true;

  const labels = [item.ageLimit, item.ageRating, item.rating, item.restriction]
    .filter(value => value !== undefined && value !== null)
    .map(value => String(value).toLowerCase());
  return labels.some(value => /(^|\\D)(18|21)(\\+|\\s|$)|adult|эрот|18\s*\+/.test(value));
}

function normalizeWork(item) {
  if (!item || typeof item !== "object" || isAgeRestricted(item)) return null;
  const id = Number(item.id ?? item.workId ?? item.workID);
  if (!Number.isSafeInteger(id) || id <= 0 || item.isDraft === true || item.draft === true) return null;

  const authorList = Array.isArray(item.authors) ? item.authors : [];
  const authors = [
    item.authorUserName, item.authorUsername, item.authorName,
    item.coAuthorUserName, item.coAuthorUsername,
    ...authorList.map(author => typeof author === "string"
      ? author
      : author?.userName || author?.username || author?.pseudonym || author?.name)
  ].filter((value, index, all) =>
    typeof value === "string" && value.trim() && all.indexOf(value) === index
  );

  return {
    id,
    title: String(item.title || item.name || "Без названия"),
    authors: authors.length ? authors : [item.authorFIO || "Автор не указан"],
    url: `https://author.today/work/${id}`
  };
}

async function loadCatalogue() {
  if (catalogueCache.length && Date.now() - catalogueLoadedAt < CATALOGUE_CACHE_MS) return catalogueCache;
  if (catalogueLoading) return catalogueLoading;
  catalogueLoading = (async () => {
    // Try several pages if the first page is empty or contains only excluded
    // entries. This avoids relying on a guessed maximum work ID.
    const firstPayload = await requestCataloguePage(1);
    const firstItems = extractCatalogueItems(firstPayload);
    const total = Number(
      firstPayload?.totalCount ?? firstPayload?.total ?? firstPayload?.count ??
      firstPayload?.data?.totalCount ?? firstPayload?.data?.total ?? 0
    );
    const pageCount = total > CATALOGUE_PAGE_SIZE
      ? Math.min(20, Math.ceil(total / CATALOGUE_PAGE_SIZE))
      : 4;
    const pages = [firstItems];
    if (pageCount > 1) {
      const candidates = Array.from({ length: pageCount - 1 }, (_, i) => i + 2);
      // Shuffle and inspect up to three additional pages to keep startup quick.
      for (let i = candidates.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
      }
      const extraPages = await Promise.all(
        candidates.slice(0, Math.min(3, candidates.length)).map(async page => {
          try { return extractCatalogueItems(await requestCataloguePage(page)); }
          catch (error) { console.warn(`BookSphere: не удалось загрузить страницу каталога ${page}`, error); return []; }
        })
      );
      pages.push(...extraPages);
    }

    const normalized = pages.flat().map(normalizeWork).filter(Boolean);
    const unique = [...new Map(normalized.map(work => [work.id, work])).values()];
    if (!unique.length) {
      throw new Error(firstItems.length
        ? "В полученных страницах не нашлось произведений, которые можно показать."
        : "Каталог вернул пустой или неизвестный формат ответа.");
    }
    catalogueCache = unique;
    catalogueLoadedAt = Date.now();
    return catalogueCache;
  })().finally(() => { catalogueLoading = null; });
  return catalogueLoading;
}

async function resolveRandomWork() {
  const works = await loadCatalogue();
  const unseen = works.filter(work => !viewedIds.has(work.id));
  const pool = unseen.length ? unseen : works;
  const work = pool[Math.floor(Math.random() * pool.length)];
  viewedIds.add(work.id);
  return work;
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
          ? "Не удалось загрузить каталог. Закрой карточку и попробуй ещё раз."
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
    console.error("BookSphere catalogue error:", error);
    selectedWork = {
      title: "Каталог временно недоступен",
      authors: ["Не удалось получить данные с Author.Today"],
      url: null
    };
    workLoadError = true;
    actionStatus.textContent = "Каталог не ответил. Карточку всё равно можно перевернуть.";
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
      const texture = createWorkInfoTexture(selectedWork);
      // The canvas artwork is pre-mirrored; the card's 180° turn makes it readable.
      book.material.map = texture;
      book.material.needsUpdate = true;
      setActionStage("revealed", "Произведение найдено в каталоге Author.Today");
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
