import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { components } from './components.js';
import { buildCar } from './car.js';
import { resolveInfo } from './info.js';
import { TweenManager, tweenObject } from './anim.js';

// ============================================================
// RENDERER / SCENE / CAMERA
// ============================================================

const canvas = document.getElementById('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
// Pixel ratio capped at 1.5: HiDPI screens otherwise quadruple shading cost
// for no visual gain at this scene complexity.
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x0a0d12, 25, 80);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
camera.position.set(7, 4, 7);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 1.2;
controls.maxDistance = 30;
controls.target.set(0, 1, 0);

// Lights — single shadow-casting key light, smaller map for perf
const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.5);
keyLight.position.set(7, 10, 6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024); // halved from 2048 — biggest single FPS win after raycaster fix
keyLight.shadow.camera.left = -7;
keyLight.shadow.camera.right = 7;
keyLight.shadow.camera.top = 6;
keyLight.shadow.camera.bottom = -4;
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 25;
keyLight.shadow.bias = -0.0005;
keyLight.shadow.normalBias = 0.02;
scene.add(keyLight);

// Fill / rim — no shadows (we only need shadows from one direction)
const fillLight = new THREE.DirectionalLight(0x88a8ff, 0.7);
fillLight.position.set(-5, 4, -3); scene.add(fillLight);
const rimLight = new THREE.DirectionalLight(0xffb072, 0.85);
rimLight.position.set(-3, 3, 7); scene.add(rimLight);
scene.add(new THREE.AmbientLight(0xffffff, 0.18));

// Floor — coarser segments
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(20, 48),
  new THREE.MeshStandardMaterial({ color: 0x141821, roughness: 0.6, metalness: 0.25 }),
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = 0;
floor.receiveShadow = true;
scene.add(floor);

// Grid — 30 divisions instead of 80
const grid = new THREE.GridHelper(30, 30, 0x1f2733, 0x161b23);
grid.material.transparent = true;
grid.material.opacity = 0.45;
grid.position.y = 0.001;
scene.add(grid);

// ============================================================
// SCENE CONTENT
// ============================================================

const { car, parts } = buildCar();
scene.add(car);

// Detail-mode stage (separate from car, used to view single high-detail component)
const detailStage = new THREE.Group();
detailStage.visible = false;
scene.add(detailStage);

const tweens = new TweenManager();

// ============================================================
// STATE
// ============================================================

const state = {
  mode: 'car',           // 'car' | 'detail'
  hoodOpen: false,
  activePartId: null,    // currently extracted part
  autorotate: false,
  wireframe: false,
  // For restoring camera when leaving detail mode
  savedCam: null,
};

// ============================================================
// HELPERS
// ============================================================

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

function findPartFromIntersect(intersects) {
  for (const hit of intersects) {
    let n = hit.object;
    while (n) {
      if (n.userData?.part) return n;
      n = n.parent;
    }
  }
  return null;
}

function pickerObjects() {
  // Pick from all part groups (this also covers children since we walk up)
  return Object.values(parts);
}

function isPartInteractable(part) {
  const meta = part.userData.part;
  if (meta.requiresHoodOpen && !state.hoodOpen) return false;
  // Spark plugs only after engine has been "popped" — i.e., engine is the active part
  if (meta.hiddenUntilEngine && state.activePartId !== 'engine') return false;
  return true;
}

function applyWireframe(root, on) {
  root.traverse((c) => {
    if (c.isMesh && c.material) {
      const mats = Array.isArray(c.material) ? c.material : [c.material];
      mats.forEach((m) => { if ('wireframe' in m) m.wireframe = on; });
    }
  });
}

// ============================================================
// HIGHLIGHT (emissive on hover/active)
// ============================================================

const originalEmissive = new WeakMap();
function setHighlight(part, on, color = 0xff6b1f, strength = 0.45) {
  part.traverse((c) => {
    if (!c.isMesh || !c.material) return;
    const mats = Array.isArray(c.material) ? c.material : [c.material];
    mats.forEach((m) => {
      if (!('emissive' in m)) return;
      if (on) {
        if (!originalEmissive.has(m)) {
          originalEmissive.set(m, { color: m.emissive.clone(), intensity: m.emissiveIntensity });
        }
        m.emissive.setHex(color);
        m.emissiveIntensity = strength;
      } else {
        const orig = originalEmissive.get(m);
        if (orig) {
          m.emissive.copy(orig.color);
          m.emissiveIntensity = orig.intensity;
          originalEmissive.delete(m);
        }
      }
    });
  });
}

// ============================================================
// HOOD / TRUNK ANIMATION (rotation around hinge)
// ============================================================

function setHinged(part, openState) {
  const meta = part.userData.part;
  const target = openState ? meta.openRot : meta.restRot;
  const axis = meta.axis || 'z';
  const fromVal = part.rotation[axis];
  tweenObject(
    part.rotation,
    { [axis]: fromVal },
    { [axis]: target },
    700,
    tweens,
    null,
    `rot_${meta.id}`,
  );
}

function setHoodOpen(open) {
  if (state.hoodOpen === open) return;
  state.hoodOpen = open;
  setHinged(parts.hood, open);
  document.getElementById('hood-toggle').textContent = open ? 'Закрыть капот' : 'Открыть капот';
  // If hood closes while a bay part is active, retract it
  if (!open && state.activePartId) {
    const active = parts[state.activePartId];
    const meta = active?.userData.part;
    if (meta?.requiresHoodOpen || meta?.hiddenUntilEngine) {
      retractPart(active);
      setHighlight(active, false);
      state.activePartId = null;
      showInfo(null);
    }
  }
  renderSidebar();
}

// ============================================================
// EXTRACT / RETRACT
// ============================================================

function extractPart(part) {
  const meta = part.userData.part;
  if (meta.hinge) {
    setHinged(part, true);
    return;
  }
  if (!meta.extractDir) return;
  const dest = meta.restPosition.clone().add(meta.extractDir);
  tweenObject(
    part.position,
    { x: part.position.x, y: part.position.y, z: part.position.z },
    { x: dest.x, y: dest.y, z: dest.z },
    600,
    tweens,
    null,
    `pos_${meta.id}`,
  );
}

function retractPart(part) {
  const meta = part.userData.part;
  if (meta.hinge) {
    setHinged(part, false);
    return;
  }
  const dest = meta.restPosition;
  tweenObject(
    part.position,
    { x: part.position.x, y: part.position.y, z: part.position.z },
    { x: dest.x, y: dest.y, z: dest.z },
    600,
    tweens,
    null,
    `pos_${meta.id}`,
  );
}

function focusPart(part) {
  // Aim camera so the part is centred. Compute its world position.
  const target = new THREE.Vector3();
  part.getWorldPosition(target);
  // Pick a slightly raised offset
  const offset = new THREE.Vector3(3, 2, 3);
  const camDest = target.clone().add(offset);
  tweenObject(
    controls.target,
    { x: controls.target.x, y: controls.target.y, z: controls.target.z },
    { x: target.x, y: target.y, z: target.z },
    700, tweens, null, 'cam_target',
  );
  tweenObject(
    camera.position,
    { x: camera.position.x, y: camera.position.y, z: camera.position.z },
    { x: camDest.x, y: camDest.y, z: camDest.z },
    700, tweens, null, 'cam_pos',
  );
}

// ============================================================
// PART SELECTION
// ============================================================

function selectPart(id) {
  const part = parts[id];
  if (!part) return;
  const meta = part.userData.part;

  // Hood is special: clicking it toggles open/closed state (just like the
  // dedicated button), and also marks it as the active part for info display.
  if (id === 'hood') {
    if (state.activePartId === 'hood') {
      setHoodOpen(false);
      setHighlight(part, false);
      state.activePartId = null;
      showInfo(null);
    } else {
      setHoodOpen(true);
      setHighlight(part, true);
      focusPart(part);
      state.activePartId = 'hood';
      showInfo('hood');
    }
    updateSidebarActive();
    return;
  }

  // Gating: if this part needs the hood open or the engine selected first,
  // chain those steps.
  if (meta.requiresHoodOpen && !state.hoodOpen) {
    setHoodOpen(true);
    setTimeout(() => selectPart(id), 750);
    return;
  }
  if (meta.hiddenUntilEngine && state.activePartId !== 'engine') {
    selectPart('engine');
    setTimeout(() => selectPart(id), 750);
    return;
  }

  // Clicking the currently active part deselects (retracts) it.
  if (state.activePartId === id) {
    retractPart(part);
    setHighlight(part, false);
    state.activePartId = null;
    showInfo(null);
    updateSidebarActive();
    return;
  }

  // Retract previously active part, unless it's a required ancestor of
  // the newly selected one.
  if (state.activePartId) {
    const prev = parts[state.activePartId];
    const prevId = state.activePartId;
    const newDependsOnPrev =
      (prevId === 'engine' && meta.hiddenUntilEngine);
    if (prev && !newDependsOnPrev) {
      retractPart(prev);
      setHighlight(prev, false);
    }
  }

  extractPart(part);
  setHighlight(part, true);
  focusPart(part);
  state.activePartId = id;
  showInfo(id);
  updateSidebarActive();
}

// ============================================================
// SIDEBAR
// ============================================================

const sidebarGroups = [
  { id: 'exterior', label: 'Кузов и экстерьер' },
  { id: 'bay', label: 'Под капотом', requiresHoodOpen: true },
  { id: 'engine_internal', label: 'Внутри двигателя', requiresEngine: true },
  { id: 'chassis', label: 'Ходовая часть' },
];

function renderSidebar() {
  const listEl = document.getElementById('component-list');
  listEl.innerHTML = '';
  const grouped = {};
  for (const [id, p] of Object.entries(parts)) {
    const meta = p.userData.part;
    let g = meta.group;
    if (meta.hiddenUntilEngine) g = 'engine_internal';
    if (!grouped[g]) grouped[g] = [];
    grouped[g].push({ id, name: meta.name, meta });
  }

  // Deduplicate door entries (4 doors collapse visually in sidebar? we'll keep all 4 since they're distinct)

  sidebarGroups.forEach((section) => {
    const items = grouped[section.id];
    if (!items || !items.length) return;
    const lockedHood = section.requiresHoodOpen && !state.hoodOpen;
    const lockedEng = section.requiresEngine && state.activePartId !== 'engine';

    const label = document.createElement('div');
    label.className = 'cat-label';
    label.textContent = section.label + (lockedHood ? ' (закрыто)' : lockedEng ? ' (откройте двигатель)' : '');
    listEl.appendChild(label);

    items.forEach((it) => {
      const el = document.createElement('div');
      el.className = 'item';
      el.dataset.partId = it.id;
      if (lockedHood || lockedEng) el.classList.add('locked');
      el.innerHTML = `<span class="dot"></span><span>${it.name}</span>`;
      el.addEventListener('click', () => {
        if (lockedHood) {
          setHoodOpen(true);
          setTimeout(() => selectPart(it.id), 750);
          return;
        }
        if (lockedEng) {
          selectPart('engine');
          return;
        }
        selectPart(it.id);
      });
      listEl.appendChild(el);
    });
  });

  updateSidebarActive();
}

function updateSidebarActive() {
  document.querySelectorAll('.item').forEach((el) => {
    el.classList.toggle('active', el.dataset.partId === state.activePartId);
  });
}

// ============================================================
// INFO PANEL
// ============================================================

function showInfo(id) {
  const panel = document.getElementById('info-panel');
  if (!id) {
    document.getElementById('title').textContent = 'Анатомия автомобиля';
    document.getElementById('category').textContent = 'выберите деталь';
    document.getElementById('what').textContent = 'Кликните по любой детали машины или выберите её в списке слева. Капот можно открыть, чтобы получить доступ к моторному отсеку. Свечи зажигания становятся доступны после клика по двигателю.';
    document.getElementById('how').textContent = '';
    document.getElementById('why').textContent = '';
    document.getElementById('facts').textContent = '';
    document.getElementById('issues').textContent = '';
    document.getElementById('detail-btn').style.display = 'none';
    return;
  }
  const part = parts[id];
  const meta = part.userData.part;
  const info = resolveInfo(id);
  if (!info) return;
  document.getElementById('title').textContent = meta.name;
  document.getElementById('category').textContent = info.category;
  document.getElementById('what').textContent = info.what;
  document.getElementById('how').textContent = info.how;
  document.getElementById('why').textContent = info.why;
  document.getElementById('facts').textContent = info.facts || '';
  document.getElementById('issues').textContent = info.issues || '';

  // Detail button only if there's a corresponding component builder
  const dBtn = document.getElementById('detail-btn');
  if (meta.detailKey && components[meta.detailKey]) {
    dBtn.style.display = '';
    dBtn.dataset.detailKey = meta.detailKey;
    dBtn.dataset.partName = meta.name;
  } else {
    dBtn.style.display = 'none';
  }
}

// ============================================================
// DETAIL MODE
// ============================================================

function enterDetailMode(detailKey, displayName) {
  const comp = components[detailKey];
  if (!comp) return;
  state.mode = 'detail';
  state.savedCam = {
    pos: camera.position.clone(),
    tgt: controls.target.clone(),
  };

  // Hide car, show detail
  car.visible = false;
  detailStage.visible = true;
  // Clear previous detail content
  while (detailStage.children.length) {
    const obj = detailStage.children[0];
    detailStage.remove(obj);
    obj.traverse((c) => {
      if (c.geometry) c.geometry.dispose();
      if (c.material) {
        const ms = Array.isArray(c.material) ? c.material : [c.material];
        ms.forEach((m) => m.dispose());
      }
    });
  }
  const built = comp.build();
  built.traverse((c) => {
    if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; }
  });
  detailStage.add(built);
  if (state.wireframe) applyWireframe(detailStage, true);

  // Move camera to look at detail stage from a nice angle
  controls.target.set(0, 0.7, 0);
  camera.position.set(4.5, 3, 4.5);

  // UI changes
  document.getElementById('detail-overlay').classList.add('visible');
  document.getElementById('detail-name').textContent = displayName || comp.name;
  document.getElementById('detail-info').innerHTML = `
    <h3>Что это</h3><p>${comp.what}</p>
    <h3>Как работает</h3><p>${comp.how}</p>
    <h3>Зачем нужно</h3><p>${comp.why}</p>
    ${comp.specs ? `<h3>Характерные параметры</h3><ul>${comp.specs.map(([k, v]) => `<li><span>${k}</span><span>${v}</span></li>`).join('')}</ul>` : ''}
  `;
}

function exitDetailMode() {
  if (state.mode !== 'detail') return;
  state.mode = 'car';
  car.visible = true;
  detailStage.visible = false;
  document.getElementById('detail-overlay').classList.remove('visible');
  if (state.savedCam) {
    camera.position.copy(state.savedCam.pos);
    controls.target.copy(state.savedCam.tgt);
    state.savedCam = null;
  }
}

// ============================================================
// INPUT / EVENTS
// ============================================================

let hoverPart = null;
let lastHoverRaycast = 0;
const HOVER_RAYCAST_MIN_INTERVAL = 80; // ms — throttle hover raycast

function updateMouse(ev) {
  const rect = canvas.getBoundingClientRect();
  mouse.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
}

canvas.addEventListener('pointermove', (ev) => {
  if (state.mode !== 'car') return;
  // Critical perf fix: do NOT raycast while a button is held (the user is
  // orbiting/panning the camera). Raycasting every pointermove during drag
  // was the dominant cause of low FPS — recursively intersecting dozens of
  // part groups on every mouse delta.
  if (ev.buttons !== 0) return;
  const now = performance.now();
  if (now - lastHoverRaycast < HOVER_RAYCAST_MIN_INTERVAL) return;
  lastHoverRaycast = now;

  updateMouse(ev);
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(pickerObjects(), true);
  const found = findPartFromIntersect(hits);
  if (found !== hoverPart) {
    if (hoverPart && hoverPart.userData.part.id !== state.activePartId) {
      setHighlight(hoverPart, false);
    }
    hoverPart = found && isPartInteractable(found) ? found : null;
    if (hoverPart && hoverPart.userData.part.id !== state.activePartId) {
      setHighlight(hoverPart, true, 0xffaa55, 0.25);
    }
    canvas.style.cursor = hoverPart ? 'pointer' : 'grab';
  }
});

canvas.addEventListener('pointerdown', (ev) => {
  // Mark down position to distinguish click from drag
  canvas._downX = ev.clientX;
  canvas._downY = ev.clientY;
});

canvas.addEventListener('pointerup', (ev) => {
  if (state.mode !== 'car') return;
  const dx = Math.abs(ev.clientX - (canvas._downX ?? ev.clientX));
  const dy = Math.abs(ev.clientY - (canvas._downY ?? ev.clientY));
  if (dx > 4 || dy > 4) return; // drag, not click
  updateMouse(ev);
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(pickerObjects(), true);
  const found = findPartFromIntersect(hits);
  if (found && isPartInteractable(found)) {
    selectPart(found.userData.part.id);
  }
});

window.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape') {
    if (state.mode === 'detail') exitDetailMode();
    else if (state.activePartId) selectPart(state.activePartId); // retract
  }
});

// UI buttons
document.getElementById('hood-toggle').addEventListener('click', () => {
  setHoodOpen(!state.hoodOpen);
});

document.getElementById('reset-view').addEventListener('click', () => {
  if (state.mode === 'detail') {
    camera.position.set(4.5, 3, 4.5);
    controls.target.set(0, 0.7, 0);
  } else {
    camera.position.set(7, 4, 7);
    controls.target.set(0, 1, 0);
  }
});

document.getElementById('autorotate').addEventListener('change', (ev) => {
  state.autorotate = ev.target.checked;
  controls.autoRotate = ev.target.checked;
  controls.autoRotateSpeed = 0.6;
});

document.getElementById('wireframe').addEventListener('change', (ev) => {
  state.wireframe = ev.target.checked;
  applyWireframe(car, ev.target.checked);
  applyWireframe(detailStage, ev.target.checked);
});

canvas.addEventListener('pointerleave', () => {
  if (hoverPart && hoverPart.userData.part.id !== state.activePartId) {
    setHighlight(hoverPart, false);
  }
  hoverPart = null;
});

document.getElementById('detail-btn').addEventListener('click', (ev) => {
  const key = ev.currentTarget.dataset.detailKey;
  const name = ev.currentTarget.dataset.partName;
  if (key) enterDetailMode(key, name);
});

document.getElementById('detail-close').addEventListener('click', exitDetailMode);

document.getElementById('toggle-info').addEventListener('click', () => {
  document.getElementById('info-panel').classList.toggle('collapsed');
});

// ============================================================
// RENDER LOOP
// ============================================================

function resize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== w || canvas.height !== h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
}

// Lightweight FPS counter, toggled with the "F" key.
const fpsEl = document.getElementById('fps');
let fpsFrames = 0;
let fpsLastT = performance.now();
let fpsVisible = false;

window.addEventListener('keydown', (ev) => {
  if (ev.key === 'f' || ev.key === 'F') {
    fpsVisible = !fpsVisible;
    fpsEl.style.display = fpsVisible ? 'block' : 'none';
  }
});

const clock = new THREE.Clock();
function tick() {
  resize();
  const dt = clock.getDelta();
  if (tweens.list.length) tweens.update(dt * 1000);
  controls.update();
  renderer.render(scene, camera);

  if (fpsVisible) {
    fpsFrames++;
    const now = performance.now();
    if (now - fpsLastT >= 500) {
      const fps = (fpsFrames * 1000) / (now - fpsLastT);
      fpsEl.textContent = `${fps.toFixed(0)} FPS · draws ${renderer.info.render.calls}`;
      fpsFrames = 0;
      fpsLastT = now;
    }
  }

  requestAnimationFrame(tick);
}

// Initial UI
renderSidebar();
showInfo(null);
tick();
