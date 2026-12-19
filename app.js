import * as THREE from "three";

const mount = document.querySelector("#scene");
const intro = document.querySelector("#intro");
const startButton = document.querySelector("#start-button");
const toast = document.querySelector("#toast");
const countNode = document.querySelector("#book-count strong");
const help = document.querySelector("#help");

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
const sphereGroups = [];
const sharedBookGeometry = new THREE.PlaneGeometry(1.05, 1.48);
const sharedBookMaterials = Array.from({ length: 6 }, (_, i) => new THREE.MeshStandardMaterial({
  map: makeCoverTexture(i), roughness: 0.82, metalness: 0.02
}));
const viewedIds = new Set();
const allBookIds = Array.from({ length: 1000 }, (_, i) => `demo-book-${i + 1}`);
// Shuffle the catalogue on every page load so IDs start in different slots each time.
for (let i = allBookIds.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [allBookIds[i], allBookIds[j]] = [allBookIds[j], allBookIds[i]];
}
let replacementCursor = 0;
let yaw = 0;
let pitch = 0;
let dragging = false;
let lastX = 0;
let lastY = 0;
let downX = 0;
let downY = 0;
let previousViewYaw = 0;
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

function createBook(id, ringIndex, angle, slotIndex) {
  const materialIndex = Math.floor(Math.random() * sharedBookMaterials.length);
  const mesh = new THREE.Mesh(sharedBookGeometry, sharedBookMaterials[materialIndex]);
  mesh.userData = { bookId: id, ringIndex, angle, slotIndex };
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
    createBook(allBookIds[(replacementCursor++) % allBookIds.length], index, phase + i * Math.PI * 2 / count, i);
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
function handlePick(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(clickable, false);
  if (!hits.length) return;
  const book = hits[0].object;
  // Demo cards are placeholders until the permitted Author.Today catalogue source is connected.
  showToast("Это демонстрационная карточка. Подключение книг Author.Today — следующий этап.");
  book.scale.setScalar(1.06);
  setTimeout(() => book.scale.setScalar(1), 180);
}

function replaceBookBehindViewer() {
  // Camera looks along -Z at yaw 0. The rear-facing meridian is therefore PI/2 - yaw.
  const rearAzimuth = Math.PI / 2 - yaw;
  const previousRearAzimuth = Math.PI / 2 - previousViewYaw;
  const targetDelta = Math.atan2(
    Math.sin(rearAzimuth - previousRearAzimuth),
    Math.cos(rearAzimuth - previousRearAzimuth)
  );
  if (Math.abs(targetDelta) < 0.00001) return;
  for (const ring of rings) {
    for (const book of ring.books) {
      const angle = book.userData.angle + ring.group.rotation.y;
      const currentRelative = Math.atan2(Math.sin(angle - rearAzimuth), Math.cos(angle - rearAzimuth));
      const previousRelative = Math.atan2(Math.sin(angle - previousRearAzimuth), Math.cos(angle - previousRearAzimuth));
      const crossed = (previousRelative > 0 && currentRelative <= 0 && targetDelta > 0) ||
        (previousRelative < 0 && currentRelative >= 0 && targetDelta < 0);
      if (crossed) {
        viewedIds.add(book.userData.bookId);
        let nextId;
        do {
          nextId = allBookIds[replacementCursor++ % allBookIds.length];
        } while (viewedIds.has(nextId) && replacementCursor < allBookIds.length * 2);
        book.userData.bookId = nextId;
        book.material = sharedBookMaterials[Math.floor(Math.random() * sharedBookMaterials.length)];
      }
    }
  }
  previousViewYaw = yaw;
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
  replaceBookBehindViewer();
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
  for (const sphere of sphereGroups) sphere.rotation.y += sphere.userData.spinSpeed * dt;
  stars.rotation.y += dt * 0.002;
  renderer.render(scene, camera);
}
animate();

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
