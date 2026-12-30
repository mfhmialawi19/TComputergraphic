// =========================================================================
// 1. SCENE, KAMERA & PENCAHAYAAN DASAR

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);

const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 200);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

const HOME = { pos: new THREE.Vector3(8, 5.5, 12), target: new THREE.Vector3(0, 1, 0) };
function setView(pos, target) {
  camera.position.copy(pos);
  controls.target.copy(target);
  camera.up.set(0, 1, 0);
  controls.update();
}
setView(HOME.pos, HOME.target);

const ambient = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xffffff, 1);
sun.position.set(8, 14, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15 });
scene.add(sun);

// =========================================================================
// 2. HELPER MATERIAL, GEOMETRI & TEKSTUR

const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8 }, o));
function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}
function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 24) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  return m;
}
function canvasTex(draw, w = 512, h = 256) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  return new THREE.CanvasTexture(c);
}
function repeat(t, x, y) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(x, y);
  return t;
}

// =========================================================================
// 3. LINGKUNGAN, DINDING, ATAP, JALAN & PARKIRAN

const pavingTex = repeat(canvasTex((g, w, h) => {
  g.fillStyle = '#a8a8a2';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#76766f';
  g.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      g.fillStyle = (i + j) % 2 ? '#b3b3ac' : '#9d9d97';
      g.fillRect(i * 64, j * 64, 64, 64);
      g.strokeRect(i * 64, j * 64, 64, 64);
    }
  }
}, 256, 256), 6, 4);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), std(0xffffff, { map: pavingTex }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const brickTex = repeat(canvasTex((g, w, h) => {
  g.fillStyle = '#8d4a35';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#d9c7b0';
  g.lineWidth = 3;
  for (let r = 0; r < 8; r++) {
    g.strokeRect(0, r * 32, w, 32);
    for (let c = 0; c < 4; c++) {
      const o = (r % 2) * 32;
      g.strokeRect(c * 64 + o, r * 32, 64, 32);
    }
  }
}, 256, 256), 4, 1.5);

const wallBack = box(12, 3.5, 0.3, std(0xffffff, { map: brickTex }), 0, 1.75, -4.15);
const wallL = box(0.3, 1.3, 8, std(0xb08968), -6.15, 0.65, 0);
const wallR = box(0.3, 1.3, 8, std(0xb08968), 6.15, 0.65, 0);
const curb = box(12.6, 0.2, 0.3, std(0xcfcfcf), 0, 0.1, 4.15);
[wallBack, wallL, wallR, curb].forEach(w => {
  w.castShadow = w.receiveShadow = true;
  scene.add(w);
});

// Atap penuh dengan tiang depan & belakang
const roofWood = std(0x5c3a21);
const tarpBlue = std(0x1e5aa8, { roughness: 0.65, side: THREE.DoubleSide });

[-5.8, 0, 5.8].forEach(x => {
  const frontPost = box(0.18, 4.0, 0.18, roofWood, x, 2.0, 3.8);
  const backPost = box(0.18, 4.5, 0.18, roofWood, x, 2.25, -3.95);
  [frontPost, backPost].forEach(p => {
    p.castShadow = p.receiveShadow = true;
    scene.add(p);
  });
});

const beamFront = box(12.2, 0.16, 0.18, roofWood, 0, 4.0, 3.8);
const beamBack = box(12.2, 0.16, 0.18, roofWood, 0, 4.5, -3.95);
[beamFront, beamBack].forEach(b => {
  b.castShadow = b.receiveShadow = true;
  scene.add(b);
});

for (let x = -5.8; x <= 5.8; x += 1.45) {
  const rafter = box(0.1, 0.12, 8.1, roofWood, x, 4.28, -0.08);
  rafter.rotation.x = 0.064;
  rafter.castShadow = rafter.receiveShadow = true;
  scene.add(rafter);
}

const roofTarp = box(12.4, 0.05, 8.3, tarpBlue, 0, 4.36, -0.08);
roofTarp.rotation.x = 0.064;
roofTarp.castShadow = roofTarp.receiveShadow = true;
scene.add(roofTarp);

const tarpValance = box(12.4, 0.22, 0.04, tarpBlue, 0, 3.98, 4.05);
tarpValance.castShadow = true;
scene.add(tarpValance);

// Jalan raya
const road = new THREE.Mesh(new THREE.PlaneGeometry(80, 6), std(0x2b2b2b));
road.rotation.x = -Math.PI / 2;
road.position.set(0, 0.01, 11.0);
road.receiveShadow = true;
scene.add(road);

for (let i = -28; i <= 28; i += 4) {
  const l = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.2), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  l.rotation.x = -Math.PI / 2;
  l.position.set(i, 0.02, 11.0);
  scene.add(l);
}

// Area parkir samping
const parkingPad = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 7.2), std(0x3a3d40, { roughness: 0.9 }));
parkingPad.rotation.x = -Math.PI / 2;
parkingPad.position.set(8.8, 0.012, 0.1);
parkingPad.receiveShadow = true;
scene.add(parkingPad);

const markMat = new THREE.MeshBasicMaterial({ color: 0xf2f2f2 });
[-2.6, -0.8, 1.0, 2.8].forEach(pz => {
  const line = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.1), markMat);
  line.rotation.x = -Math.PI / 2;
  line.position.set(8.8, 0.016, pz);
  scene.add(line);
});

const grass = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), std(0x4a7c3a));
grass.rotation.x = -Math.PI / 2;
grass.position.y = -0.02;
grass.receiveShadow = true;
scene.add(grass);

// =========================================================================
// 4. SISTEM PENDAFTARAN & PERGERAKAN OBJEK

const items = [];
window.__movableItems = items;

function registerMovable(obj, name) {
  obj.userData.name = name;
  obj.userData.isSelectableItem = true;
  obj.userData.home = { p: obj.position.clone(), r: obj.rotation.y };
  obj.userData.initialPos = obj.position.clone();
  obj.userData.initialRotY = obj.rotation.y;
  obj.traverse(m => {
    if (m.isMesh) {
      m.castShadow = m.receiveShadow = true;
      m.userData.root = obj;
    }
  });
}

function addItem(name, g, x, y, z, ry = 0) {
  g.position.set(x, y, z);
  g.rotation.y = ry;
  registerMovable(g, name);
  scene.add(g);
  items.push(g);
  return g;
}

function tambahMejaHitam(name, x, z, ry = 0, len = 1.45, d = 0.8) {
  const g = new THREE.Group();
  const topMat = std(0x1b1d21, { roughness: 0.55, metalness: 0.15 });
  const legMat = std(0x101114, { roughness: 0.45, metalness: 0.5 });

  g.add(box(len, 0.065, d, topMat, 0, 0.62, 0));
  const ox = len * 0.43;
  const oz = d * 0.38;
  [[-ox, -oz], [ox, -oz], [-ox, oz], [ox, oz]].forEach(([tx, tz]) => {
    g.add(box(0.065, 0.59, 0.065, legMat, tx, 0.295, tz));
  });

  return addItem(name, g, x, 0, z, ry);
}

function tambahKursiHitam(name, x, z, ry = 0) {
  const g = new THREE.Group();
  const seatMat = std(0x1e2024, { roughness: 0.6, metalness: 0.15 });
  const frameMat = std(0x111215, { roughness: 0.45, metalness: 0.55 });

  g.add(box(0.46, 0.055, 0.46, seatMat, 0, 0.44, 0));
  [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(([sx, sz]) => {
    g.add(box(0.045, 0.42, 0.045, frameMat, sx, 0.21, sz));
  });

  g.add(box(0.045, 0.42, 0.045, frameMat, -0.17, 0.65, -0.17));
  g.add(box(0.045, 0.42, 0.045, frameMat, 0.17, 0.65, -0.17));
  g.add(box(0.42, 0.16, 0.045, seatMat, 0, 0.77, -0.17));

  return addItem(name, g, x, 0, z, ry);
}

// =========================================================================
// 5. GEROBAK, SPANDUK, MEJA & KURSI HITAM, BANNER ATAS

const darkWood = std(0x4a2c14);
const metal = std(0x9aa0a6, { metalness: 0.7, roughness: 0.35 });
const black = std(0x222222);

// 1. Gerobak angkringan + spanduk depan gerobak
{
  const g = new THREE.Group();
  const batakoTex = repeat(canvasTex((ctx, w, h) => {
    ctx.fillStyle = '#1c1e21';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#3a3f47';
    ctx.lineWidth = 4;
    const rows = 4, cols = 2, bw = w / cols, bh = h / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw / 2);
      for (let c = -1; c <= cols; c++) {
        const x = c * bw + offset, y = r * bh;
        ctx.fillStyle = (r + c) % 2 === 0 ? '#22252a' : '#181a1d';
        ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        ctx.strokeRect(x + 2, y + 2, bw - 4, bh - 4);
      }
    }
  }, 256, 128), 2, 1);
  const batakoMat = std(0xffffff, { map: batakoTex, roughness: 0.92 });

  g.add(box(2.4, 0.9, 1.1, batakoMat, 0, 0.85, 0));
  g.add(box(2.5, 0.07, 1.2, std(0xd9b38c), 0, 1.33, 0));
  [-1.25, 1.25].forEach(x => {
    const w = cyl(0.4, 0.4, 0.08, black, x, 0.4, 0);
    w.rotation.z = Math.PI / 2;
    g.add(w);
    const h = cyl(0.1, 0.1, 0.12, metal, x, 0.4, 0);
    h.rotation.z = Math.PI / 2;
    g.add(h);
  });
  g.add(box(0.08, 0.08, 1.2, darkWood, -1.1, 0.9, -1.1));
  g.add(box(0.08, 0.08, 1.2, darkWood, 1.1, 0.9, -1.1));
  [[-1.15, -0.5], [1.15, -0.5], [-1.15, 0.5], [1.15, 0.5]].forEach(p => {
    g.add(cyl(0.04, 0.04, 1.6, darkWood, p[0], 2.1, p[1], 10));
  });
  const tarp = box(3, 0.06, 1.7, std(0x1f5fa8, { side: THREE.DoubleSide }), 0, 2.95, 0);
  tarp.rotation.x = 0.12;
  g.add(tarp);
  g.add(box(1.2, 0.4, 0.5, std(0xcfe8ff, { transparent: true, opacity: 0.45 }), 0.5, 1.57, -0.2));
  [[-0.5, 0.1], [-0.3, 0.3], [-0.7, 0.3], [-0.1, 0.1]].forEach(p => {
    g.add(cyl(0.07, 0.06, 0.14, std(0xeeeeee), p[0], 1.44, p[1], 12));
  });

  // Spanduk nempel di bagian depan gerobak
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1b1612';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#e0b15a';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, c.width - 28, c.height - 28);

  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ANGKRINGAN SANTUY', c.width / 2, 112);

  ctx.fillStyle = '#f5ebd6';
  ctx.font = '26px sans-serif';
  ctx.fillText('Kopi Tubruk • Wedang • Nasi Kuning • Gorengan', c.width / 2, 174);

  const bannerTex = new THREE.CanvasTexture(c);
  bannerTex.encoding = THREE.sRGBEncoding;
  g.add(box(2.2, 0.52, 0.03, std(0xffffff, { map: bannerTex, roughness: 0.6 }), 0, 1.05, 0.62));

  addItem('Gerobak Angkringan', g, -1.5, 0, -2.3);
}

// 2. Set meja & kursi hitam sesuai denah
tambahMejaHitam('Meja Belakang Kanan', 2.4, -2.1, 0, 1.85, 0.85);
tambahKursiHitam('Kursi Blk Kanan - Kiri', 1.15, -2.1, Math.PI / 2);
tambahKursiHitam('Kursi Blk Kanan - Kanan', 3.65, -2.1, -Math.PI / 2);

tambahMejaHitam('Meja Depan Kiri', -3.65, 1.45, 0, 1.35, 0.8);
tambahKursiHitam('Kursi Dpn Kiri - Kiri', -4.65, 1.45, Math.PI / 2);
tambahKursiHitam('Kursi Dpn Kiri - Kanan', -2.65, 1.45, -Math.PI / 2);
tambahKursiHitam('Kursi Dpn Kiri - Atas', -3.65, 0.72, 0);
tambahKursiHitam('Kursi Dpn Kiri - Bawah', -3.65, 2.18, Math.PI);

tambahMejaHitam('Meja Depan Tengah', -0.45, 1.45, 0, 1.35, 0.8);
tambahKursiHitam('Kursi Dpn Tengah - Kiri', -1.45, 1.45, Math.PI / 2);
tambahKursiHitam('Kursi Dpn Tengah - Kanan', 0.55, 1.45, -Math.PI / 2);
tambahKursiHitam('Kursi Dpn Tengah - Atas', -0.45, 0.72, 0);
tambahKursiHitam('Kursi Dpn Tengah - Bawah', -0.45, 2.18, Math.PI);

tambahMejaHitam('Meja Panjang Depan Kanan', 3.15, 1.45, 0, 2.35, 0.85);
tambahKursiHitam('Kursi Dpn Kanan - Ujung Kiri', 1.65, 1.45, Math.PI / 2);
tambahKursiHitam('Kursi Dpn Kanan - Ujung Kanan', 4.65, 1.45, -Math.PI / 2);

tambahKursiHitam('Kursi Dpn Kanan - Atas 1', 2.45, 0.72, 0);
tambahKursiHitam('Kursi Dpn Kanan - Atas 2', 3.15, 0.72, 0);
tambahKursiHitam('Kursi Dpn Kanan - Atas 3', 3.85, 0.72, 0);

tambahKursiHitam('Kursi Dpn Kanan - Bawah 1', 2.45, 2.18, Math.PI);
tambahKursiHitam('Kursi Dpn Kanan - Bawah 2', 3.15, 2.18, Math.PI);
tambahKursiHitam('Kursi Dpn Kanan - Bawah 3', 3.85, 2.18, Math.PI);

// 3. Banner atas "ANGKRINGAN BARUDAK WALUH"
{
  const bc = document.createElement('canvas');
  bc.width = 1024;
  bc.height = 192;
  const bctx = bc.getContext('2d');

  bctx.fillStyle = '#181512';
  bctx.fillRect(0, 0, bc.width, bc.height);
  bctx.strokeStyle = '#e5b55a';
  bctx.lineWidth = 8;
  bctx.strokeRect(12, 12, bc.width - 24, bc.height - 24);

  bctx.fillStyle = '#ffd166';
  bctx.font = 'bold 48px sans-serif';
  bctx.textAlign = 'center';
  bctx.textBaseline = 'middle';
  bctx.fillText('ANGKRINGAN BARUDAK WALUH', bc.width / 2, bc.height / 2);

  const wallBannerTex = new THREE.CanvasTexture(bc);
  wallBannerTex.encoding = THREE.sRGBEncoding;

  const bannerGroup = new THREE.Group();
  const bannerMat = std(0xffffff, { map: wallBannerTex, roughness: 0.55 });
  bannerGroup.add(box(2.6, 0.44, 0.03, bannerMat, 0, 0, 0));

  addItem('Banner Angkringan Barudak Waluh', bannerGroup, 0, 3.35, 4.35, 0);
}

// 4. Bingkai foto anggota kelompok (tekstur foto1.jpg)
{
  const loader = new THREE.TextureLoader();
  const fotoKelompokTex = loader.load('foto1.png');
  if (THREE.SRGBColorSpace) {
    fotoKelompokTex.colorSpace = THREE.SRGBColorSpace;
  } else {
    fotoKelompokTex.encoding = THREE.sRGBEncoding;
  }

  const frameGroup = new THREE.Group();
  const woodFrameMat = std(0x5c3a21, { roughness: 0.7 });
  const w = 2.55;
  const h = 1.7;
  const t = 0.08;

  
  frameGroup.add(box(w + t * 2, t, 0.08, woodFrameMat, 0, h / 2 + t / 2, 0.02));
  frameGroup.add(box(w + t * 2, t, 0.08, woodFrameMat, 0, -h / 2 - t / 2, 0.02));
  frameGroup.add(box(t, h, 0.08, woodFrameMat, -w / 2 - t / 2, 0, 0.02));
  frameGroup.add(box(t, h, 0.08, woodFrameMat, w / 2 + t / 2, 0, 0.02));

  
  const photoMat = new THREE.MeshStandardMaterial({
    map: fotoKelompokTex,
    roughness: 0.65,
    metalness: 0.05,
    side: THREE.DoubleSide
  });
  const photoMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), photoMat);
  photoMesh.position.set(0, 0, 0.02);
  frameGroup.add(photoMesh);

  addItem('Foto Anggota Kelompok', frameGroup, 2.6, 1.95, -3.96, 0);
}

// 5. Bingkai logo Fakultas Teknik UNSUR di paling kanan dinding bata
{
  const loader = new THREE.TextureLoader();
  const ftTex = loader.load('foto2.jpg');
  if (THREE.SRGBColorSpace) {
    ftTex.colorSpace = THREE.SRGBColorSpace;
  } else {
    ftTex.encoding = THREE.sRGBEncoding;
  }

  const ftFrame = new THREE.Group();
  const frameMat = std(0x1f3a5f, { roughness: 0.65 });
  const w = 1.65;
  const h = 1.8;
  const t = 0.08;

  // 4 sisi bingkai
  ftFrame.add(box(w + t * 2, t, 0.09, frameMat, 0, h / 2 + t / 2, 0.03));
  ftFrame.add(box(w + t * 2, t, 0.09, frameMat, 0, -h / 2 - t / 2, 0.03));
  ftFrame.add(box(t, h, 0.09, frameMat, -w / 2 - t / 2, 0, 0.03));
  ftFrame.add(box(t, h, 0.09, frameMat, w / 2 + t / 2, 0, 0.03));

  const logoMat = new THREE.MeshStandardMaterial({
    map: ftTex,
    roughness: 0.55,
    metalness: 0.05,
    side: THREE.DoubleSide
  });
  const logoMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), logoMat);
  logoMesh.position.set(0, 0, 0.05);
  ftFrame.add(logoMesh);


  addItem('Bingkai Logo FT UNSUR', ftFrame, -4.55, 2.05, -3.93, 0);
}
// =========================================================================
// 6. PAGAR HITAM

const blackFenceMat = std(0x1b1d21, { roughness: 0.6, metalness: 0.25 });

function buildBlackGridFence(length, x, z, step = 0.65) {
  const seg = new THREE.Group();
  [0.22, 0.78].forEach(py => {
    const rail = box(length, 0.06, 0.06, blackFenceMat, 0, py, 0);
    rail.castShadow = rail.receiveShadow = true;
    seg.add(rail);
  });

  const half = length / 2;
  for (let px = -half; px <= half + 0.001; px += step) {
    const post = box(0.06, 0.95, 0.06, blackFenceMat, px, 0.475, 0);
    post.castShadow = post.receiveShadow = true;
    seg.add(post);
  }

  seg.position.set(x, 0, z);
  return seg;
}

const leftBlackFence = buildBlackGridFence(4.8, -3.5, 3.95, 0.6);
const rightBlackFence = buildBlackGridFence(4.8, 3.5, 3.95, 0.6);
scene.add(leftBlackFence, rightBlackFence);

// 7. PERLAMPUAN
const extraBulbMats = [];
const extraPointLights = [];

// 1. Lampu pasar malam (depan atap)
{
  const g = new THREE.Group();
  const wireMat = std(0x181818, { roughness: 0.7 });
  const bulbColors = [0xff4d4d, 0xffd11a, 0x33cc66, 0x3399ff, 0xff66cc, 0xff9933];

  g.add(box(11.6, 0.03, 0.03, wireMat, 0, 3.85, 3.75));

  const count = 15;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const x = -5.4 + t * 10.8;
    const cordLen = 0.22 + Math.sin(t * Math.PI) * 0.28;

    g.add(cyl(0.01, 0.01, cordLen, wireMat, x, 3.85 - cordLen / 2, 3.75, 6));
    g.add(cyl(0.035, 0.035, 0.06, wireMat, x, 3.85 - cordLen, 3.75, 10));

    const c = bulbColors[i % bulbColors.length];
    const bMat = new THREE.MeshStandardMaterial({
      color: c,
      emissive: c,
      emissiveIntensity: 0,
      roughness: 0.25
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), bMat);
    bulb.position.set(x, 3.85 - cordLen - 0.07, 3.75);
    g.add(bulb);
    extraBulbMats.push(bMat);
  }

  const festoonGlow = new THREE.PointLight(0xffb84d, 0, 14);
  festoonGlow.position.set(0, 3.3, 3.75);
  g.add(festoonGlow);
  extraPointLights.push(festoonGlow);

  addItem('Lampu Pasar Malam', g, 0, 0, 0);
}

// 2. Lampu hordeng gantung (pinggir kiri & kanan)
{
  const g = new THREE.Group();
  const cordMat = std(0x181818, { roughness: 0.7 });
  const curtainColors = [0xffd27d, 0xff9e44, 0xffe8a3, 0xff7b9c, 0x7bdff2];

  [-5.75, 5.75].forEach((sideX, sIdx) => {
    g.add(box(0.03, 0.03, 7.6, cordMat, sideX, 3.85, -0.05));

    const strands = 14;
    for (let i = 0; i < strands; i++) {
      const z = -3.6 + (i / (strands - 1)) * 7.2;
      const dropLen = 1.15 + Math.sin(i * 0.85 + sIdx) * 0.25;
      const topY = 3.85;

      g.add(cyl(0.008, 0.008, dropLen, cordMat, sideX, topY - dropLen / 2, z, 5));

      const bulbsPerStrand = 6;
      for (let b = 0; b < bulbsPerStrand; b++) {
        const ratio = (b + 0.6) / bulbsPerStrand;
        const by = topY - ratio * dropLen;
        const c = curtainColors[(i + b + sIdx) % curtainColors.length];
        const bMat = new THREE.MeshStandardMaterial({
          color: c,
          emissive: c,
          emissiveIntensity: 0,
          roughness: 0.25
        });
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), bMat);
        bulb.position.set(sideX, by, z);
        g.add(bulb);
        extraBulbMats.push(bMat);
      }
    }

    const sideGlow = new THREE.PointLight(0xffb84d, 0, 12);
    sideGlow.position.set(sideX * 0.9, 3.1, 0);
    g.add(sideGlow);
    extraPointLights.push(sideGlow);
  });

  addItem('Lampu Hordeng Pinggir', g, 0, 0, 0);
}

// 3. Lampu pinggir jalan klasik
function createBandungStreetLamp(name, x, z) {
  const g = new THREE.Group();
  const ironBlack = std(0x16181c, { metalness: 0.75, roughness: 0.35 });
  const goldTrim = std(0xd4af37, { metalness: 0.85, roughness: 0.25 });

  g.add(cyl(0.28, 0.34, 0.35, ironBlack, 0, 0.175, 0, 12));
  g.add(cyl(0.20, 0.26, 0.45, ironBlack, 0, 0.55, 0, 12));
  g.add(cyl(0.22, 0.22, 0.06, goldTrim, 0, 0.78, 0, 12));

  g.add(cyl(0.09, 0.15, 3.6, ironBlack, 0, 2.55, 0, 14));
  g.add(cyl(0.14, 0.14, 0.08, goldTrim, 0, 2.4, 0, 12));
  g.add(cyl(0.12, 0.12, 0.08, goldTrim, 0, 4.3, 0, 12));
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 12), goldTrim);
  finial.position.y = 4.52;
  g.add(finial);

  const arm = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.045, 8, 20, Math.PI * 0.85), ironBlack);
  arm.rotation.y = Math.PI / 2;
  arm.position.set(0, 4.15, 0.52);
  g.add(arm);

  const scroll = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.028, 8, 16, Math.PI), ironBlack);
  scroll.rotation.y = Math.PI / 2;
  scroll.rotation.z = Math.PI;
  scroll.position.set(0, 3.85, 0.28);
  g.add(scroll);

  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 6), ironBlack);
  hood.position.set(0, 4.18, 1.04);
  g.add(hood);

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfff3cc,
    emissive: 0xffb732,
    emissiveIntensity: 0,
    roughness: 0.2
  });
  const lantern = cyl(0.22, 0.15, 0.34, glassMat, 0, 3.92, 1.04, 6);
  g.add(lantern);
  extraBulbMats.push(glassMat);

  const streetGlow = new THREE.PointLight(0xffcc66, 0, 16);
  streetGlow.position.set(0, 3.7, 1.04);
  g.add(streetGlow);
  extraPointLights.push(streetGlow);

  addItem(name, g, x, 0, z);
}

createBandungStreetLamp('Lampu Jalan Bandung Kiri', -7.2, 7.3);
createBandungStreetLamp('Lampu Jalan Bandung Kanan', 7.2, 7.3);

// =========================================================================
// 8. MODE SIANG & MALAM + KONTROL KAMERA

let night = false;
const dn = document.getElementById('dn');

function applyLight() {
  if (!night) {
    ambient.intensity = 0.6;
    sun.intensity = 1;
    ambient.color.set(0xffffff);
    scene.background = new THREE.Color(0x87ceeb);
    extraBulbMats.forEach(m => { m.emissiveIntensity = 0; });
    extraPointLights.forEach(l => { l.intensity = 0; });
  } else {
    ambient.intensity = 0.15;
    sun.intensity = 0.12;
    ambient.color.set(0x6670aa);
    scene.background = new THREE.Color(0x0b1026);
    extraBulbMats.forEach(m => { m.emissiveIntensity = 1.25; });
    extraPointLights.forEach(l => { l.intensity = 1.6; });
  }
}

dn.onclick = () => {
  night = !night;
  dn.textContent = night ? '☀️ Mode Siang' : '🌙 Mode Malam';
  applyLight();
};
applyLight();

document.getElementById('vFront').onclick = () => setView(new THREE.Vector3(0, 3, 14), new THREE.Vector3(0, 1.3, 0));
document.getElementById('vTop').onclick = () => setView(new THREE.Vector3(0, 20, 0.01), new THREE.Vector3(0, 0, 1));
document.getElementById('vReset').onclick = () => setView(HOME.pos, HOME.target);

const contrastSlider = document.getElementById('contrastSlider');
const contrastValue = document.getElementById('contrastValue');

function applyContrast(percent) {
  const numeric = Number(percent);
  renderer.domElement.style.filter = `contrast(${numeric / 100})`;
  if (contrastValue) contrastValue.textContent = `${numeric}%`;
}

if (contrastSlider) {
  applyContrast(contrastSlider.value);
  contrastSlider.addEventListener('input', (e) => applyContrast(e.target.value));
}

// =========================================================================
// 9. PILIH & PINDAH-PINDAHKAN BENDA (DRAG MOUSE + TOMBOL + KEYBOARD)

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const dragHit = new THREE.Vector3();
const dragOffset = new THREE.Vector3();

let moveModeEnabled = true;
let selectedItem = null;
let isDraggingItem = false;

const selLabel = document.getElementById('selName');
const toggleMoveBtn = document.getElementById('toggleMoveMode');

const selHelper = new THREE.BoxHelper(new THREE.Object3D(), 0xffd166);
selHelper.visible = false;
scene.add(selHelper);

function findItemRoot(obj) {
  let curr = obj;
  while (curr) {
    if (curr.userData && curr.userData.isSelectableItem) return curr;
    curr = curr.parent;
  }
  return null;
}

function selectItem(item) {
  selectedItem = item || null;
  if (selLabel) {
    selLabel.textContent = selectedItem ? selectedItem.userData.name : '-';
  }
  if (selectedItem) {
    selHelper.setFromObject(selectedItem);
    selHelper.update();
    selHelper.visible = true;
  } else {
    selHelper.visible = false;
  }
}

function setMoveMode(active) {
  moveModeEnabled = Boolean(active);
  if (!moveModeEnabled) {
    stopItemDrag();
    selectItem(null);
  }
  if (toggleMoveBtn) {
    toggleMoveBtn.textContent = moveModeEnabled ? '✋ Mode Geser Benda: AKTIF' : '🎥 Mode Kamera Saja';
    toggleMoveBtn.classList.toggle('active-mode', moveModeEnabled);
  }
}

if (toggleMoveBtn) {
  toggleMoveBtn.onclick = () => setMoveMode(!moveModeEnabled);
}

function updatePointerNDC(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !moveModeEnabled) return;
  updatePointerNDC(e);
  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects(items, true);
  if (hits.length > 0) {
    const root = findItemRoot(hits[0].object);
    if (root) {
      selectItem(root);
      isDraggingItem = true;
      controls.enabled = false;

      dragPlane.constant = -root.position.y;
      if (raycaster.ray.intersectPlane(dragPlane, dragHit)) {
        dragOffset.copy(root.position).sub(dragHit);
      }
      return;
    }
  }

  selectItem(null);
});

window.addEventListener('pointermove', (e) => {
  if (!isDraggingItem || !selectedItem) return;
  updatePointerNDC(e);
  raycaster.setFromCamera(pointer, camera);

  if (raycaster.ray.intersectPlane(dragPlane, dragHit)) {
    selectedItem.position.x = dragHit.x + dragOffset.x;
    selectedItem.position.z = dragHit.z + dragOffset.z;
    selHelper.update();
  }
});

function stopItemDrag() {
  if (isDraggingItem) {
    isDraggingItem = false;
    controls.enabled = true;
  }
}
window.addEventListener('pointerup', stopItemDrag);
window.addEventListener('pointercancel', stopItemDrag);

function nudgeSelected(dx, dz, dry = 0) {
  if (!selectedItem) {
    alert('Klik dulu gerobak, meja, kursi, atau banner yang mau dipindahkan!');
    return;
  }
  selectedItem.position.x += dx;
  selectedItem.position.z += dz;
  selectedItem.rotation.y += dry;
  selHelper.update();
}

const stepMove = 0.25;
const stepRot = Math.PI / 8;

document.getElementById('mvLeft').onclick = () => nudgeSelected(-stepMove, 0, 0);
document.getElementById('mvRight').onclick = () => nudgeSelected(stepMove, 0, 0);
document.getElementById('mvUp').onclick = () => nudgeSelected(0, -stepMove, 0);
document.getElementById('mvDown').onclick = () => nudgeSelected(0, stepMove, 0);
document.getElementById('rotLeft').onclick = () => nudgeSelected(0, 0, stepRot);
document.getElementById('rotRight').onclick = () => nudgeSelected(0, 0, -stepRot);

document.getElementById('resetItem').onclick = () => {
  if (!selectedItem) return;
  if (selectedItem.userData.initialPos) {
    selectedItem.position.copy(selectedItem.userData.initialPos);
  }
  if (typeof selectedItem.userData.initialRotY === 'number') {
    selectedItem.rotation.y = selectedItem.userData.initialRotY;
  }
  selHelper.update();
};

window.addEventListener('keydown', (e) => {
  if (!selectedItem) return;
  if (e.key === 'ArrowLeft') { e.preventDefault(); nudgeSelected(-stepMove, 0, 0); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); nudgeSelected(stepMove, 0, 0); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); nudgeSelected(0, -stepMove, 0); }
  else if (e.key === 'ArrowDown') { e.preventDefault(); nudgeSelected(0, stepMove, 0); }
  else if (e.key === 'q' || e.key === 'Q') { nudgeSelected(0, 0, stepRot); }
  else if (e.key === 'e' || e.key === 'E') { nudgeSelected(0, 0, -stepRot); }
  else if (e.key === 'Escape') { selectItem(null); }
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

(function loop() {
  requestAnimationFrame(loop);
  controls.update();
  renderer.render(scene, camera);
})();

// =========================================================================
// 10. MOBIL DI AREA PARKIR

function tambahMobil(name, x, z, warna, ry = 0) {
  const g = new THREE.Group();
  const cat = std(warna, { roughness: 0.35, metalness: 0.4 });
  const kaca = std(0x223344, { roughness: 0.1, metalness: 0.6 });
  const ban = std(0x111111, { roughness: 0.9 });
  const velg = std(0xc0c4c8, { roughness: 0.3, metalness: 0.8 });

  // Bodi, kabin kaca, dan atap (depan mobil ke arah X+)
  g.add(box(3.4, 0.5, 1.5, cat, 0, 0.55, 0));
  g.add(box(1.8, 0.48, 1.38, kaca, -0.25, 1.04, 0));
  g.add(box(1.6, 0.08, 1.44, cat, -0.3, 1.32, 0));
  [-1.1, -0.25, 0.6].forEach(px => g.add(box(0.08, 0.48, 1.41, cat, px, 1.04, 0)));

  // Roda dan velg
  [-1.1, 1.1].forEach(wx => {
    [-0.72, 0.72].forEach(wz => {
      const roda = cyl(0.33, 0.33, 0.24, ban, wx, 0.33, wz);
      const tutup = cyl(0.17, 0.17, 0.26, velg, wx, 0.33, wz);
      roda.rotation.x = tutup.rotation.x = Math.PI / 2;
      g.add(roda, tutup);
    });
  });

  // Lampu depan, lampu belakang, dan bumper
  const lampuDepan = std(0xfff6c0, { emissive: 0xfff0a0, emissiveIntensity: 0.5 });
  const lampuBelakang = std(0xcc1111, { emissive: 0x880000, emissiveIntensity: 0.5 });
  [-0.5, 0.5].forEach(lz => {
    g.add(box(0.05, 0.14, 0.3, lampuDepan, 1.71, 0.62, lz));
    g.add(box(0.05, 0.14, 0.3, lampuBelakang, -1.71, 0.62, lz));
  });
  [-1.72, 1.72].forEach(bx => g.add(box(0.1, 0.16, 1.52, ban, bx, 0.38, 0)));

  return addItem(name, g, x, 0, z, ry);
}

// Posisi mengikuti garis parkir: tengah slot di z = -1.7, 0.1, 1.9
tambahMobil('Mobil Merah', 8.8, -1.7, 0xb3202a);
tambahMobil('Mobil Putih', 8.8, 1.9, 0xe8e8e8);


// =========================================================================
// 11. PARKIRAN KIRI & MOTOR

const padKiri = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 7.2), std(0x3a3d40, { roughness: 0.9 }));
padKiri.rotation.x = -Math.PI / 2;
padKiri.position.set(-8.8, 0.012, 0.1);
padKiri.receiveShadow = true;
scene.add(padKiri);

// Garis pembatas slot motor
[-3.0, -1.8, -0.6, 0.6, 1.8, 3.0].forEach(pz => {
  const garis = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.07), markMat);
  garis.rotation.x = -Math.PI / 2;
  garis.position.set(-8.8, 0.016, pz);
  scene.add(garis);
});

function tambahMotor(name, x, z, warna, ry = 0) {
  const g = new THREE.Group();
  const cat = std(warna, { roughness: 0.35, metalness: 0.4 });
  const hitam = std(0x111111, { roughness: 0.8 });
  const besi = std(0xb8bcc0, { roughness: 0.3, metalness: 0.8 });

  // Roda dan velg (depan motor ke arah X+)
  [-0.62, 0.62].forEach(wx => {
    const ban = cyl(0.3, 0.3, 0.13, hitam, wx, 0.3, 0);
    const velg = cyl(0.14, 0.14, 0.15, besi, wx, 0.3, 0);
    ban.rotation.x = velg.rotation.x = Math.PI / 2;
    g.add(ban, velg);
  });

  g.add(box(0.6, 0.24, 0.24, besi, 0, 0.36, 0));        // mesin
  g.add(box(0.8, 0.22, 0.3, cat, -0.2, 0.6, 0));        // bodi belakang
  g.add(box(0.7, 0.09, 0.27, hitam, -0.27, 0.75, 0));   // jok
  g.add(box(0.36, 0.24, 0.3, cat, 0.25, 0.68, 0));      // tangki

  // Garpu depan (miring)
  const garpu = box(0.08, 0.72, 0.2, besi, 0.52, 0.62, 0);
  garpu.rotation.z = 0.3;
  g.add(garpu);

  g.add(box(0.2, 0.2, 0.26, cat, 0.45, 0.9, 0));        // kepala lampu
  g.add(box(0.05, 0.11, 0.15, std(0xfff6c0, { emissive: 0xfff0a0, emissiveIntensity: 0.5 }), 0.57, 0.9, 0));
  g.add(box(0.07, 0.05, 0.66, hitam, 0.4, 1.03, 0));    // setang
  g.add(box(0.06, 0.09, 0.15, std(0xcc1111), -0.64, 0.62, 0)); // lampu belakang

  const knalpot = cyl(0.055, 0.055, 0.7, besi, -0.45, 0.28, 0.18);
  knalpot.rotation.z = Math.PI / 2;
  g.add(knalpot);

  return addItem(name, g, x, 0, z, ry);
}

tambahMotor('Motor Merah', -8.8, -2.4, 0xb3202a);
tambahMotor('Motor Biru', -8.8, -1.2, 0x1f5fbf);
tambahMotor('Motor Hitam', -8.8, 0, 0x222428);
tambahMotor('Motor Kuning', -8.8, 1.2, 0xe0a100);


// =========================================================================
// 12. JALAN MASUK KE PINTU DEPAN

const batuTex = repeat(canvasTex((g, w, h) => {
  g.fillStyle = '#6f6a62';
  g.fillRect(0, 0, w, h);
  const warnaBatu = ['#c9bda8', '#b9ad99', '#d6ccb9', '#aea28f'];
  for (let r = 0; r < 4; r++) {
    for (let c = -1; c < 4; c++) {
      g.fillStyle = warnaBatu[(r * 3 + c + 4) % 4];
      g.fillRect(c * 64 + (r % 2) * 32 + 3, r * 64 + 3, 58, 58);
    }
  }
}, 256, 256), 2, 3);

// Jalur batu dari tepi jalan raya (z = 8) sampai lantai angkringan (z = 4.3)
const jalur = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.7), std(0xffffff, { map: batuTex }));
jalur.rotation.x = -Math.PI / 2;
jalur.position.set(0, 0.015, 6.15);
jalur.receiveShadow = true;
scene.add(jalur);

function pasang(mesh) {
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

// Anak tangga di depan pintu masuk
pasang(box(2.4, 0.1, 0.35, std(0xbdb5a6), 0, 0.05, 4.45));

const tepiMat = std(0x8a8478);
const kayuMat = std(0x5c3a21);
const nyalaMat = std(0xfff1b8, { emissive: 0xffc861, emissiveIntensity: 0 });
extraBulbMats.push(nyalaMat);
const daunMat = std(0x2f6b2f);
const bungaMat = [std(0xe8486b), std(0xffc83d), std(0xffffff)];

[-1, 1].forEach(sisi => {
  // Pinggiran jalur
  pasang(box(0.14, 0.09, 3.7, tepiMat, sisi * 1.27, 0.045, 6.15));

  // Lampu taman
  [4.9, 6.1, 7.3].forEach(z => {
    pasang(cyl(0.045, 0.06, 0.55, kayuMat, sisi * 1.5, 0.275, z));
    pasang(box(0.18, 0.18, 0.18, nyalaMat, sisi * 1.5, 0.64, z));
    pasang(box(0.26, 0.05, 0.26, kayuMat, sisi * 1.5, 0.755, z));
  });

  // Semak berbunga
  [4.7, 5.5, 6.7, 7.6].forEach((z, i) => {
    const semak = pasang(new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), daunMat));
    semak.position.set(sisi * 1.98, 0.2, z);
    semak.scale.y = 0.8;
    [[0, 0.46, 0], [0.18, 0.38, 0.12], [-0.17, 0.39, -0.1]].forEach(([bx, by, bz]) => {
      const bunga = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), bungaMat[i % 3]);
      bunga.position.set(sisi * 1.98 + bx, by, z + bz);
      scene.add(bunga);
    });
  });

  // Pilar gerbang (dibuat rendah agar papan nama tetap terlihat)
  pasang(box(0.36, 1.1, 0.36, std(0x8d4a35), sisi * 1.5, 0.55, 8.0 - 0.18));
  pasang(box(0.46, 0.1, 0.46, tepiMat, sisi * 1.5, 1.15, 7.82));
  pasang(box(0.22, 0.22, 0.22, nyalaMat, sisi * 1.5, 1.31, 7.82));
});

const cahayaJalur = new THREE.PointLight(0xffc861, 0, 7);
cahayaJalur.position.set(0, 1.6, 6.2);
scene.add(cahayaJalur);
extraPointLights.push(cahayaJalur);

applyLight(); // agar lampu jalur mengikuti mode siang/malam
