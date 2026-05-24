import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { components } from './components.js';

const canvas = document.getElementById('canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = null;
scene.fog = new THREE.Fog(0x0a0d12, 18, 60);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
camera.position.set(5, 3.5, 6);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 1.5;
controls.maxDistance = 25;
controls.target.set(0, 0.5, 0);

// Lighting — three-point rig for realism
const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.4);
keyLight.position.set(6, 9, 5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -8;
keyLight.shadow.camera.right = 8;
keyLight.shadow.camera.top = 8;
keyLight.shadow.camera.bottom = -8;
keyLight.shadow.camera.near = 0.5;
keyLight.shadow.camera.far = 30;
keyLight.shadow.bias = -0.0005;
keyLight.shadow.normalBias = 0.02;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0x88a8ff, 0.7);
fillLight.position.set(-5, 4, -3);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xffb072, 0.9);
rimLight.position.set(-3, 2, 6);
scene.add(rimLight);

const ambient = new THREE.AmbientLight(0xffffff, 0.15);
scene.add(ambient);

// Floor — subtle reflective stage
const floorGeo = new THREE.CircleGeometry(20, 64);
const floorMat = new THREE.MeshStandardMaterial({
  color: 0x141821,
  roughness: 0.55,
  metalness: 0.25,
});
const floor = new THREE.Mesh(floorGeo, floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.5;
floor.receiveShadow = true;
scene.add(floor);

// Subtle grid for sense of scale
const grid = new THREE.GridHelper(30, 60, 0x1f2733, 0x161b23);
grid.material.transparent = true;
grid.material.opacity = 0.5;
grid.position.y = -0.499;
scene.add(grid);

// Container that hosts the currently-loaded component
const stage = new THREE.Group();
scene.add(stage);

let activeComponent = null;
let activeKey = null;
let autorotate = false;
let wireframe = false;

function clearStage() {
  while (stage.children.length) {
    const obj = stage.children[0];
    stage.remove(obj);
    obj.traverse((c) => {
      if (c.geometry) c.geometry.dispose();
      if (c.material) {
        const mats = Array.isArray(c.material) ? c.material : [c.material];
        mats.forEach((m) => m.dispose());
      }
    });
  }
}

function loadComponent(key) {
  if (activeKey === key) return;
  const comp = components[key];
  if (!comp) return;

  clearStage();
  const group = comp.build();
  group.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  stage.add(group);
  activeComponent = group;
  activeKey = key;
  applyWireframe();

  document.getElementById('title').textContent = comp.name;
  document.getElementById('category').textContent = comp.category;
  document.getElementById('what').textContent = comp.what;
  document.getElementById('how').textContent = comp.how;
  document.getElementById('why').textContent = comp.why;

  const specsEl = document.getElementById('specs');
  specsEl.innerHTML = '';
  (comp.specs || []).forEach(([k, v]) => {
    const li = document.createElement('li');
    li.innerHTML = `<span>${k}</span><span>${v}</span>`;
    specsEl.appendChild(li);
  });

  document.querySelectorAll('.item').forEach((el) => {
    el.classList.toggle('active', el.dataset.key === key);
  });

  controls.target.set(0, 0.5, 0);
  camera.position.set(5, 3.5, 6);
}

function buildSidebar() {
  const listEl = document.getElementById('component-list');
  const grouped = {};
  Object.entries(components).forEach(([key, c]) => {
    if (!grouped[c.category]) grouped[c.category] = [];
    grouped[c.category].push({ key, ...c });
  });
  Object.entries(grouped).forEach(([cat, items]) => {
    const label = document.createElement('div');
    label.className = 'cat-label';
    label.textContent = cat;
    listEl.appendChild(label);
    items.forEach((item) => {
      const el = document.createElement('div');
      el.className = 'item';
      el.dataset.key = item.key;
      el.innerHTML = `<span class="dot"></span><span>${item.name}</span>`;
      el.addEventListener('click', () => loadComponent(item.key));
      listEl.appendChild(el);
    });
  });
}

function applyWireframe() {
  if (!activeComponent) return;
  activeComponent.traverse((c) => {
    if (c.isMesh && c.material) {
      const mats = Array.isArray(c.material) ? c.material : [c.material];
      mats.forEach((m) => {
        if ('wireframe' in m) m.wireframe = wireframe;
      });
    }
  });
}

function resize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (canvas.width !== w || canvas.height !== h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
}

const clock = new THREE.Clock();
function tick() {
  resize();
  const dt = clock.getDelta();
  if (autorotate && activeComponent) {
    activeComponent.rotation.y += dt * 0.5;
  }
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

document.getElementById('toggle-info').addEventListener('click', () => {
  document.getElementById('info-panel').classList.toggle('collapsed');
});

document.querySelector('[data-action="reset"]').addEventListener('click', () => {
  camera.position.set(5, 3.5, 6);
  controls.target.set(0, 0.5, 0);
  if (activeComponent) activeComponent.rotation.set(0, 0, 0);
});

document.getElementById('autorotate').addEventListener('change', (e) => {
  autorotate = e.target.checked;
});

document.getElementById('wireframe').addEventListener('change', (e) => {
  wireframe = e.target.checked;
  applyWireframe();
});

buildSidebar();
loadComponent('engine');
tick();
