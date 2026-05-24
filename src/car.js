import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Coordinate convention:
//   +X = front of car, -X = rear
//   +Y = up
//   +Z = right side, -Z = left side

const COLORS = {
  paint: 0xb02828,
  paintDark: 0x6f1717,
  trim: 0x111418,
  chrome: 0xeef0f3,
  glass: 0x1d2530,
  tireBlack: 0x0a0c10,
  alumWheel: 0xc6cad0,
  headlight: 0xfff6dd,
  tailred: 0xe53935,
};

function makeMats() {
  return {
    // Body paint uses clearcoat for the lacquered-metal sheen (matters a lot
    // visually, modest perf cost). Single shared instance is reused across
    // all painted body panels to keep draw-call sorting cheap.
    paint: new THREE.MeshPhysicalMaterial({
      color: COLORS.paint, metalness: 0.55, roughness: 0.35,
      clearcoat: 1.0, clearcoatRoughness: 0.08,
    }),
    paintDark: new THREE.MeshPhysicalMaterial({
      color: COLORS.paintDark, metalness: 0.55, roughness: 0.42,
      clearcoat: 0.8, clearcoatRoughness: 0.12,
    }),
    trim: new THREE.MeshStandardMaterial({ color: COLORS.trim, metalness: 0.25, roughness: 0.75 }),
    chrome: new THREE.MeshStandardMaterial({ color: COLORS.chrome, metalness: 1.0, roughness: 0.08 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: COLORS.glass, metalness: 0.05, roughness: 0.05,
      transmission: 0.55, transparent: true, opacity: 0.55, thickness: 0.05,
      side: THREE.DoubleSide,
    }),
    headlight: new THREE.MeshStandardMaterial({
      color: COLORS.headlight, emissive: 0xffe9aa, emissiveIntensity: 0.55,
      metalness: 0.0, roughness: 0.15,
    }),
    headlightLens: new THREE.MeshPhysicalMaterial({
      color: 0xffffff, metalness: 0.0, roughness: 0.05,
      transmission: 0.7, transparent: true, opacity: 0.45,
    }),
    tail: new THREE.MeshStandardMaterial({
      color: COLORS.tailred, emissive: 0xb71c1c, emissiveIntensity: 0.5, roughness: 0.3,
    }),
    rubber: new THREE.MeshStandardMaterial({ color: COLORS.tireBlack, roughness: 0.95, metalness: 0.05 }),
    alum: new THREE.MeshStandardMaterial({ color: COLORS.alumWheel, metalness: 0.85, roughness: 0.4 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xa8b0b9, metalness: 0.95, roughness: 0.32 }),
    plastic: new THREE.MeshStandardMaterial({ color: 0x16191e, metalness: 0.2, roughness: 0.6 }),
    radCore: new THREE.MeshStandardMaterial({ color: 0x363b44, metalness: 0.5, roughness: 0.78 }),
    battTop: new THREE.MeshStandardMaterial({ color: 0x1a1d22, metalness: 0.2, roughness: 0.7 }),
    battTerm: new THREE.MeshStandardMaterial({ color: 0xb22222, metalness: 0.6, roughness: 0.4 }),
    block: new THREE.MeshStandardMaterial({ color: 0x8a8f96, metalness: 0.6, roughness: 0.55 }),
    valveCover: new THREE.MeshStandardMaterial({ color: 0x963030, metalness: 0.45, roughness: 0.55 }),
    discRotor: new THREE.MeshStandardMaterial({ color: 0xc0c4c8, metalness: 0.85, roughness: 0.35 }),
    caliperRed: new THREE.MeshStandardMaterial({ color: 0xd62828, metalness: 0.55, roughness: 0.4 }),
  };
}

function markPart(group, meta) {
  group.userData.part = { ...meta };
  group.traverse((c) => {
    if (c.isMesh) c.userData.partRef = group;
  });
}

// ---- WHEEL (car-scale, smaller than catalog wheel) ----------------------
// Segment counts kept low (32/16) — wheels are present in 4 copies.
function buildCarWheel(M) {
  const g = new THREE.Group();
  const tireR = 0.38, tireT = 0.22, rimR = 0.27;

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(tireR, tireR, tireT, 32), M.rubber);
  tire.rotation.z = Math.PI / 2;
  g.add(tire);

  // Sidewall taper
  for (let s = -1; s <= 1; s += 2) {
    const side = new THREE.Mesh(new THREE.CylinderGeometry(tireR * 0.96, rimR + 0.01, 0.02, 32), M.rubber);
    side.rotation.z = Math.PI / 2;
    side.position.x = s * (tireT / 2 - 0.01);
    g.add(side);
  }

  // Rim
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(rimR, rimR, tireT - 0.03, 32), M.alum);
  rim.rotation.z = Math.PI / 2; g.add(rim);
  // Rim lip
  for (let s = -1; s <= 1; s += 2) {
    const lip = new THREE.Mesh(new THREE.TorusGeometry(rimR + 0.01, 0.012, 6, 24), M.chrome);
    lip.rotation.y = Math.PI / 2;
    lip.position.x = s * (tireT / 2 - 0.02); g.add(lip);
  }
  // 5 spokes
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(tireT - 0.06, rimR * 1.4, 0.06), M.alum);
    spoke.position.set(0, Math.cos(a) * 0.12, Math.sin(a) * 0.12);
    spoke.rotation.x = a; g.add(spoke);
  }
  // Hub cap
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, tireT - 0.04, 16), M.chrome);
  cap.rotation.z = Math.PI / 2; g.add(cap);

  return g;
}

// ---- BRAKE DISC visible behind the wheel --------------------------------
function buildBrakeAssembly(M) {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 32), M.discRotor);
  disc.rotation.z = Math.PI / 2; g.add(disc);
  // Caliper
  const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.18), M.caliperRed);
  caliper.position.set(0.0, 0.0, 0.15); g.add(caliper);
  return g;
}

// ---- HEADLIGHT POD ------------------------------------------------------
function buildHeadlight(M) {
  const g = new THREE.Group();
  // Housing
  const housing = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.22, 0.4, 3, 0.04), M.trim);
  g.add(housing);
  // Lens
  const lens = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.2, 0.38, 3, 0.03), M.headlightLens);
  lens.position.x = 0.09; g.add(lens);
  // Main projector
  const proj = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 24), M.chrome);
  proj.rotation.z = Math.PI / 2;
  proj.position.set(0.07, 0, -0.07); g.add(proj);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), M.headlight);
  bulb.position.set(0.07, 0, -0.07); g.add(bulb);
  // Secondary (high beam)
  const proj2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 24), M.chrome);
  proj2.rotation.z = Math.PI / 2;
  proj2.position.set(0.07, 0, 0.07); g.add(proj2);
  const bulb2 = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), M.headlight);
  bulb2.position.set(0.07, 0, 0.07); g.add(bulb2);
  // LED strip (DRL)
  const drl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.015, 0.32), M.headlight);
  drl.position.set(0.08, 0.085, 0); g.add(drl);
  return g;
}

// ---- TAIL LIGHT ---------------------------------------------------------
function buildTaillight(M) {
  const g = new THREE.Group();
  const housing = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.22, 0.5, 3, 0.03), M.trim);
  g.add(housing);
  const lens = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.2, 0.46, 3, 0.02), M.tail);
  lens.position.x = -0.05; g.add(lens);
  // Reverse light (white strip)
  const reverse = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.12), M.headlight);
  reverse.position.set(-0.05, 0, 0.16); g.add(reverse);
  return g;
}

// ---- COMPACT ENGINE for engine bay (still visibly an engine) ------------
function buildBayEngine(M) {
  const g = new THREE.Group();
  // Block
  const block = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.55, 0.55, 3, 0.03), M.block);
  block.position.y = 0.27; g.add(block);
  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.18, 0.6), M.block);
  head.position.y = 0.62; g.add(head);
  // Valve cover (red, ribbed)
  const cover = new THREE.Mesh(new RoundedBoxGeometry(0.88, 0.16, 0.45, 3, 0.03), M.valveCover);
  cover.position.y = 0.78; g.add(cover);
  for (let i = 0; i < 5; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.42), M.valveCover);
    rib.position.set(-0.36 + i * 0.18, 0.86, 0); g.add(rib);
  }
  // Intake manifold (back side)
  const plenum = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.85, 18), M.block);
  plenum.rotation.z = Math.PI / 2;
  plenum.position.set(0, 0.62, -0.35); g.add(plenum);
  for (let i = 0; i < 4; i++) {
    const x = -0.32 + i * 0.22;
    const runner = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 12), M.block);
    runner.position.set(x, 0.62, -0.22);
    runner.rotation.x = Math.PI / 2;
    g.add(runner);
  }
  // Exhaust manifold (front)
  const exh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.85, 16), M.steel);
  exh.rotation.z = Math.PI / 2;
  exh.position.set(0, 0.55, 0.32); g.add(exh);
  // Spark plug bosses (4) — each is its own named clickable
  const plugs = [];
  for (let i = 0; i < 4; i++) {
    const plugGroup = new THREE.Group();
    const x = -0.32 + i * 0.22;
    plugGroup.position.set(x, 0.86, 0);
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.12, 16), M.trim);
    plugGroup.add(boot);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 12), M.chrome);
    top.position.y = 0.08; plugGroup.add(top);
    g.add(plugGroup);
    plugs.push(plugGroup);
    markPart(plugGroup, {
      id: `spark_${i + 1}`,
      name: `Свеча зажигания #${i + 1}`,
      group: 'engine',
      detailKey: 'spark',
      extractDir: new THREE.Vector3(0, 0.4, 0),
      requiresParent: 'engine',
    });
  }
  // Pulley
  const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 24), M.steel);
  pulley.rotation.z = Math.PI / 2;
  pulley.position.set(0.55, 0.27, 0); g.add(pulley);
  // Oil filler
  const filler = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 16), M.headlight);
  filler.position.set(-0.4, 0.88, 0); g.add(filler);

  return { group: g, plugs };
}

// ---- BATTERY in bay -----------------------------------------------------
function buildBayBattery(M) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.32, 0.26, 3, 0.02), M.battTop);
  body.position.y = 0.16; g.add(body);
  const pos = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.04, 16), M.chrome);
  pos.position.set(-0.16, 0.34, 0.08); g.add(pos);
  const neg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.027, 0.035, 16), M.chrome);
  neg.position.set(0.16, 0.335, 0.08); g.add(neg);
  const posCap = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.02, 0.05, 2, 0.01), M.battTerm);
  posCap.position.set(-0.16, 0.37, 0.08); g.add(posCap);
  return g;
}

// ---- RADIATOR in front of engine ----------------------------------------
function buildBayRadiator(M) {
  const g = new THREE.Group();
  const left = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.55, 0.1, 3, 0.01), M.plastic);
  left.position.set(0, 0.275, -0.4); g.add(left);
  const right = left.clone(); right.position.z = 0.4; g.add(right);
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 0.7), M.radCore);
  core.position.set(0, 0.275, 0); g.add(core);
  // Visible fin lines
  for (let i = 0; i < 8; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.005, 0.7), M.alum);
    fin.position.set(0, 0.07 + i * 0.06, 0); g.add(fin);
  }
  return g;
}

// =========================================================================
// MAIN CAR BUILDER
// =========================================================================

export function buildCar() {
  const car = new THREE.Group();
  const M = makeMats();
  const parts = {};

  // Dimensions
  const L = 4.4, W = 1.78, H = 1.42;
  const wheelbase = 2.6;
  const trackHalf = 0.78;
  const wheelY = 0.38;

  // ---- LOWER BODY -------------------------------------------------------
  const lower = new THREE.Mesh(new RoundedBoxGeometry(L * 0.95, 0.55, W, 4, 0.08), M.paint);
  lower.position.set(0, 0.65, 0); car.add(lower);

  // Side skirts (darker)
  for (let s = -1; s <= 1; s += 2) {
    const sk = new THREE.Mesh(new RoundedBoxGeometry(L * 0.85, 0.16, 0.05, 3, 0.03), M.trim);
    sk.position.set(0, 0.4, s * (W / 2 + 0.01)); car.add(sk);
  }

  // ---- MID BODY (slightly wider, picks up wheel arches) -----------------
  const mid = new THREE.Mesh(new RoundedBoxGeometry(L * 0.92, 0.45, W + 0.06, 4, 0.1), M.paint);
  mid.position.set(0, 0.95, 0); car.add(mid);

  // ---- CABIN (greenhouse) ----------------------------------------------
  const cabin = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.55, W - 0.1, 4, 0.12), M.paint);
  cabin.position.set(-0.35, 1.42, 0); car.add(cabin);

  // Roof (slight chamfer)
  const roof = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.06, W - 0.2, 3, 0.04), M.paint);
  roof.position.set(-0.4, 1.72, 0); car.add(roof);

  // ---- WINDSHIELD & rear glass -----------------------------------------
  // Windshield (slanted plane between hood and roof)
  const wsGroup = new THREE.Group();
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.2), M.glass);
  ws.rotation.y = Math.PI / 2;
  ws.rotation.x = -0.45;
  wsGroup.add(ws);
  wsGroup.position.set(0.55, 1.45, 0);
  car.add(wsGroup);
  parts.windshield = wsGroup;
  markPart(wsGroup, {
    id: 'windshield', name: 'Лобовое стекло', group: 'exterior',
    extractDir: new THREE.Vector3(0.4, 0.4, 0),
  });

  // Rear glass
  const rg = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.15), M.glass);
  rg.rotation.y = -Math.PI / 2;
  rg.rotation.x = 0.45;
  rg.position.set(-1.55, 1.45, 0);
  car.add(rg);

  // Side windows (left/right rectangles)
  for (let s = -1; s <= 1; s += 2) {
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.55), M.glass);
    sw.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    sw.position.set(-0.4, 1.45, s * (W / 2 - 0.02));
    car.add(sw);
  }

  // A/B/C pillars (thin verticals)
  const pillarMat = M.paint;
  const pillarPositions = [
    [0.6, -0.7], [0.6, 0.7],
    [-0.4, -0.74], [-0.4, 0.74],
    [-1.45, -0.7], [-1.45, 0.7],
  ];
  for (const [x, z] of pillarPositions) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.55, 0.07), pillarMat);
    p.position.set(x, 1.45, z); car.add(p);
  }

  // ---- HOOD (with hinge at rear edge) ----------------------------------
  // Hinge at x = 0.55 (just behind hood, in front of windshield)
  const hoodHinge = new THREE.Group();
  hoodHinge.position.set(0.55, 1.18, 0);
  const hoodMesh = new THREE.Mesh(new RoundedBoxGeometry(1.4, 0.05, W - 0.1, 3, 0.04), M.paint);
  hoodMesh.position.set(0.72, 0, 0); // extends forward from hinge
  hoodHinge.add(hoodMesh);
  // Hood scoop / character line
  const scoop = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.03, 0.4, 3, 0.02), M.paintDark);
  scoop.position.set(0.85, 0.04, 0); hoodHinge.add(scoop);
  car.add(hoodHinge);
  parts.hood = hoodHinge;
  markPart(hoodHinge, {
    id: 'hood', name: 'Капот', group: 'exterior',
    hinge: true, axis: 'z', restRot: 0, openRot: -1.15,
  });

  // ---- TRUNK lid -------------------------------------------------------
  const trunkHinge = new THREE.Group();
  trunkHinge.position.set(-1.5, 1.18, 0);
  const trunkLid = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.05, W - 0.1, 3, 0.04), M.paint);
  trunkLid.position.set(-0.45, 0, 0); trunkHinge.add(trunkLid);
  car.add(trunkHinge);
  parts.trunk = trunkHinge;
  markPart(trunkHinge, {
    id: 'trunk', name: 'Крышка багажника', group: 'exterior',
    hinge: true, axis: 'z', restRot: 0, openRot: 0.9,
  });

  // ---- DOORS (4, hinged at front edge) ---------------------------------
  const doors = [];
  for (let side = -1; side <= 1; side += 2) {
    for (let row = 0; row < 2; row++) {
      // row 0 = front door; row 1 = rear door
      const hingeX = row === 0 ? 0.45 : -0.55;
      const dh = new THREE.Group();
      dh.position.set(hingeX, 0.95, side * (W / 2 - 0.02));
      const doorW = row === 0 ? 0.92 : 0.88;
      const doorMesh = new THREE.Mesh(new RoundedBoxGeometry(doorW, 0.7, 0.04, 3, 0.02), M.paint);
      doorMesh.position.x = -doorW / 2 - 0.02;
      dh.add(doorMesh);
      // Door window above
      const dw = new THREE.Mesh(new THREE.PlaneGeometry(doorW * 0.85, 0.4), M.glass);
      dw.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      dw.position.set(-doorW / 2 - 0.02, 0.5, side > 0 ? 0.025 : -0.025);
      dh.add(dw);
      // Handle
      const handle = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.03, 0.03, 2, 0.01), M.chrome);
      handle.position.set(-doorW / 2 - 0.1, 0.2, side > 0 ? 0.03 : -0.03);
      dh.add(handle);
      car.add(dh);
      const id = `door_${row === 0 ? 'F' : 'R'}${side > 0 ? 'R' : 'L'}`;
      const name = `Дверь ${row === 0 ? 'передняя' : 'задняя'} ${side > 0 ? 'правая' : 'левая'}`;
      markPart(dh, {
        id, name, group: 'exterior',
        hinge: true, axis: 'y', restRot: 0,
        openRot: side > 0 ? -0.9 : 0.9, // outward
      });
      parts[id] = dh;
      doors.push(dh);
    }
  }

  // ---- WHEELS (4) + brake assemblies behind --------------------------
  const wheelPositions = [
    { x: wheelbase / 2, z: trackHalf, name: 'FR', label: 'передн. правое' },
    { x: wheelbase / 2, z: -trackHalf, name: 'FL', label: 'передн. левое' },
    { x: -wheelbase / 2, z: trackHalf, name: 'RR', label: 'задн. правое' },
    { x: -wheelbase / 2, z: -trackHalf, name: 'RL', label: 'задн. левое' },
  ];
  wheelPositions.forEach((wp) => {
    const wheelG = buildCarWheel(M);
    wheelG.position.set(wp.x, wheelY, wp.z);
    car.add(wheelG);
    parts[`wheel_${wp.name}`] = wheelG;
    markPart(wheelG, {
      id: `wheel_${wp.name}`, name: `Колесо ${wp.label}`, group: 'exterior',
      detailKey: 'wheel',
      extractDir: new THREE.Vector3(0, 0, wp.z > 0 ? 0.7 : -0.7),
    });
    // Brake disc behind wheel (visible through spokes)
    const brake = buildBrakeAssembly(M);
    brake.position.set(wp.x, wheelY, wp.z + (wp.z > 0 ? -0.08 : 0.08));
    car.add(brake);
    parts[`brake_${wp.name}`] = brake;
    markPart(brake, {
      id: `brake_${wp.name}`, name: `Тормоз ${wp.label}`, group: 'chassis',
      detailKey: 'brake',
      extractDir: new THREE.Vector3(0, 0.2, wp.z > 0 ? 0.5 : -0.5),
    });
  });

  // Wheel arches (cosmetic black trim)
  wheelPositions.forEach((wp) => {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 8, 24, Math.PI), M.trim);
    arch.position.set(wp.x, 0.78, wp.z);
    arch.rotation.y = wp.z > 0 ? 0 : Math.PI;
    arch.rotation.z = 0;
    arch.rotation.x = Math.PI / 2;
    car.add(arch);
  });

  // ---- FRONT GRILLE + BUMPER ------------------------------------------
  const grille = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.22, 0.95, 3, 0.02), M.trim);
  grille.position.set(L / 2 - 0.05, 0.7, 0); car.add(grille);
  for (let i = 0; i < 6; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.92), M.chrome);
    slat.position.set(L / 2 - 0.045, 0.6 + i * 0.04, 0); car.add(slat);
  }
  // Front bumper
  const frontBumper = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.32, W - 0.1, 4, 0.06), M.paint);
  frontBumper.position.set(L / 2 - 0.05, 0.5, 0); car.add(frontBumper);
  parts.bumperF = frontBumper;
  markPart(frontBumper, {
    id: 'bumperF', name: 'Бампер передний', group: 'exterior',
    extractDir: new THREE.Vector3(0.7, 0, 0),
  });
  // Lower air intake
  const airIn = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.12, W - 0.4, 3, 0.02), M.trim);
  airIn.position.set(L / 2 - 0.02, 0.35, 0); car.add(airIn);

  // Rear bumper
  const rearBumper = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.32, W - 0.1, 4, 0.06), M.paint);
  rearBumper.position.set(-L / 2 + 0.05, 0.5, 0); car.add(rearBumper);
  parts.bumperR = rearBumper;
  markPart(rearBumper, {
    id: 'bumperR', name: 'Бампер задний', group: 'exterior',
    extractDir: new THREE.Vector3(-0.7, 0, 0),
  });
  // Exhaust tip
  const exhTip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 16), M.chrome);
  exhTip.rotation.z = Math.PI / 2;
  exhTip.position.set(-L / 2 - 0.02, 0.35, -0.55); car.add(exhTip);

  // ---- HEADLIGHTS -----------------------------------------------------
  for (let s = -1; s <= 1; s += 2) {
    const hl = buildHeadlight(M);
    hl.position.set(L / 2 - 0.16, 0.85, s * 0.55);
    car.add(hl);
    parts[`headlight_${s > 0 ? 'R' : 'L'}`] = hl;
    markPart(hl, {
      id: `headlight_${s > 0 ? 'R' : 'L'}`,
      name: `Фара ${s > 0 ? 'правая' : 'левая'}`,
      group: 'exterior',
      extractDir: new THREE.Vector3(0.5, 0, 0),
    });
  }

  // ---- TAILLIGHTS ----------------------------------------------------
  for (let s = -1; s <= 1; s += 2) {
    const tl = buildTaillight(M);
    tl.position.set(-L / 2 + 0.1, 0.85, s * 0.6);
    car.add(tl);
    parts[`taillight_${s > 0 ? 'R' : 'L'}`] = tl;
    markPart(tl, {
      id: `taillight_${s > 0 ? 'R' : 'L'}`,
      name: `Задний фонарь ${s > 0 ? 'правый' : 'левый'}`,
      group: 'exterior',
      extractDir: new THREE.Vector3(-0.5, 0, 0),
    });
  }

  // ---- SIDE MIRRORS --------------------------------------------------
  for (let s = -1; s <= 1; s += 2) {
    const mg = new THREE.Group();
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.1), M.trim);
    arm.position.set(0, 0, s * 0.06); mg.add(arm);
    const mirror = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.1, 0.18, 3, 0.02), M.paint);
    mirror.position.set(0, 0, s * 0.18); mg.add(mirror);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.08), M.glass);
    face.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    face.position.set(-0.02, 0, s * 0.27); mg.add(face);
    mg.position.set(0.4, 1.3, s * (W / 2 + 0.02));
    car.add(mg);
    parts[`mirror_${s > 0 ? 'R' : 'L'}`] = mg;
    markPart(mg, {
      id: `mirror_${s > 0 ? 'R' : 'L'}`,
      name: `Зеркало ${s > 0 ? 'правое' : 'левое'}`,
      group: 'exterior',
      extractDir: new THREE.Vector3(0, 0, s > 0 ? 0.4 : -0.4),
    });
  }

  // ---- ENGINE BAY contents (hidden under hood) ------------------------
  // Bay floor (just visual, dark)
  const bayFloor = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.02, W - 0.2), M.trim);
  bayFloor.position.set(0.95, 0.95, 0); car.add(bayFloor);

  // Engine
  const { group: engineG, plugs } = buildBayEngine(M);
  engineG.position.set(0.9, 0.96, 0);
  car.add(engineG);
  parts.engine = engineG;
  markPart(engineG, {
    id: 'engine', name: 'Двигатель', group: 'bay',
    detailKey: 'engine',
    extractDir: new THREE.Vector3(0, 1.2, 0),
    revealsChildren: ['spark_1', 'spark_2', 'spark_3', 'spark_4'],
    requiresHoodOpen: true,
  });
  plugs.forEach((p, i) => {
    parts[`spark_${i + 1}`] = p;
    // Mark spark plugs as initially hidden (they need engine focus to interact)
    p.userData.part.hiddenUntilEngine = true;
  });

  // Battery
  const battG = buildBayBattery(M);
  battG.position.set(1.35, 0.96, 0.55);
  car.add(battG);
  parts.battery = battG;
  markPart(battG, {
    id: 'battery', name: 'Аккумулятор', group: 'bay',
    detailKey: 'battery',
    extractDir: new THREE.Vector3(0, 0.6, 0),
    requiresHoodOpen: true,
  });

  // Radiator (front of bay)
  const radG = buildBayRadiator(M);
  radG.position.set(1.65, 0.95, 0);
  car.add(radG);
  parts.radiator = radG;
  markPart(radG, {
    id: 'radiator', name: 'Радиатор', group: 'bay',
    detailKey: 'radiator',
    extractDir: new THREE.Vector3(0.6, 0.2, 0),
    requiresHoodOpen: true,
  });

  // Antenna shark fin on roof
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 8), M.trim);
  fin.rotation.x = Math.PI / 2;
  fin.rotation.z = 0.2;
  fin.position.set(-1.2, 1.78, 0); car.add(fin);

  // Door cut lines (decorative dark seams) — drawn as thin dark planes
  // (Skipped; visual seams from rounded boxes are enough)

  // ---- Shadow strategy: only larger structural parts cast shadows.
  // Tiny meshes (lug nuts, handles, ribs, bolts, grille slats, fan blades)
  // contribute almost nothing visually but multiply shadow-pass cost.
  car.traverse((c) => {
    if (!c.isMesh) return;
    const g = c.geometry;
    if (!g) return;
    g.computeBoundingSphere();
    const radius = g.boundingSphere?.radius ?? 0;
    // Transparent glass never casts shadow (looks wrong + expensive).
    const isGlass = c.material && c.material.transparent && c.material.transmission;
    // Heuristic: only cast shadow if the mesh has reasonable extent.
    c.castShadow = !isGlass && radius > 0.18;
    c.receiveShadow = false;
    c.frustumCulled = true;
  });

  // Record rest position for every clickable part. Rest rotation is
  // already provided per-part via `restRot` in markPart() metadata.
  Object.values(parts).forEach((p) => {
    if (p.userData.part) {
      p.userData.part.restPosition = p.position.clone();
    }
  });

  return { car, parts };
}
