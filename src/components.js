import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Fresh material factory — each component build gets its own materials
// so disposal doesn't cross-contaminate.
function mats() {
  return {
    steel: new THREE.MeshStandardMaterial({ color: 0xa8b0b9, metalness: 0.95, roughness: 0.32 }),
    polishedSteel: new THREE.MeshStandardMaterial({ color: 0xd4d8dd, metalness: 1.0, roughness: 0.12 }),
    alum: new THREE.MeshStandardMaterial({ color: 0xc6cad0, metalness: 0.85, roughness: 0.42 }),
    castIron: new THREE.MeshStandardMaterial({ color: 0x4d5158, metalness: 0.55, roughness: 0.78 }),
    darkCast: new THREE.MeshStandardMaterial({ color: 0x363a40, metalness: 0.5, roughness: 0.82 }),
    black: new THREE.MeshStandardMaterial({ color: 0x16191e, metalness: 0.4, roughness: 0.72 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x0c0d10, metalness: 0.05, roughness: 0.96 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xb05a2c, metalness: 0.9, roughness: 0.42 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc9a559, metalness: 0.85, roughness: 0.35 }),
    red: new THREE.MeshStandardMaterial({ color: 0xb22222, metalness: 0.45, roughness: 0.55 }),
    redCaliper: new THREE.MeshStandardMaterial({ color: 0xd62828, metalness: 0.55, roughness: 0.4 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xe8b923, metalness: 0.7, roughness: 0.45 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xe8eef5, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.55 }),
    ceramic: new THREE.MeshStandardMaterial({ color: 0xe6dccb, metalness: 0.1, roughness: 0.55 }),
    plastic: new THREE.MeshStandardMaterial({ color: 0x1a1d22, metalness: 0.2, roughness: 0.6 }),
    blue: new THREE.MeshStandardMaterial({ color: 0x1c4f8a, metalness: 0.5, roughness: 0.5 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xeef0f3, metalness: 1.0, roughness: 0.05 }),
    bronze: new THREE.MeshStandardMaterial({ color: 0x8b6f3a, metalness: 0.9, roughness: 0.4 }),
    oil: new THREE.MeshStandardMaterial({ color: 0x1a1408, metalness: 0.3, roughness: 0.4 }),
  };
}

// ---- Geometry helpers ----------------------------------------------------

function hexBolt(r = 0.05, h = 0.05, mat) {
  const g = new THREE.Group();
  const head = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6), mat);
  g.add(head);
  return g;
}

function circleOfBolts(parent, count, radius, y, mat, boltR = 0.04, boltH = 0.04, axis = 'y') {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const b = hexBolt(boltR, boltH, mat);
    if (axis === 'y') {
      b.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius);
    } else if (axis === 'x') {
      b.position.set(y, Math.cos(a) * radius, Math.sin(a) * radius);
      b.rotation.z = Math.PI / 2;
    } else {
      b.position.set(Math.cos(a) * radius, Math.sin(a) * radius, y);
      b.rotation.x = Math.PI / 2;
    }
    parent.add(b);
  }
}

function tube(points, radius, segments, mat) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, segments, radius, 16, false);
  return new THREE.Mesh(geo, mat);
}

function helix(radius, height, turns, wireRadius, segments, mat) {
  const points = [];
  const total = segments;
  for (let i = 0; i <= total; i++) {
    const t = i / total;
    const a = t * turns * Math.PI * 2;
    points.push(new THREE.Vector3(
      Math.cos(a) * radius,
      t * height,
      Math.sin(a) * radius,
    ));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, total, wireRadius, 12, false);
  return new THREE.Mesh(geo, mat);
}

// ---- ENGINE (inline-4) ---------------------------------------------------

function buildEngine() {
  const g = new THREE.Group();
  const M = mats();

  // Oil pan with flange
  const pan = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 0.95), M.castIron);
  pan.position.y = -0.05; g.add(pan);
  const panFlange = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.05, 1.05), M.castIron);
  panFlange.position.y = 0.2; g.add(panFlange);
  // Pan drain plug
  const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 6), M.steel);
  drain.position.set(0.8, -0.3, 0); g.add(drain);

  // Engine block
  const block = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 0.95), M.alum);
  block.position.y = 0.83; g.add(block);
  // Block ribs (side cooling)
  for (let i = 0; i < 5; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 0.04), M.alum);
    rib.position.set(-0.8 + i * 0.4, 0.85, 0.49); g.add(rib);
    const ribB = rib.clone(); ribB.position.z = -0.49; g.add(ribB);
  }

  // Cylinder head deck (thin plate gasket-like)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.06, 1.05), M.steel);
  deck.position.y = 1.43; g.add(deck);

  // Cylinder head
  const head = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.32, 1.02), M.alum);
  head.position.y = 1.62; g.add(head);

  // Valve cover (red, ribbed)
  const cover = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.28, 0.82, 4, 0.06), M.red);
  cover.position.y = 1.93; g.add(cover);
  // Cover ribs lengthwise
  for (let i = 0; i < 7; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.07, 0.8), M.red);
    rib.position.set(-0.9 + i * 0.3, 2.085, 0); g.add(rib);
  }
  // Branding ridge on cover
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 0.18), M.red);
  ridge.position.set(0, 2.105, 0); g.add(ridge);
  // Cover bolts
  for (let i = 0; i < 5; i++) {
    for (let s = -1; s <= 1; s += 2) {
      const b = hexBolt(0.035, 0.04, M.steel);
      b.position.set(-0.9 + i * 0.45, 2.09, s * 0.38); g.add(b);
    }
  }
  // Oil filler cap
  const filler = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 24), M.yellow);
  filler.position.set(-0.85, 2.13, 0); g.add(filler);
  const fillerTop = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.02, 24), M.yellow);
  fillerTop.position.set(-0.85, 2.18, 0); g.add(fillerTop);

  // Spark plug boots through head (4 cylinders)
  for (let i = 0; i < 4; i++) {
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.22, 16), M.black);
    boot.position.set(-0.75 + i * 0.5, 2.0, 0); g.add(boot);
    const wire = tube(
      [[-0.75 + i * 0.5, 2.12, 0], [-0.75 + i * 0.5, 2.32, 0.1], [-0.95, 2.4, 0.32]],
      0.022, 24, M.plastic,
    );
    g.add(wire);
  }

  // Intake manifold (rear, alum)
  const plenum = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.9, 24), M.alum);
  plenum.rotation.z = Math.PI / 2;
  plenum.position.set(0, 1.55, -0.75); g.add(plenum);
  // Plenum end caps
  const cap1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), M.alum);
  cap1.position.set(-0.95, 1.55, -0.75); g.add(cap1);
  const cap2 = cap1.clone(); cap2.position.x = 0.95; g.add(cap2);
  // Runners — curved tubes
  for (let i = 0; i < 4; i++) {
    const x = -0.75 + i * 0.5;
    const runner = tube(
      [[x, 1.55, -0.7], [x, 1.6, -0.45], [x, 1.7, -0.3], [x, 1.8, -0.15]],
      0.085, 24, M.alum,
    );
    g.add(runner);
  }
  // Throttle body
  const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.2, 20), M.alum);
  tb.rotation.x = Math.PI / 2;
  tb.position.set(0.95, 1.55, -0.95); g.add(tb);
  const tbInlet = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 20), M.black);
  tbInlet.rotation.x = Math.PI / 2;
  tbInlet.position.set(0.95, 1.55, -1.05); g.add(tbInlet);

  // Exhaust manifold (front, dark cast iron)
  for (let i = 0; i < 4; i++) {
    const x = -0.75 + i * 0.5;
    const exh = tube(
      [[x, 1.7, 0.15], [x, 1.6, 0.35], [x, 1.4, 0.55], [0.6, 1.2, 0.65], [0.95, 0.9, 0.65]],
      0.075, 32, M.darkCast,
    );
    g.add(exh);
  }
  const collector = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.3, 20), M.darkCast);
  collector.position.set(1.05, 0.7, 0.65); g.add(collector);

  // Front pulleys (right side)
  const pulleyMat = M.steel;
  const crankPulley = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 32), pulleyMat);
  crankPulley.rotation.z = Math.PI / 2;
  crankPulley.position.set(1.16, 0.35, 0); g.add(crankPulley);
  // Pulley grooves
  for (let i = -1; i <= 1; i++) {
    const groove = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.012, 8, 32), M.black);
    groove.position.set(1.16 + i * 0.025, 0.35, 0);
    groove.rotation.y = Math.PI / 2; g.add(groove);
  }
  // Aux pulley higher up
  const auxPulley = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 24), pulleyMat);
  auxPulley.rotation.z = Math.PI / 2;
  auxPulley.position.set(1.16, 1.25, 0.3); g.add(auxPulley);
  // Belt (a flattened torus segment via tube)
  const beltPts = [];
  for (let i = 0; i <= 64; i++) {
    const t = i / 64;
    const a = t * Math.PI * 2;
    // Approximate around two pulleys
    const cx = 0, cy = 0.5;
    beltPts.push(new THREE.Vector3(1.16, cy + Math.cos(a) * 0.55, Math.sin(a) * 0.2));
  }
  // Simpler: a single oval belt around crank pulley
  const beltGeo = new THREE.TorusGeometry(0.29, 0.018, 8, 48);
  const belt = new THREE.Mesh(beltGeo, M.rubber);
  belt.rotation.y = Math.PI / 2;
  belt.position.set(1.18, 0.35, 0); g.add(belt);

  // Engine mount brackets (left side)
  const mount = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.3, 0.4), M.castIron);
  mount.position.set(-1.18, 0.4, 0); g.add(mount);

  g.position.y = -0.1;
  return g;
}

// ---- PISTON + CONNECTING ROD --------------------------------------------

function buildPiston() {
  const g = new THREE.Group();
  const M = mats();

  // Piston body
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.55, 48), M.alum);
  piston.position.y = 1.55; g.add(piston);
  // Crown (dome-like top with valve reliefs)
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.04, 48), M.darkCast);
  crown.position.y = 1.85; g.add(crown);
  // Compression rings
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.452, 0.018, 8, 48), M.polishedSteel);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.74 - i * 0.06; g.add(ring);
  }
  // Skirt indentation lines
  for (let i = 0; i < 2; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.448, 0.005, 6, 48), M.darkCast);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.38 - i * 0.1; g.add(ring);
  }

  // Wrist pin
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.95, 24), M.polishedSteel);
  pin.rotation.z = Math.PI / 2;
  pin.position.y = 1.5; g.add(pin);

  // Connecting rod
  const rodShaft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.22), M.steel);
  rodShaft.position.y = 0.95; g.add(rodShaft);
  // I-beam profile — center recess
  const recess = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.85, 0.1), M.darkCast);
  recess.position.set(0, 0.95, 0.07); g.add(recess);
  const recess2 = recess.clone(); recess2.position.z = -0.07; g.add(recess2);

  // Small end (around pin)
  const smallEnd = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.06, 14, 32), M.steel);
  smallEnd.rotation.y = Math.PI / 2;
  smallEnd.position.y = 1.5; g.add(smallEnd);

  // Big end (split with cap and bolts)
  const bigEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.32, 32), M.steel);
  bigEnd.rotation.z = Math.PI / 2;
  bigEnd.position.y = 0.45; g.add(bigEnd);
  // Cap line
  const capLine = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.015, 0.34), M.black);
  capLine.position.y = 0.43; g.add(capLine);
  // Big-end bolts
  const b1 = hexBolt(0.05, 0.08, M.polishedSteel);
  b1.position.set(0, 0.25, 0.2); g.add(b1);
  const b2 = hexBolt(0.05, 0.08, M.polishedSteel);
  b2.position.set(0, 0.25, -0.2); g.add(b2);

  // Crankshaft journal (decorative)
  const journal = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.7, 32), M.polishedSteel);
  journal.rotation.z = Math.PI / 2;
  journal.position.y = 0.45; g.add(journal);

  g.position.y = -0.5;
  return g;
}

// ---- CRANKSHAFT ----------------------------------------------------------

function buildCrankshaft() {
  const g = new THREE.Group();
  const M = mats();

  const length = 3.0;
  const mainJournalR = 0.16;
  const rodJournalR = 0.14;
  const webH = 0.55;
  const webT = 0.16;

  // Main bearing journals
  const mainPositions = [-1.4, -0.6, 0.2, 1.0, 1.6];
  mainPositions.forEach(x => {
    const j = new THREE.Mesh(new THREE.CylinderGeometry(mainJournalR, mainJournalR, 0.22, 32), M.polishedSteel);
    j.rotation.z = Math.PI / 2;
    j.position.x = x;
    g.add(j);
  });

  // Crank webs (counterweights) and rod journals — for 4 throws at 180° intervals
  const throws = [
    { x: -1.0, angle: 0 },
    { x: -0.2, angle: Math.PI },
    { x: 0.6, angle: Math.PI },
    { x: 1.3, angle: 0 },
  ];
  throws.forEach(t => {
    const offY = Math.cos(t.angle) * 0.22;
    const offZ = Math.sin(t.angle) * 0.22;
    // Rod journal
    const rj = new THREE.Mesh(new THREE.CylinderGeometry(rodJournalR, rodJournalR, 0.28, 32), M.polishedSteel);
    rj.rotation.z = Math.PI / 2;
    rj.position.set(t.x, offY, offZ);
    g.add(rj);
    // Two counterweights flanking the rod journal
    for (let s = -1; s <= 1; s += 2) {
      const webShape = new THREE.Shape();
      webShape.moveTo(-0.32, -0.05);
      webShape.lineTo(0.32, -0.05);
      webShape.absarc(0, 0, 0.32, 0, Math.PI, false);
      webShape.lineTo(-0.32, -0.05);
      const webGeo = new THREE.ExtrudeGeometry(webShape, { depth: webT, bevelEnabled: false });
      const web = new THREE.Mesh(webGeo, M.steel);
      web.rotation.y = Math.PI / 2;
      web.position.set(t.x + s * 0.2, 0, 0);
      // Rotate web to align with throw angle
      web.rotation.x = t.angle;
      g.add(web);
    }
  });

  // Flywheel flange (rear)
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 32), M.steel);
  flange.rotation.z = Math.PI / 2;
  flange.position.x = 1.85; g.add(flange);
  // Flange bolts
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const b = hexBolt(0.04, 0.04, M.darkCast);
    b.position.set(1.91, Math.cos(a) * 0.26, Math.sin(a) * 0.26);
    b.rotation.z = Math.PI / 2;
    g.add(b);
  }

  // Front (pulley) snout
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.4, 24), M.polishedSteel);
  snout.rotation.z = Math.PI / 2;
  snout.position.x = -1.85; g.add(snout);
  const snoutKey = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.03), M.darkCast);
  snoutKey.position.set(-1.95, 0.07, 0); g.add(snoutKey);

  g.rotation.y = -0.2;
  g.position.y = 0.6;
  return g;
}

// ---- SPARK PLUG ----------------------------------------------------------

function buildSparkPlug() {
  const g = new THREE.Group();
  const M = mats();

  // Terminal nut
  const terminal = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 16), M.polishedSteel);
  terminal.position.y = 2.05; g.add(terminal);
  // Top stud
  const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 16), M.polishedSteel);
  stud.position.y = 1.94; g.add(stud);

  // Ceramic insulator (ribbed) — tall
  const ceramicTop = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.1, 32), M.ceramic);
  ceramicTop.position.y = 1.32; g.add(ceramicTop);
  // Ribs (visual)
  for (let i = 0; i < 4; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 12, 32), M.ceramic);
    rib.rotation.x = Math.PI / 2;
    rib.position.y = 1.5 - i * 0.18; g.add(rib);
  }
  // Insulator nose taper
  const taper = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.18, 32), M.ceramic);
  taper.position.y = 0.68; g.add(taper);

  // Hex (wrench section) — steel
  const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.22, 6), M.steel);
  hex.position.y = 0.48; g.add(hex);
  // Gasket / sealing washer
  const washer = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.018, 8, 32), M.copper);
  washer.rotation.x = Math.PI / 2;
  washer.position.y = 0.35; g.add(washer);

  // Threaded shell
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.4, 24), M.steel);
  thread.position.y = 0.14; g.add(thread);
  // Thread spiral (visual)
  const spiral = helix(0.16, 0.36, 8, 0.012, 200, M.polishedSteel);
  spiral.position.y = -0.04; g.add(spiral);

  // Insulator tip protruding
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 16), M.ceramic);
  tip.position.y = -0.12; g.add(tip);
  // Center electrode
  const center = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 12), M.polishedSteel);
  center.position.y = -0.16; g.add(center);
  // Ground electrode (L-shaped)
  const gv = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.16, 0.045), M.polishedSteel);
  gv.position.set(0.08, -0.16, 0); g.add(gv);
  const gh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.025, 0.045), M.polishedSteel);
  gh.position.set(0.02, -0.24, 0); g.add(gh);

  g.position.y = -0.4;
  return g;
}

// ---- TURBOCHARGER --------------------------------------------------------

function buildTurbo() {
  const g = new THREE.Group();
  const M = mats();

  // Center cartridge (CHRA)
  const chra = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.6, 32), M.alum);
  chra.rotation.z = Math.PI / 2;
  chra.position.set(0, 0.5, 0); g.add(chra);
  // Oil feed port (top)
  const oilFeed = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.18, 16), M.steel);
  oilFeed.position.set(0, 0.82, 0); g.add(oilFeed);
  // Oil return (bottom)
  const oilRet = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 16), M.steel);
  oilRet.position.set(0, 0.2, 0); g.add(oilRet);

  // Turbine housing (exhaust, dark cast iron, snail)
  const turbHousing = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.32, 16, 48), M.darkCast);
  turbHousing.position.set(-0.7, 0.5, 0);
  turbHousing.rotation.y = Math.PI / 2;
  g.add(turbHousing);
  // Turbine center hub
  const turbHub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.34, 32), M.darkCast);
  turbHub.rotation.z = Math.PI / 2;
  turbHub.position.set(-0.7, 0.5, 0); g.add(turbHub);
  // Exhaust inlet flange
  const exhFlange = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.45), M.darkCast);
  exhFlange.position.set(-0.7, 1.0, 0); g.add(exhFlange);
  // Exhaust outlet
  const exhOut = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.2, 24), M.darkCast);
  exhOut.position.set(-0.95, 0.5, 0);
  exhOut.rotation.z = Math.PI / 2; g.add(exhOut);

  // Turbine wheel (visible from outlet) — bladed
  const turbWheel = makeImpeller(0.16, 0.04, 9, M.polishedSteel);
  turbWheel.position.set(-0.62, 0.5, 0);
  turbWheel.rotation.z = Math.PI / 2;
  g.add(turbWheel);

  // Compressor housing (intake, alum, snail)
  const compHousing = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.32, 16, 48), M.alum);
  compHousing.position.set(0.7, 0.5, 0);
  compHousing.rotation.y = Math.PI / 2;
  g.add(compHousing);
  const compHub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 32), M.alum);
  compHub.rotation.z = Math.PI / 2;
  compHub.position.set(0.7, 0.5, 0); g.add(compHub);
  // Compressor inlet (round opening on side)
  const compInlet = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 32), M.alum);
  compInlet.position.set(0.92, 0.5, 0);
  compInlet.rotation.z = Math.PI / 2; g.add(compInlet);
  // Compressor outlet
  const compOutlet = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.25, 24), M.alum);
  compOutlet.position.set(0.7, 1.05, 0); g.add(compOutlet);

  // Compressor wheel (visible from inlet) — bladed
  const compWheel = makeImpeller(0.18, 0.05, 7, M.chrome);
  compWheel.position.set(0.85, 0.5, 0);
  compWheel.rotation.z = -Math.PI / 2;
  g.add(compWheel);

  // V-band clamps
  const vband1 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 8, 32), M.steel);
  vband1.position.set(-0.31, 0.5, 0);
  vband1.rotation.y = Math.PI / 2; g.add(vband1);
  const vband2 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 8, 32), M.steel);
  vband2.position.set(0.31, 0.5, 0);
  vband2.rotation.y = Math.PI / 2; g.add(vband2);

  // Wastegate actuator
  const wgCan = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.22, 24), M.black);
  wgCan.position.set(-0.4, 1.15, 0.35);
  wgCan.rotation.z = Math.PI / 6; g.add(wgCan);
  const wgRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 12), M.polishedSteel);
  wgRod.position.set(-0.5, 0.95, 0.35);
  wgRod.rotation.z = Math.PI / 6; g.add(wgRod);

  return g;
}

function makeImpeller(radius, height, blades, mat) {
  const g = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.4, height * 2, 16), mat);
  g.add(hub);
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(radius, 0.015, height * 1.6), mat);
    blade.position.set(Math.cos(a) * radius * 0.6, 0, Math.sin(a) * radius * 0.6);
    blade.rotation.y = a;
    blade.rotation.x = 0.6; // pitch
    g.add(blade);
  }
  return g;
}

// ---- BRAKE DISC + CALIPER ------------------------------------------------

function buildBrake() {
  const g = new THREE.Group();
  const M = mats();

  // Vented disc — two plates with vanes between
  const discR = 1.1, discT = 0.06, vaneH = 0.1;
  const front = new THREE.Mesh(new THREE.CylinderGeometry(discR, discR, discT, 64), M.steel);
  front.position.y = 0.5 + vaneH / 2 + discT / 2; g.add(front);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(discR, discR, discT, 64), M.steel);
  back.position.y = 0.5 - vaneH / 2 - discT / 2; g.add(back);
  // Vanes
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const vane = new THREE.Mesh(new THREE.BoxGeometry(0.6, vaneH, 0.04), M.darkCast);
    vane.position.set(Math.cos(a) * 0.65, 0.5, Math.sin(a) * 0.65);
    vane.rotation.y = a + Math.PI / 2;
    g.add(vane);
  }
  // Hat (center hub area)
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.18, 32), M.steel);
  hat.position.y = 0.6; g.add(hat);
  // Center bore
  const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.22, 24), M.darkCast);
  bore.position.y = 0.6; g.add(bore);
  // Wheel studs (5)
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.16, 12), M.polishedSteel);
    stud.position.set(Math.cos(a) * 0.26, 0.72, Math.sin(a) * 0.26);
    g.add(stud);
  }
  // Drilling holes (cosmetic)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 12), M.darkCast);
    hole.position.set(Math.cos(a) * 0.85, 0.5, Math.sin(a) * 0.85);
    g.add(hole);
  }
  // Disc surface wear ring (slot)
  const slot1 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.005, 6, 96), M.darkCast);
  slot1.rotation.x = Math.PI / 2;
  slot1.position.y = 0.5 + vaneH / 2 + discT + 0.001; g.add(slot1);

  // Caliper bracket + body (red)
  const caliperBody = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.7, 0.6, 4, 0.06), M.redCaliper);
  caliperBody.position.set(0, 1.0, 0); g.add(caliperBody);
  // Caliper "bridge" wraps around disc
  const bridge = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.35, 0.7, 4, 0.05), M.redCaliper);
  bridge.position.set(0, 0.8, 0); g.add(bridge);
  // Pistons inside (two visible cylinders)
  for (let s = -1; s <= 1; s += 2) {
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.18, 24), M.polishedSteel);
    piston.position.set(0, 0.6, s * 0.18);
    g.add(piston);
  }
  // Brake pads
  for (let s = -1; s <= 1; s += 2) {
    const backing = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.32, 0.04), M.steel);
    backing.position.set(0, 0.5, s * 0.1);
    g.add(backing);
    const friction = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.3, 0.025), M.darkCast);
    friction.position.set(0, 0.5, s * 0.08);
    g.add(friction);
  }
  // Brake line
  const line = tube(
    [[-0.15, 1.3, 0], [-0.35, 1.5, 0.1], [-0.45, 1.8, 0.2]],
    0.025, 24, M.rubber,
  );
  g.add(line);
  // Bleed nipple
  const bleed = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 8), M.brass);
  bleed.position.set(0.2, 1.32, 0); g.add(bleed);
  // Caliper bracket bolts
  for (let s = -1; s <= 1; s += 2) {
    const b = hexBolt(0.06, 0.08, M.darkCast);
    b.position.set(0.22, 1.0, s * 0.34);
    g.add(b);
  }

  g.rotation.y = 0.25;
  return g;
}

// ---- MACPHERSON STRUT (suspension) --------------------------------------

function buildStrut() {
  const g = new THREE.Group();
  const M = mats();

  // Top mount plate
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 24), M.steel);
  top.position.y = 2.4; g.add(top);
  // Top mount studs
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 8), M.polishedSteel);
    s.position.set(Math.cos(a) * 0.24, 2.49, Math.sin(a) * 0.24);
    g.add(s);
  }
  // Bump stop / piston rod
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 24), M.polishedSteel);
  rod.position.y = 1.85; g.add(rod);

  // Coil spring
  const spring = helix(0.34, 1.1, 7, 0.05, 240, M.steel);
  spring.position.y = 0.85; g.add(spring);
  // Top spring perch
  const perchTop = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 12, 32), M.steel);
  perchTop.rotation.x = Math.PI / 2;
  perchTop.position.y = 1.95; g.add(perchTop);
  // Top spring isolator
  const isoTop = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 32), M.rubber);
  isoTop.position.y = 2.0; g.add(isoTop);

  // Shock body (alum/steel can)
  const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.2, 32), M.steel);
  shock.position.y = 0.85; g.add(shock);
  // Lower perch (welded ring on shock body)
  const perchBot = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 12, 32), M.steel);
  perchBot.rotation.x = Math.PI / 2;
  perchBot.position.y = 0.85; g.add(perchBot);
  // Bottom isolator
  const isoBot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 32), M.rubber);
  isoBot.position.y = 0.32; g.add(isoBot);
  // Steering knuckle bracket
  const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.5, 0.2), M.castIron);
  knuckle.position.set(0, 0.1, 0); g.add(knuckle);
  // Knuckle bolts
  for (let i = -1; i <= 1; i += 2) {
    const b = hexBolt(0.05, 0.08, M.darkCast);
    b.position.set(0, 0.05 + (i * 0.13), 0.12);
    g.add(b);
  }

  // Sticker (sponsor strip) on shock body
  const sticker = new THREE.Mesh(new THREE.CylinderGeometry(0.161, 0.161, 0.18, 32, 1, true), M.yellow);
  sticker.position.y = 1.15; g.add(sticker);

  g.position.y = -0.5;
  return g;
}

// ---- WHEEL + TIRE --------------------------------------------------------

function buildWheel() {
  const g = new THREE.Group();
  const M = mats();

  const tireR = 1.15, tireT = 0.4, rimR = 0.85;

  // Tire body (torus + cylinder for tread)
  const tireOuter = new THREE.Mesh(new THREE.CylinderGeometry(tireR, tireR, tireT, 64), M.rubber);
  tireOuter.rotation.z = Math.PI / 2;
  g.add(tireOuter);
  // Sidewall bevel (slightly narrower at the rim)
  const sideL = new THREE.Mesh(new THREE.CylinderGeometry(tireR * 0.99, rimR + 0.02, 0.04, 64), M.rubber);
  sideL.rotation.z = Math.PI / 2;
  sideL.position.x = tireT / 2 - 0.02; g.add(sideL);
  const sideR = sideL.clone(); sideR.position.x = -tireT / 2 + 0.02; g.add(sideR);

  // Tread blocks (slightly raised)
  const treadCount = 40;
  for (let i = 0; i < treadCount; i++) {
    const a = (i / treadCount) * Math.PI * 2;
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.18), M.rubber);
    block.position.set(0, Math.cos(a) * (tireR + 0.01), Math.sin(a) * (tireR + 0.01));
    block.rotation.x = a;
    g.add(block);
    if (i % 2 === 0) {
      const sipe = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.005, 0.012), M.darkCast);
      sipe.position.set(0, Math.cos(a) * (tireR + 0.035), Math.sin(a) * (tireR + 0.035));
      sipe.rotation.x = a;
      g.add(sipe);
    }
  }
  // Sidewall lettering ring
  const letterRing = new THREE.Mesh(new THREE.TorusGeometry(rimR + 0.15, 0.005, 8, 64), M.castIron);
  letterRing.rotation.y = Math.PI / 2;
  letterRing.position.x = tireT / 2 - 0.005; g.add(letterRing);

  // Rim — alloy
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(rimR, rimR, tireT - 0.05, 64), M.alum);
  rim.rotation.z = Math.PI / 2;
  g.add(rim);
  // Rim outer bead lip
  const lipL = new THREE.Mesh(new THREE.TorusGeometry(rimR + 0.02, 0.025, 12, 64), M.polishedSteel);
  lipL.rotation.y = Math.PI / 2;
  lipL.position.x = tireT / 2 - 0.04; g.add(lipL);
  const lipR = lipL.clone(); lipR.position.x = -tireT / 2 + 0.04; g.add(lipR);

  // Spokes (5-spoke star)
  const spokes = 5;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.1, rimR * 1.5, 0.16), M.alum);
    spoke.position.set(0, Math.cos(a) * 0.4, Math.sin(a) * 0.4);
    spoke.rotation.x = a;
    g.add(spoke);
    // Spoke bevel (decorative inset)
    const inset = new THREE.Mesh(new THREE.BoxGeometry(0.105, rimR * 1.2, 0.08), M.darkCast);
    inset.position.set(0, Math.cos(a) * 0.4, Math.sin(a) * 0.4);
    inset.rotation.x = a;
    g.add(inset);
  }
  // Center cap
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, tireT - 0.04, 32), M.alum);
  cap.rotation.z = Math.PI / 2;
  g.add(cap);
  const logo = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, tireT - 0.02, 32), M.black);
  logo.rotation.z = Math.PI / 2;
  g.add(logo);
  // Lug nuts (5)
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 5;
    const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 6), M.chrome);
    lug.rotation.z = Math.PI / 2;
    lug.position.set(tireT / 2 - 0.05, Math.cos(a) * 0.3, Math.sin(a) * 0.3);
    g.add(lug);
  }
  // Valve stem
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1, 12), M.rubber);
  valve.position.set(tireT / 2 - 0.02, rimR + 0.05, 0);
  g.add(valve);

  g.position.y = 0.5;
  return g;
}

// ---- ALTERNATOR ----------------------------------------------------------

function buildAlternator() {
  const g = new THREE.Group();
  const M = mats();

  // Front housing (alum casting with cooling vents)
  const front = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 32), M.alum);
  front.rotation.z = Math.PI / 2;
  front.position.x = 0.6; g.add(front);
  // Vents on front
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.06), M.black);
    vent.position.set(0.78, Math.cos(a) * 0.38, Math.sin(a) * 0.38);
    vent.rotation.x = a; g.add(vent);
  }
  // Rear housing
  const rear = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 32), M.alum);
  rear.rotation.z = Math.PI / 2;
  rear.position.x = -0.6; g.add(rear);
  // Vents rear
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.06), M.black);
    vent.position.set(-0.78, Math.cos(a) * 0.38, Math.sin(a) * 0.38);
    vent.rotation.x = a; g.add(vent);
  }
  // Stator (center, dark with visible laminations as fins)
  const stator = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.45, 32), M.darkCast);
  stator.rotation.z = Math.PI / 2; g.add(stator);
  // Lamination lines
  for (let i = 0; i < 24; i++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.005, 0.005), M.polishedSteel);
    line.position.set(0, 0.51 * Math.cos((i / 24) * Math.PI * 2), 0.51 * Math.sin((i / 24) * Math.PI * 2));
    line.rotation.x = (i / 24) * Math.PI * 2; g.add(line);
  }
  // Tie-rod bolts
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 12), M.steel);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, Math.cos(a) * 0.48, Math.sin(a) * 0.48);
    g.add(rod);
  }

  // Pulley
  const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 32), M.darkCast);
  pulley.rotation.z = Math.PI / 2;
  pulley.position.x = 0.85; g.add(pulley);
  for (let i = -1; i <= 1; i++) {
    const groove = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.012, 8, 32), M.black);
    groove.position.set(0.85 + i * 0.025, 0, 0);
    groove.rotation.y = Math.PI / 2; g.add(groove);
  }
  // Cooling fan behind pulley (visible blades)
  const fan = makeImpeller(0.2, 0.04, 11, M.darkCast);
  fan.position.x = 0.77;
  fan.rotation.z = Math.PI / 2; g.add(fan);

  // Mounting ear (long bolt-through)
  const ear = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.12), M.alum);
  ear.position.set(-0.1, -0.62, 0); g.add(ear);
  const earHole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 16), M.darkCast);
  earHole.position.set(-0.3, -0.62, 0); g.add(earHole);
  // Adjuster ear top
  const earTop = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 0.1), M.alum);
  earTop.position.set(-0.6, 0.7, 0); g.add(earTop);

  // B+ terminal
  const bplus = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 12), M.copper);
  bplus.position.set(-0.78, 0.4, 0.3); g.add(bplus);
  const bplusCap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 12), M.red);
  bplusCap.position.set(-0.78, 0.47, 0.3); g.add(bplusCap);

  // Plug connector
  const plug = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.1, 0.14, 3, 0.02), M.black);
  plug.position.set(-0.78, 0.1, 0.42); g.add(plug);

  g.position.y = 0.5;
  return g;
}

// ---- RADIATOR ------------------------------------------------------------

function buildRadiator() {
  const g = new THREE.Group();
  const M = mats();

  // Side tanks (plastic, black)
  const leftTank = new THREE.Mesh(new RoundedBoxGeometry(0.18, 2.0, 0.45, 4, 0.04), M.plastic);
  leftTank.position.set(-1.4, 1.0, 0); g.add(leftTank);
  const rightTank = leftTank.clone(); rightTank.position.x = 1.4; g.add(rightTank);

  // Tank clinching strip
  for (let s = -1; s <= 1; s += 2) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.0, 0.46), M.alum);
    strip.position.set(s * 1.31, 1.0, 0); g.add(strip);
  }

  // Core — many fine vertical tubes and horizontal fins
  // Tubes (a few representative dark verticals)
  const tubesCount = 28;
  for (let i = 0; i < tubesCount; i++) {
    const x = -1.28 + (i / (tubesCount - 1)) * 2.56;
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.92, 0.12), M.darkCast);
    t.position.set(x, 1.0, 0); g.add(t);
  }
  // Fins (corrugated horizontal sheets)
  const finCount = 40;
  for (let i = 0; i < finCount; i++) {
    const y = 0.07 + (i / (finCount - 1)) * 1.86;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.008, 0.35), M.alum);
    fin.position.set(0, y, 0); g.add(fin);
  }

  // Top inlet hose neck
  const inlet = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.18, 24), M.plastic);
  inlet.rotation.z = Math.PI / 2;
  inlet.position.set(-1.55, 1.7, 0); g.add(inlet);
  // Inlet hose
  const hose = tube(
    [[-1.55, 1.7, 0], [-1.85, 1.7, 0.2], [-2.0, 1.9, 0.4]],
    0.11, 24, M.rubber,
  );
  g.add(hose);
  // Outlet
  const outlet = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.18, 24), M.plastic);
  outlet.rotation.z = Math.PI / 2;
  outlet.position.set(1.55, 0.25, 0); g.add(outlet);

  // Filler neck + cap
  const fillerN = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 24), M.plastic);
  fillerN.position.set(-1.1, 2.08, 0); g.add(fillerN);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 24), M.alum);
  cap.position.set(-1.1, 2.17, 0); g.add(cap);

  // Cooling fan in shroud (rear)
  const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.14, 32), M.plastic);
  shroud.rotation.x = Math.PI / 2;
  shroud.position.set(0.2, 1.0, -0.3); g.add(shroud);
  const shroudHole = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.16, 32), M.darkCast);
  shroudHole.rotation.x = Math.PI / 2;
  shroudHole.position.set(0.2, 1.0, -0.3); g.add(shroudHole);
  // Fan blades
  const fan = new THREE.Group();
  fan.position.set(0.2, 1.0, -0.3);
  fan.rotation.x = Math.PI / 2;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 16), M.black);
  fan.add(hub);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.02, 0.16), M.black);
    blade.position.set(Math.cos(a) * 0.33, 0, Math.sin(a) * 0.33);
    blade.rotation.y = a;
    blade.rotation.x = 0.4;
    fan.add(blade);
  }
  g.add(fan);

  g.position.y = -0.5;
  return g;
}

// ---- BATTERY -------------------------------------------------------------

function buildBattery() {
  const g = new THREE.Group();
  const M = mats();

  // Case
  const body = new THREE.Mesh(new RoundedBoxGeometry(2.0, 1.5, 1.0, 4, 0.04), M.black);
  body.position.y = 0.75; g.add(body);
  // Lid (slightly lighter shade — same matte plastic)
  const lid = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.12, 1.0, 4, 0.04), M.plastic);
  lid.position.y = 1.55; g.add(lid);
  // Vent caps row
  for (let i = 0; i < 6; i++) {
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 16), M.plastic);
    v.position.set(-0.85 + i * 0.34, 1.62, 0); g.add(v);
  }
  // Top label area (lighter rectangle)
  const label = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.005, 0.7), M.alum);
  label.position.y = 1.615; g.add(label);
  // Terminals
  const posTerm = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.16, 24), M.polishedSteel);
  posTerm.position.set(-0.78, 1.7, 0.38); g.add(posTerm);
  const posCap = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.06, 0.22, 3, 0.02), M.red);
  posCap.position.set(-0.78, 1.81, 0.38); g.add(posCap);
  const negTerm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.14, 24), M.polishedSteel);
  negTerm.position.set(0.78, 1.7, 0.38); g.add(negTerm);
  const negCap = new RoundedBoxGeometry(0.2, 0.06, 0.2, 3, 0.02);
  const negCapMesh = new THREE.Mesh(negCap, M.black);
  negCapMesh.position.set(0.78, 1.81, 0.38); g.add(negCapMesh);
  // Polarity markings (small embossed strips)
  const plus = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.005, 0.025), M.alum);
  plus.position.set(-0.78, 1.625, 0.6); g.add(plus);
  const plusV = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.005, 0.13), M.alum);
  plusV.position.set(-0.78, 1.625, 0.6); g.add(plusV);
  const minus = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.005, 0.025), M.alum);
  minus.position.set(0.78, 1.625, 0.6); g.add(minus);
  // Carry handle (recessed plastic strap)
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 24, Math.PI), M.plastic);
  handle.rotation.x = Math.PI / 2;
  handle.position.set(0, 1.65, -0.3); g.add(handle);

  return g;
}

// ---- GEARBOX (manual transmission) --------------------------------------

function buildGearbox() {
  const g = new THREE.Group();
  const M = mats();

  // Bellhousing (large cone-like front)
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.65, 0.7, 32), M.alum);
  bell.rotation.z = Math.PI / 2;
  bell.position.x = -1.2; g.add(bell);
  // Bellhousing flange bolts
  circleOfBolts(g, 12, 0.85, -1.55, M.darkCast, 0.04, 0.04, 'x');

  // Main case
  const mainCase = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.8, 0.8, 3, 0.06), M.alum);
  mainCase.position.x = -0.05; g.add(mainCase);
  // Cooling ribs
  for (let i = 0; i < 7; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.7, 0.81), M.alum);
    rib.position.set(-0.75 + i * 0.2, 0, 0); g.add(rib);
  }

  // Rear extension housing (tail)
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.7, 24), M.alum);
  tail.rotation.z = Math.PI / 2;
  tail.position.x = 1.1; g.add(tail);
  // Output shaft / yoke
  const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.4, 24), M.polishedSteel);
  yoke.rotation.z = Math.PI / 2;
  yoke.position.x = 1.6; g.add(yoke);
  // U-joint ears
  for (let s = -1; s <= 1; s += 2) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.22), M.steel);
    ear.position.set(1.78, 0, s * 0.13); g.add(ear);
  }

  // Shift tower (top)
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.3, 24), M.alum);
  tower.position.set(-0.05, 0.5, 0); g.add(tower);
  const shifterCup = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), M.darkCast);
  shifterCup.position.set(-0.05, 0.62, 0); g.add(shifterCup);
  // Shift lever
  const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 12), M.polishedSteel);
  lever.position.set(-0.05, 0.95, 0);
  lever.rotation.z = 0.15; g.add(lever);
  // Knob
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), M.black);
  knob.position.set(0.04, 1.3, 0); g.add(knob);

  // Input shaft poking out of bellhousing
  const inputShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 16), M.polishedSteel);
  inputShaft.rotation.z = Math.PI / 2;
  inputShaft.position.x = -1.65; g.add(inputShaft);
  // Splines visual
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const spline = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.012, 0.012), M.polishedSteel);
    spline.position.set(-1.65, Math.cos(a) * 0.072, Math.sin(a) * 0.072);
    spline.rotation.x = a;
    g.add(spline);
  }

  // Reverse light switch (cylindrical lump)
  const swt = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 16), M.darkCast);
  swt.position.set(0.4, 0, 0.42); g.add(swt);
  // Backup wires
  const wires = tube([[0.4, 0.06, 0.45], [0.5, 0.2, 0.55], [0.7, 0.4, 0.6]], 0.018, 16, M.plastic);
  g.add(wires);

  // Drain / fill plugs
  const drain = hexBolt(0.06, 0.05, M.darkCast);
  drain.position.set(0.2, -0.42, 0); g.add(drain);
  const fill = hexBolt(0.06, 0.05, M.darkCast);
  fill.position.set(0.6, 0.42, 0); g.add(fill);

  // Mount bracket on top
  const mount = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.5), M.castIron);
  mount.position.set(0.6, 0.45, 0); g.add(mount);

  g.position.y = 0.4;
  return g;
}

// ---- CLUTCH --------------------------------------------------------------

function buildClutch() {
  const g = new THREE.Group();
  const M = mats();

  // Flywheel
  const flywheel = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.12, 64), M.darkCast);
  flywheel.position.y = 0; g.add(flywheel);
  // Ring gear (starter ring) — outer toothed band
  const ringGear = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.14, 96), M.steel);
  g.add(ringGear);
  // Gear teeth (visual)
  const teeth = 80;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.06), M.steel);
    tooth.position.set(Math.cos(a) * 1.2, 0, Math.sin(a) * 1.2);
    tooth.rotation.y = a;
    g.add(tooth);
  }
  // Mounting bolt holes (visual bolts at center)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const b = hexBolt(0.05, 0.06, M.polishedSteel);
    b.position.set(Math.cos(a) * 0.22, 0.08, Math.sin(a) * 0.22);
    g.add(b);
  }

  // Clutch disc (separated upward for view)
  const discY = 0.4;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.03, 64), M.darkCast);
  disc.position.y = discY; g.add(disc);
  // Friction surface ring
  const friction = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.04, 12, 64), M.castIron);
  friction.rotation.x = Math.PI / 2;
  friction.position.y = discY + 0.02; g.add(friction);
  // Hub with splines
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 24), M.polishedSteel);
  hub.position.y = discY; g.add(hub);
  // Damper springs (visible)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spring = helix(0.05, 0.18, 5, 0.012, 60, M.polishedSteel);
    spring.position.set(Math.cos(a) * 0.3, discY - 0.09, Math.sin(a) * 0.3);
    spring.rotation.x = Math.PI / 2;
    spring.rotation.z = a;
    g.add(spring);
  }
  // Rivets on friction face
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 8), M.polishedSteel);
    r.position.set(Math.cos(a) * 0.55, discY + 0.04, Math.sin(a) * 0.55);
    g.add(r);
  }

  // Pressure plate assembly (top)
  const ppY = 0.85;
  const cover = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.18, 64), M.steel);
  cover.position.y = ppY; g.add(cover);
  // Diaphragm spring (fingers)
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const finger = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.08), M.polishedSteel);
    finger.position.set(Math.cos(a) * 0.35, ppY + 0.1, Math.sin(a) * 0.35);
    finger.rotation.y = a;
    finger.rotation.z = -0.35;
    g.add(finger);
  }
  // Center release bearing area
  const releaseRing = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.04, 12, 32), M.polishedSteel);
  releaseRing.rotation.x = Math.PI / 2;
  releaseRing.position.y = ppY + 0.18; g.add(releaseRing);
  // Cover bolts
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const b = hexBolt(0.05, 0.06, M.polishedSteel);
    b.position.set(Math.cos(a) * 1.0, ppY + 0.1, Math.sin(a) * 1.0);
    g.add(b);
  }

  return g;
}

// ---- DIFFERENTIAL --------------------------------------------------------

function buildDiff() {
  const g = new THREE.Group();
  const M = mats();

  // Case (open carrier with windows)
  const caseR = 0.55;
  const caseBody = new THREE.Mesh(new THREE.SphereGeometry(caseR, 32, 20), M.castIron);
  g.add(caseBody);
  // Ring gear bolted to case
  const ringR = 0.85, ringT = 0.12;
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(ringR, ringR, ringT, 64), M.steel);
  ring.position.x = 0.3; ring.rotation.z = Math.PI / 2;
  g.add(ring);
  // Ring gear teeth (hypoid-ish — angled)
  const ringTeeth = 48;
  for (let i = 0; i < ringTeeth; i++) {
    const a = (i / ringTeeth) * Math.PI * 2;
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 0.08), M.steel);
    t.position.set(0.3, Math.cos(a) * ringR, Math.sin(a) * ringR);
    t.rotation.x = a;
    t.rotation.z = 0.2; // skew
    g.add(t);
  }
  // Ring gear bolts
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const b = hexBolt(0.04, 0.05, M.darkCast);
    b.position.set(0.36, Math.cos(a) * 0.5, Math.sin(a) * 0.5);
    b.rotation.z = Math.PI / 2;
    g.add(b);
  }

  // Pinion gear shaft entering from front-perpendicular
  const pinionShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 24), M.polishedSteel);
  pinionShaft.position.set(-0.5, 0, 1.0);
  pinionShaft.rotation.x = Math.PI / 2;
  g.add(pinionShaft);
  const pinionHead = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.25, 24), M.steel);
  pinionHead.position.set(-0.5, 0, 0.55);
  pinionHead.rotation.x = -Math.PI / 2; g.add(pinionHead);
  // Pinion teeth
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.04), M.steel);
    t.position.set(-0.5 + Math.cos(a) * 0.18, 0, 0.55 + Math.sin(a) * 0.18);
    t.rotation.z = a + Math.PI / 2;
    g.add(t);
  }

  // Side gears (output to axles) — left/right
  for (let s = -1; s <= 1; s += 2) {
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.3, 24), M.polishedSteel);
    axle.rotation.z = Math.PI / 2;
    axle.position.x = s * 1.1; g.add(axle);
    // Spider gear (small bevel inside)
    const spider = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.2, 16), M.steel);
    spider.position.set(s * 0.4, 0, 0);
    spider.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    g.add(spider);
  }
  // Cross pin (perpendicular through center)
  const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 16), M.polishedSteel);
  cross.position.set(0, 0, 0); g.add(cross);
  // Pinion gears (top/bottom inside the case)
  for (let s = -1; s <= 1; s += 2) {
    const pg = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.18, 16), M.steel);
    pg.position.set(0, 0, s * 0.4);
    pg.rotation.x = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    g.add(pg);
  }

  // Bearing caps
  for (let s = -1; s <= 1; s += 2) {
    const bcap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.18, 24), M.castIron);
    bcap.rotation.z = Math.PI / 2;
    bcap.position.x = s * 0.65; g.add(bcap);
  }

  g.rotation.y = 0.2;
  return g;
}

// ---- STEERING RACK -------------------------------------------------------

function buildSteering() {
  const g = new THREE.Group();
  const M = mats();

  // Rack housing tube
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 3.0, 24), M.alum);
  housing.rotation.z = Math.PI / 2;
  housing.position.y = 0.6; g.add(housing);
  // Pinion housing (offset bulge)
  const pinionHsg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.32, 24), M.alum);
  pinionHsg.position.set(-0.6, 0.85, 0);
  g.add(pinionHsg);
  // Input shaft + U-joint
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 16), M.polishedSteel);
  shaft.position.set(-0.6, 1.3, 0); g.add(shaft);
  const uJoint = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), M.steel);
  uJoint.position.set(-0.6, 1.6, 0); g.add(uJoint);

  // Boots (accordion)
  for (let s = -1; s <= 1; s += 2) {
    for (let i = 0; i < 5; i++) {
      const r = 0.14 + (i % 2) * 0.05;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 8, 24), M.rubber);
      ring.position.set(s * (1.1 + i * 0.07), 0.6, 0);
      ring.rotation.y = Math.PI / 2;
      g.add(ring);
    }
  }
  // Boot end clamps
  for (let s = -1; s <= 1; s += 2) {
    const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.015, 8, 24), M.steel);
    clamp.position.set(s * 0.9, 0.6, 0);
    clamp.rotation.y = Math.PI / 2;
    g.add(clamp);
  }

  // Inner tie rods (exposed center segment of rack ends)
  for (let s = -1; s <= 1; s += 2) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 16), M.polishedSteel);
    tr.rotation.z = Math.PI / 2;
    tr.position.set(s * 1.55, 0.6, 0); g.add(tr);
    // Outer tie rod end (ball joint)
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), M.steel);
    ball.position.set(s * 1.78, 0.6, 0); g.add(ball);
    // Steering arm extension
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 16), M.polishedSteel);
    arm.position.set(s * 1.95, 0.6, 0);
    arm.rotation.z = Math.PI / 2; g.add(arm);
    // Castle nut at outer end
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 6), M.steel);
    nut.position.set(s * 2.12, 0.6, 0);
    nut.rotation.z = Math.PI / 2; g.add(nut);
  }

  // Mounting brackets (clamp the rack to subframe)
  for (let s = -1; s <= 1; s += 2) {
    const bracket = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 10, 24, Math.PI), M.alum);
    bracket.position.set(s * 0.4, 0.6, 0);
    bracket.rotation.y = Math.PI / 2;
    bracket.rotation.x = Math.PI;
    g.add(bracket);
    const mountPlate = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.45), M.alum);
    mountPlate.position.set(s * 0.4, 0.42, 0); g.add(mountPlate);
  }

  // Hydraulic ports (if power steering) — small fittings
  const port1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 12), M.brass);
  port1.position.set(0, 0.78, 0.15); g.add(port1);
  const port2 = port1.clone(); port2.position.z = -0.15; g.add(port2);

  g.position.y = -0.3;
  return g;
}

// ---- CV JOINT (ШРУС) -----------------------------------------------------

function buildCVJoint() {
  const g = new THREE.Group();
  const M = mats();

  // Outer race (bell)
  const outer = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.6), M.polishedSteel);
  outer.rotation.x = Math.PI;
  outer.position.x = 0.2; g.add(outer);
  // Bell stem
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.5, 24), M.polishedSteel);
  stem.rotation.z = Math.PI / 2;
  stem.position.x = 0.65; g.add(stem);
  // Splined stub
  const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 24), M.polishedSteel);
  stub.rotation.z = Math.PI / 2;
  stub.position.x = 1.0; g.add(stub);
  // Threaded end
  const threadEnd = helix(0.13, 0.18, 8, 0.01, 100, M.polishedSteel);
  threadEnd.rotation.z = Math.PI / 2;
  threadEnd.position.set(1.18, 0, 0); g.add(threadEnd);

  // Inner race (visible inside bell) with balls
  const inner = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), M.steel);
  inner.position.x = 0.0; g.add(inner);
  // Cage (open ring with windows)
  const cage = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.04, 12, 32), M.brass);
  cage.rotation.y = Math.PI / 2;
  cage.position.x = 0.05; g.add(cage);
  // Balls visible at intervals
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), M.polishedSteel);
    ball.position.set(0.05, Math.cos(a) * 0.4, Math.sin(a) * 0.4);
    g.add(ball);
  }

  // Inner shaft
  const innerShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.4, 24), M.polishedSteel);
  innerShaft.rotation.z = Math.PI / 2;
  innerShaft.position.x = -0.7; g.add(innerShaft);

  // Rubber boot (accordion)
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const r = 0.18 + 0.18 * (1 - t) + ((i % 2) * 0.04);
    const seg = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 10, 32), M.rubber);
    seg.rotation.y = Math.PI / 2;
    seg.position.x = -0.5 + t * 0.7;
    g.add(seg);
  }
  // Boot end clamps
  const clampL = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 8, 24), M.steel);
  clampL.rotation.y = Math.PI / 2;
  clampL.position.x = -0.52; g.add(clampL);
  const clampR = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.02, 8, 24), M.steel);
  clampR.rotation.y = Math.PI / 2;
  clampR.position.x = 0.22; g.add(clampR);

  return g;
}

// ---- CATALYTIC CONVERTER -------------------------------------------------

function buildCatalyst() {
  const g = new THREE.Group();
  const M = mats();

  // Inlet pipe
  const inlet = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.5, 24), M.polishedSteel);
  inlet.rotation.z = Math.PI / 2;
  inlet.position.x = -1.5; g.add(inlet);
  // Inlet flange
  const inFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 16), M.steel);
  inFlange.rotation.z = Math.PI / 2;
  inFlange.position.x = -1.78; g.add(inFlange);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const b = hexBolt(0.04, 0.04, M.darkCast);
    b.position.set(-1.78, Math.cos(a) * 0.21, Math.sin(a) * 0.21);
    b.rotation.z = Math.PI / 2;
    g.add(b);
  }

  // Cone transition in
  const inCone = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.18, 0.3, 24), M.polishedSteel);
  inCone.rotation.z = Math.PI / 2;
  inCone.position.x = -1.1; g.add(inCone);
  // Main body
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.4, 32), M.polishedSteel);
  body.rotation.z = Math.PI / 2;
  body.position.x = -0.25; g.add(body);
  // Heat shield (clamshell with louvered look)
  const shieldShape = new THREE.CylinderGeometry(0.5, 0.5, 1.42, 32, 1, true, -Math.PI * 0.6, Math.PI * 1.2);
  const shield = new THREE.Mesh(shieldShape, M.alum);
  shield.rotation.z = Math.PI / 2;
  shield.position.x = -0.25; g.add(shield);
  // Heat shield ribs
  for (let i = 0; i < 6; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.012, 8, 32, Math.PI), M.alum);
    rib.rotation.y = Math.PI / 2;
    rib.rotation.x = Math.PI / 2;
    rib.position.x = -0.85 + i * 0.24;
    g.add(rib);
  }
  // Cone transition out
  const outCone = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.45, 0.3, 24), M.polishedSteel);
  outCone.rotation.z = Math.PI / 2;
  outCone.position.x = 0.6; g.add(outCone);
  // Outlet pipe
  const outlet = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.7, 24), M.polishedSteel);
  outlet.rotation.z = Math.PI / 2;
  outlet.position.x = 1.1; g.add(outlet);

  // Honeycomb monolith — visible through outlet (cap)
  const honeycombCap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 32), M.ceramic);
  honeycombCap.rotation.z = Math.PI / 2;
  honeycombCap.position.x = 0.43; g.add(honeycombCap);
  // Honeycomb cells (grid pattern)
  for (let i = -4; i <= 4; i++) {
    for (let j = -4; j <= 4; j++) {
      if (i * i + j * j > 16) continue;
      const cell = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.06, 0.06), M.darkCast);
      cell.position.set(0.45, i * 0.07, j * 0.07);
      g.add(cell);
    }
  }

  // O2 sensor bung
  const bung = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 12), M.brass);
  bung.position.set(-0.9, 0.5, 0); g.add(bung);
  // O2 sensor body
  const o2body = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 12), M.steel);
  o2body.position.set(-0.9, 0.66, 0); g.add(o2body);
  const o2hex = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 6), M.steel);
  o2hex.position.set(-0.9, 0.78, 0); g.add(o2hex);
  const o2wire = tube([[-0.9, 0.85, 0], [-0.85, 1.0, 0.1], [-0.7, 1.1, 0.2]], 0.018, 12, M.plastic);
  g.add(o2wire);

  g.position.y = 0.5;
  return g;
}

// ---- Export catalog ------------------------------------------------------

export const components = {
  engine: {
    name: 'Двигатель внутреннего сгорания',
    category: 'Силовой агрегат',
    build: buildEngine,
    what: 'Рядный 4-цилиндровый бензиновый двигатель внутреннего сгорания — основной источник энергии автомобиля. Состоит из блока цилиндров, головки блока, поршневой группы, газораспределительного механизма и систем питания, зажигания, смазки и охлаждения.',
    how: 'В каждом из четырёх цилиндров топливовоздушная смесь поджигается свечой зажигания. Расширяющиеся газы толкают поршень вниз, шатун преобразует это движение во вращение коленчатого вала. Распредвал синхронно открывает впускные и выпускные клапаны, а цикл повторяется в порядке 1–3–4–2.',
    why: 'Превращает химическую энергию топлива в механическую работу на коленвале, которая через сцепление и трансмиссию передаётся на колёса. Без двигателя автомобиль не способен двигаться самостоятельно.',
    specs: [
      ['Тип', 'Рядный 4-цилиндровый'],
      ['Рабочий объём', '1.6–2.5 л (типично)'],
      ['Степень сжатия', '10–13 : 1'],
      ['Макс. мощность', '90–200 л.с.'],
      ['Макс. обороты', '6500–7500 об/мин'],
    ],
  },
  piston: {
    name: 'Поршень с шатуном',
    category: 'Силовой агрегат',
    build: buildPiston,
    what: 'Сборка поршня, поршневых колец, поршневого пальца и шатуна. Поршень движется в цилиндре возвратно-поступательно, шатун соединяет его с шейкой коленчатого вала.',
    how: 'Поршневые кольца (компрессионные и маслосъёмное) уплотняют зазор и снимают со стенки лишнее масло. Поршневой палец проходит сквозь бобышки поршня и верхнюю головку шатуна, шарнирно их связывая. Нижняя разъёмная головка шатуна охватывает шатунную шейку коленвала через вкладыши.',
    why: 'Воспринимает давление газов сгорания и передаёт его на коленчатый вал, преобразуя прямолинейное движение во вращательное. От геометрии и массы поршневой группы напрямую зависят мощность, экономичность и ресурс двигателя.',
    specs: [
      ['Материал поршня', 'Литой / кованый алюминиевый сплав'],
      ['Кол-во колец', '2 компрессионных + 1 маслосъёмное'],
      ['Шатун', 'Стальной кованый, двутавровый'],
      ['Ход', '70–95 мм (типично)'],
    ],
  },
  crankshaft: {
    name: 'Коленчатый вал',
    category: 'Силовой агрегат',
    build: buildCrankshaft,
    what: 'Кованый или литой стальной вал с коренными и шатунными шейками и противовесами. Опирается на коренные подшипники в блоке цилиндров.',
    how: 'Шатуны рабочих цилиндров через шатунные шейки давят на вал, заставляя его вращаться. Противовесы уравновешивают инерционные силы поршней и шатунов. На переднем носке устанавливается шкив привода вспомогательных агрегатов, на заднем фланце — маховик.',
    why: 'Главное звено, превращающее возвратно-поступательное движение поршней во вращательное и передающее крутящий момент на маховик и далее в трансмиссию. От его жёсткости и балансировки зависят плавность работы и ресурс двигателя.',
    specs: [
      ['Число коренных опор', '5 (для рядной "четвёрки")'],
      ['Материал', 'Сталь 45 / 40Х / кованая высокопрочный чугун'],
      ['Балансировка', 'Динамическая'],
      ['Передача момента', 'Через маховик и сцепление'],
    ],
  },
  spark: {
    name: 'Свеча зажигания',
    category: 'Силовой агрегат',
    build: buildSparkPlug,
    what: 'Электрод, заключённый в керамический изолятор и металлический корпус с резьбой. Вкручивается в головку блока цилиндров так, что её рабочая часть выступает в камеру сгорания.',
    how: 'Высоковольтный импульс (10–30 кВ) с катушки зажигания пробивает воздушный зазор между центральным и боковым электродами свечи. Возникшая искра воспламеняет топливовоздушную смесь, начиная рабочий ход поршня.',
    why: 'Без своевременного и стабильного воспламенения смеси бензиновый двигатель не работает. Качество свечей напрямую влияет на запуск, расход топлива, ровность холостого хода и токсичность выхлопа.',
    specs: [
      ['Зазор', '0.7–1.1 мм'],
      ['Калильное число', 'Холодные / горячие'],
      ['Электрод', 'Никель / иридий / платина'],
      ['Резьба', 'M14 × 1.25 (типично)'],
      ['Момент затяжки', '20–30 Н·м'],
    ],
  },
  turbo: {
    name: 'Турбокомпрессор',
    category: 'Силовой агрегат',
    build: buildTurbo,
    what: 'Агрегат наддува, состоящий из двух соосных крыльчаток (турбинной и компрессорной), общего вала и центрального картриджа с подшипниками, охлаждением и смазкой.',
    how: 'Поток отработавших газов раскручивает турбинное колесо до 100–250 тыс. об/мин. Через общий вал оно вращает компрессорное колесо, которое нагнетает воздух во впускной коллектор. Перепускной клапан (вестгейт) ограничивает давление наддува.',
    why: 'Заставляет двигатель "вдыхать" больше воздуха, чем при атмосферной работе, что позволяет сжечь больше топлива и получить значительно больше мощности с того же объёма — при сопоставимом расходе.',
    specs: [
      ['Обороты ротора', '100 000 – 250 000 об/мин'],
      ['Давление наддува', '0.4 – 2.0 бар'],
      ['Температура газов', 'до 950 °C'],
      ['Подшипники', 'Скольжения / шариковые'],
    ],
  },
  gearbox: {
    name: 'Механическая КПП',
    category: 'Трансмиссия',
    build: buildGearbox,
    what: 'Многоступенчатая коробка передач с ручным переключением. В алюминиевом картере размещены первичный, вторичный и промежуточный валы с шестернями постоянного зацепления, синхронизаторы и механизм выбора передач.',
    how: 'Включением рычага водитель через вилки и муфты синхронизаторов сцепляет нужную пару шестерён с вторичным валом. Разное передаточное число пар меняет крутящий момент и обороты на выходе. Сцепление разрывает поток мощности на момент переключения.',
    why: 'Двигатель эффективен в узком диапазоне оборотов, а колёсам нужны самые разные скорости и моменты — от трогания в горку до движения по шоссе. КПП согласует эти требования, преобразуя момент и направление вращения (включая задний ход).',
    specs: [
      ['Число передач', '5 или 6 + задняя'],
      ['Тип', 'Двухвальная / трёхвальная'],
      ['Синхронизаторы', 'На всех передачах переднего хода'],
      ['Масло', 'Трансмиссионное 75W-90 (типично)'],
    ],
  },
  clutch: {
    name: 'Сцепление',
    category: 'Трансмиссия',
    build: buildClutch,
    what: 'Фрикционная муфта между двигателем и КПП: маховик, ведомый диск с фрикционными накладками, нажимной диск с диафрагменной пружиной и выжимной подшипник.',
    how: 'Когда педаль отпущена, диафрагменная пружина прижимает ведомый диск между маховиком и нажимным диском — момент передаётся силами трения. При нажатии педали выжимной подшипник отгибает пружину, диск освобождается, и поток мощности разрывается.',
    why: 'Обеспечивает плавное соединение двигателя с трансмиссией при трогании, быстрое разъединение при переключении передач и защищает узлы от ударных нагрузок.',
    specs: [
      ['Тип', 'Сухое однодисковое'],
      ['Пружина', 'Диафрагменная'],
      ['Фрикционные накладки', 'Органика / металлокерамика'],
      ['Привод', 'Гидравлический или тросовый'],
    ],
  },
  differential: {
    name: 'Дифференциал',
    category: 'Трансмиссия',
    build: buildDiff,
    what: 'Планетарный механизм в корпусе редуктора. Состоит из ведомой (ведущей) шестерни главной пары, корпуса (чашки), сателлитов на оси и полуосевых (солнечных) шестерён.',
    how: 'Ведущая шестерня вращает корпус. Если оба колеса крутятся одинаково, сателлиты не вращаются вокруг своей оси, и обе полуоси идут с одной скоростью. В повороте внешнее колесо ускоряется, внутреннее замедляется — сателлиты прокручиваются, уравнивая моменты.',
    why: 'В повороте внешнее колесо проходит больший путь, чем внутреннее. Без дифференциала одно из колёс проскальзывало бы, ухудшая управляемость и быстрее изнашивая шины. Также передаёт момент от карданного вала на полуоси и понижает обороты главной парой.',
    specs: [
      ['Главная пара', 'Гипоидная коническая'],
      ['Передаточное число', '3.5 – 4.5 (типично)'],
      ['Тип', 'Свободный / самоблок / электронная имитация'],
    ],
  },
  cv: {
    name: 'ШРУС (CV-шарнир)',
    category: 'Трансмиссия',
    build: buildCVJoint,
    what: 'Шарнир равных угловых скоростей — узел привода ведущих колёс. Состоит из внешнего корпуса-обоймы, внутренней обоймы, сепаратора и шести шариков, движущихся по канавкам.',
    how: 'Шарики передают вращение между обоймами и одновременно перекатываются по канавкам при изменении угла. Геометрия канавок гарантирует, что точки контакта всегда лежат в биссекторной плоскости — поэтому угловая скорость на входе и на выходе совпадает при любом угле излома.',
    why: 'Позволяет передавать крутящий момент на управляемое и качающееся на подвеске колесо без рывков и вибраций. В отличие от классического карданного шарнира, ШРУС работает плавно при больших углах поворота, что критично для переднеприводных машин.',
    specs: [
      ['Угол работы', 'до 47°'],
      ['Тип (наружный)', 'Шариковый (типа Birfield)'],
      ['Тип (внутренний)', 'Трипоидный или шариковый'],
      ['Защита', 'Резиновый/полимерный пыльник'],
    ],
  },
  brake: {
    name: 'Дисковый тормоз',
    category: 'Тормоза и подвеска',
    build: buildBrake,
    what: 'Вентилируемый тормозной диск, плавающий или фиксированный суппорт с одним-двумя гидравлическими поршнями и колодки с фрикционным материалом.',
    how: 'При нажатии на педаль главный тормозной цилиндр создаёт давление в магистрали. Поршни суппорта прижимают колодки к диску с двух сторон. Сила трения тормозит диск, а через него — ступицу и колесо. Кинетическая энергия превращается в тепло, которое отводится вентиляционными каналами диска.',
    why: 'Тормозная система — главная активная система безопасности. Эффективное замедление, стабильность и предсказуемость торможения определяют, успеет ли автомобиль остановиться, и сохранится ли при этом управление.',
    specs: [
      ['Диск', 'Вентилируемый чугунный'],
      ['Диаметр диска', '256–380 мм'],
      ['Колодки', 'Полуметаллические / керамические'],
      ['Давление в системе', 'до 100 бар при экстренном торможении'],
    ],
  },
  strut: {
    name: 'Стойка MacPherson',
    category: 'Тормоза и подвеска',
    build: buildStrut,
    what: 'Передняя независимая подвеска: телескопический амортизатор, цилиндрическая пружина с верхней и нижней опорными чашками, верхняя опора с подшипником и нижняя поворотная цапфа.',
    how: 'При наезде на неровность колесо движется вверх, пружина сжимается, амортизатор гасит колебания за счёт перетекания масла через клапаны поршня. Верхний шарнир-опора позволяет стойке поворачиваться вместе с колесом. Геометрия рычагов задаёт развал, схождение и кастер.',
    why: 'Удерживает колесо в контакте с дорогой на неровностях, гасит удары и крены, обеспечивает рулевые свойства и предсказуемое поведение в поворотах. Компактна и относительно недорога — поэтому используется в большинстве легковых автомобилей.',
    specs: [
      ['Тип амортизатора', 'Газомасляный / двухтрубный'],
      ['Пружина', 'Витая цилиндрическая, переменной жёсткости'],
      ['Верхняя опора', 'С опорным подшипником'],
      ['Ход подвески', '120–180 мм'],
    ],
  },
  wheel: {
    name: 'Колесо с шиной',
    category: 'Тормоза и подвеска',
    build: buildWheel,
    what: 'Колесо в сборе: легкосплавный или штампованный диск, бескамерная шина с протектором, боковинами и бортами, а также вентиль и балансировочные грузы.',
    how: 'Шина опирается на дорогу пятном контакта — несколькими ладонями резины. Каркас и борта удерживают воздух под давлением 2–3 бар, обеспечивая жёсткость. Протектор отводит воду, цепляется за поверхность и определяет уровень сцепления; боковина демпфирует мелкие неровности.',
    why: 'Единственная точка контакта автомобиля с дорогой. От геометрии диска и характеристик шины зависят разгон, торможение, управляемость, шум, расход топлива и комфорт — буквально всё, что чувствует водитель.',
    specs: [
      ['Типоразмер примера', '205/55 R16'],
      ['Давление', '2.0 – 2.4 бар (легковая)'],
      ['Индекс скорости', 'H, V, W…'],
      ['Тип диска', 'Литой алюминиевый'],
    ],
  },
  alternator: {
    name: 'Генератор',
    category: 'Электрика',
    build: buildAlternator,
    what: 'Электромашина переменного тока с встроенным выпрямителем и регулятором напряжения. Приводится ремнём от шкива коленчатого вала.',
    how: 'Ротор с обмоткой возбуждения вращается внутри статора. Возникающее переменное магнитное поле наводит в обмотках статора трёхфазный переменный ток. Диодный мост выпрямляет его в постоянный, а регулятор поддерживает напряжение около 14 В независимо от оборотов и нагрузки.',
    why: 'Питает все потребители при работающем двигателе и одновременно подзаряжает аккумулятор. Без генератора аккумулятор разрядится за 30–60 минут движения, а электроника остановит двигатель.',
    specs: [
      ['Напряжение', '13.8 – 14.4 В'],
      ['Ток отдачи', '70 – 180 А'],
      ['Привод', 'Поликлиновой ремень'],
      ['Охлаждение', 'Воздушное, осевая крыльчатка'],
    ],
  },
  battery: {
    name: 'Аккумуляторная батарея',
    category: 'Электрика',
    build: buildBattery,
    what: 'Свинцово-кислотный (или AGM/EFB) аккумулятор: пластиковый корпус с шестью банками по 2 В, соединёнными последовательно. Внутри — пластины из свинца и диоксида свинца, разделённые сепараторами, и электролит — раствор серной кислоты.',
    how: 'При разряде свинец на отрицательном электроде и оксид свинца на положительном вступают в реакцию с серной кислотой, образуя сульфат свинца и воду — электроны идут по внешней цепи. При зарядке реакция идёт в обратную сторону, восстанавливая активные массы и плотность электролита.',
    why: 'Запитывает стартер при пуске двигателя, питает потребители при выключенном моторе и сглаживает пиковые нагрузки. Без АКБ автомобиль попросту не заводится.',
    specs: [
      ['Номинальное напряжение', '12 В (6 банок × 2 В)'],
      ['Ёмкость', '45 – 100 А·ч'],
      ['Пусковой ток', '350 – 900 А (CCA)'],
      ['Тип', 'Стартерный, свинцово-кислотный'],
    ],
  },
  radiator: {
    name: 'Радиатор системы охлаждения',
    category: 'Системы',
    build: buildRadiator,
    what: 'Алюминиево-пластиковый теплообменник: два боковых (или верхний/нижний) бачка соединены сетью тонких плоских трубок, между которыми проходит гофрированная алюминиевая лента-оребрение.',
    how: 'Помпа гонит горячую охлаждающую жидкость из рубашки двигателя в радиатор. Жидкость проходит по тонким трубкам и отдаёт тепло алюминиевым рёбрам. Встречный воздушный поток (а на малых скоростях — вентилятор) уносит это тепло наружу.',
    why: 'В цилиндрах температура газов достигает 2000 °C, и около трети теплоты должна сбрасываться в атмосферу, иначе двигатель перегреется и заклинит. Радиатор обеспечивает стабильный тепловой режим в любых условиях.',
    specs: [
      ['Материал', 'Алюминий + полиамидные бачки'],
      ['Жидкость', 'Антифриз (этиленгликоль) ~50 %'],
      ['Рабочая температура', '85 – 105 °C'],
      ['Давление в системе', '1.0 – 1.5 бар'],
    ],
  },
  steering: {
    name: 'Рулевая рейка',
    category: 'Системы',
    build: buildSteering,
    what: 'Реечный рулевой механизм: алюминиевый корпус с зубчатой рейкой внутри, шестерёнчатый вал-пиньон, рулевые тяги с шаровыми наконечниками, защитные пыльники-гофры.',
    how: 'Поворот руля передаётся через рулевую колонку на пиньон. Шестерня катится по зубьям рейки, и рейка смещается вбок. Через тяги и наконечники она поворачивает поворотные кулаки колёс. В усилителе руля (ГУР/ЭУР) дополнительное усилие подаёт гидравлика или электромотор.',
    why: 'Преобразует вращение рулевого колеса в боковое перемещение тяг, поворачивающих колёса. Простая, лёгкая и точная конструкция — стандарт для большинства легковых автомобилей.',
    specs: [
      ['Число оборотов руля', '2.5 – 3.5 от упора до упора'],
      ['Усилитель', 'Гидравлический / электрический'],
      ['Передаточное число', '14 – 18 : 1'],
      ['Защита', 'Резиновые гофры на тягах'],
    ],
  },
  catalyst: {
    name: 'Каталитический нейтрализатор',
    category: 'Системы',
    build: buildCatalyst,
    what: 'Часть выпускной системы: стальной корпус с теплоизоляционным экраном, внутри — керамический или металлический монолит с тысячами тонких сот, покрытых платиной, палладием и родием.',
    how: 'Горячие выхлопные газы проходят сквозь соты при температуре 400–800 °C. На каталитическом покрытии CO и несгоревшие углеводороды окисляются до CO₂ и H₂O, а оксиды азота NOx восстанавливаются до N₂ и O₂. Лямбда-зонды следят за составом газов до и после катализатора.',
    why: 'Снижает выбросы вредных веществ в 10–20 раз и позволяет автомобилю соответствовать действующим экологическим нормам (Евро-5/6 и аналогичным).',
    specs: [
      ['Активные металлы', 'Pt, Pd, Rh'],
      ['Носитель', 'Кордиерит / металлическая фольга'],
      ['Рабочая температура', '400 – 800 °C'],
      ['Степень нейтрализации', 'до 95 % CO, HC, NOx'],
    ],
  },
};
