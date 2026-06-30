/* ═══════════════════════════════════════════════════════════════
   AEROFORGE — F1 Design Studio
   Three.js Application Logic
   Professional Color Assignment Architecture
   ═══════════════════════════════════════════════════════════════ */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildGarage } from './garage.js';

// ═══════════════════════════════════════════════════════════════
// MATERIAL GROUP CONSTANTS
// ═══════════════════════════════════════════════════════════════

const GROUP = Object.freeze({
  PRIMARY:     'PRIMARY',
  SECONDARY:   'SECONDARY',
  BRANDING:    'BRANDING',
  CARBON:      'CARBON',
  MECHANICAL:  'MECHANICAL',
  TIRES:       'TIRES',
  RIMS:        'RIMS',
  UNCLASSIFIED:'UNCLASSIFIED',
});

// Group badge colors for debug panel
const GROUP_COLORS = {
  [GROUP.PRIMARY]:      '#6366f1',
  [GROUP.SECONDARY]:    '#f59e0b',
  [GROUP.BRANDING]:     '#ef4444',
  [GROUP.CARBON]:       '#374151',
  [GROUP.MECHANICAL]:   '#6b7280',
  [GROUP.TIRES]:        '#1f2937',
  [GROUP.RIMS]:         '#a3a3a3',
  [GROUP.UNCLASSIFIED]: '#525252',
};

// ═══════════════════════════════════════════════════════════════
// PER-MODEL MATERIAL GROUP MAPS
// ═══════════════════════════════════════════════════════════════
// Derived from actual GLTF material names in each GLB file.
// Key = material.name (case-sensitive match from the GLB).
// Value = GROUP constant.
// ═══════════════════════════════════════════════════════════════

const MODEL_MATERIAL_MAPS = {

  // ─── RED BULL RB20 ─────────────────────────────────────────
  // Red Bull uses the LEGACY color-distance heuristic (see classifyRedBull).
  // No per-model map needed — the original system works perfectly for this car.
  redbull: null,

  // ─── FERRARI SF-24 ────────────────────────────────────────
  ferrari: {
    // PRIMARY — Main Ferrari red paint
    'FERRARI_PAINT':              GROUP.PRIMARY,
    'FERRARI_PAINT_DECAL':        GROUP.PRIMARY,
    'FERRARI_PAINT_ADD_DECAL':    GROUP.PRIMARY,

    // SECONDARY — Detail accents
    'FERRARI_DETAIL':             GROUP.SECONDARY,

    // BRANDING — Decals, lights, numbers, steering wheel graphics
    'FERRARI_NUMBER_16_DECAL':    GROUP.BRANDING,
    'EXT_Decals_Lights':          GROUP.BRANDING,
    'FERRARI_STEERINGWHEEL_DECAL':GROUP.BRANDING,
    'SW_DECALS':                  GROUP.BRANDING,
    'ERS_LEDS':                   GROUP.BRANDING,
    'GENERIC_LCD':                GROUP.BRANDING,
    'VEHICLE_REVS_TYPE2':         GROUP.BRANDING,
    'REAR_LIGHT':                 GROUP.BRANDING,
    'FERRARI_MIRROR_LEFT':        GROUP.BRANDING,
    'FERRARI_MIRROR_RIGHT':       GROUP.BRANDING,
    'material':                   GROUP.BRANDING,

    // CARBON — All Ferrari carbon fiber surfaces
    'FERRARI_CARBON1':            GROUP.CARBON,
    'FERRARI_CARBON2':            GROUP.CARBON,
    'FERRARI_CARBON3':            GROUP.CARBON,
    'FERRARI_CARBON4':            GROUP.CARBON,
    'FERRARI_CARBON1_DECAL':      GROUP.CARBON,
    'FERRARI_CARBON2_DECAL':      GROUP.CARBON,
    'FERRARI_CARBON3_DECAL':      GROUP.CARBON,
    'FERRARI_CARBON4_DECAL':      GROUP.CARBON,

    // MECHANICAL — Disc brakes, generics, steering wheel
    'DISCS':                      GROUP.MECHANICAL,
    'GENERICS2':                  GROUP.MECHANICAL,
    'FERRARI_STEERINGWHEEL':      GROUP.MECHANICAL,

    // TIRES
    'TIRE_SIDES':                 GROUP.TIRES,
    'TIRE_TREAD':                 GROUP.TIRES,

    // RIMS
    'FERRARI_WHEEL_HUB':          GROUP.RIMS,
  },

  // ─── MERCEDES W15 ─────────────────────────────────────────
  // Mercedes uses generic "Material.XXX" names, so we map by exact name.
  // The body color is the teal #00ffea in Material.034.
  mercedes: {
    // PRIMARY — Main body teal (the iconic Mercedes silver/teal colour)
    'Material.034':   GROUP.PRIMARY,     // #00ffea — main body teal

    // SECONDARY — Accent highlights
    'Material.001':   GROUP.SECONDARY,   // #d2da00 — yellow accents
    'Material.010':   GROUP.SECONDARY,   // #ffe100 — yellow star accent
    'Material.013':   GROUP.SECONDARY,   // #cc9000 — gold accent
    'Material.005':   GROUP.SECONDARY,   // #3b9274 — secondary teal tone

    // BRANDING — All sponsor texture materials
    'amg logo':       GROUP.BRANDING,
    'iwc_sponsor (1)':GROUP.BRANDING,
    'INEOS (1)':      GROUP.BRANDING,
    'amd_png':        GROUP.BRANDING,
    'petronas_png':   GROUP.BRANDING,
    'teamviewer':     GROUP.BRANDING,
    '44_lewis':       GROUP.BRANDING,
    'sndg_bw (1)':    GROUP.BRANDING,
    'akkodis':        GROUP.BRANDING,
    'Mercedes-Logo':  GROUP.BRANDING,
    'petronas_logo':  GROUP.BRANDING,
    'stynium':        GROUP.BRANDING,
    'crowdstrike':    GROUP.BRANDING,
    'pirelli':        GROUP.BRANDING,
    'Material.025':   GROUP.BRANDING,    // #cc0100 — red star branding
    'Material.027':   GROUP.BRANDING,    // #4876cc — blue stripe branding
    'Material.033':   GROUP.BRANDING,    // #99b500 — green accent brand
    'Material.032':   GROUP.BRANDING,    // #530000 — dark red branding

    // CARBON — Dark carbon-look structural materials
    'Material.011':   GROUP.CARBON,      // #050505 — near-black matte
    'Material.155':   GROUP.CARBON,      // #050505 — near-black matte
    'Material.065':   GROUP.CARBON,      // #1e1e1e — dark carbon look
    'Material.051':   GROUP.CARBON,      // #030303 — dark metallic carbon
    'Material.024':   GROUP.CARBON,      // #121212 — dark floor/diffuser
    'Material.016':   GROUP.CARBON,      // #151515 — dark underside

    // MECHANICAL — Metallic and structural components
    'Material.008':   GROUP.MECHANICAL,  // #000000 metal=0.9 — suspension
    'Material.006':   GROUP.MECHANICAL,  // #000000 metal=0.9 — structural
    'Material.007':   GROUP.MECHANICAL,  // #000000 metal=0.8 — brackets
    'Material.009':   GROUP.MECHANICAL,  // #000000 metal=0.8 — mech parts
    'Material.012':   GROUP.MECHANICAL,  // #000000 metal=0.8 — axle
    'Material.014':   GROUP.MECHANICAL,  // #000000 metal=0.8 — brake
    'Material.030':   GROUP.MECHANICAL,  // #000000 metal=0.8 — gearbox
    'Material.017':   GROUP.MECHANICAL,  // rubber hose
    'Material.015':   GROUP.MECHANICAL,  // dark interior
    'Material.021':   GROUP.MECHANICAL,  // dark interior
    'Material.019':   GROUP.MECHANICAL,  // #838383 — aluminium
    'Material.020':   GROUP.MECHANICAL,  // #404040 — metal bracket
    'Material.022':   GROUP.MECHANICAL,  // internal
    'Material.023':   GROUP.MECHANICAL,  // internal
    'Material.026':   GROUP.MECHANICAL,  // #222222 — dark component
    'Material.028':   GROUP.MECHANICAL,  // internal black
    'Material.029':   GROUP.MECHANICAL,  // internal black
    'Material.031':   GROUP.MECHANICAL,  // internal black
    'Material.054':   GROUP.MECHANICAL,  // internal
    'Material.166':   GROUP.MECHANICAL,  // internal
    'Material.004':   GROUP.MECHANICAL,  // internal

    // TIRES — Pirelli rubber
    'Material':       GROUP.TIRES,       // #000000 — tire rubber
    'Material.002':   GROUP.TIRES,       // #000000 — tire surface
    'Material.018':   GROUP.TIRES,       // #000000 — tire geometry

    // RIMS — Wheel hubs
    'Material.003':   GROUP.RIMS,        // #1e1e1e metal=0.86 — wheel rim
  },

  // ─── McLAREN MCL38 ────────────────────────────────────────
  // McLaren has descriptive material names. All have textures.
  mclaren: {
    // PRIMARY — Main body
    'main_body':            GROUP.PRIMARY,

    // SECONDARY — Accent panels and aero elements
    'front_wing':           GROUP.SECONDARY,
    'front_wing_c':         GROUP.SECONDARY,
    'rear_wing':            GROUP.SECONDARY,
    'halo':                 GROUP.SECONDARY,
    'headrest':             GROUP.SECONDARY,
    'mirror':               GROUP.SECONDARY,
    'front_wheel_windlet':  GROUP.SECONDARY,
    'rear_wheel_cover':     GROUP.SECONDARY,
    'front_wheel_cover':    GROUP.SECONDARY,
    'cam_tbone_misc':       GROUP.SECONDARY,
    'drs_puller':           GROUP.SECONDARY,

    // MECHANICAL — Suspension, exhaust
    'suspensions':          GROUP.MECHANICAL,
    'exthaust':             GROUP.MECHANICAL,

    // TIRES
    'front_tire':           GROUP.TIRES,
    'rear_tire':            GROUP.TIRES,

    // RIMS
    'wheel_rim':            GROUP.RIMS,
    'wheel_screw':          GROUP.RIMS,
    'wheel_screw.001':      GROUP.RIMS,
    'wheel_nut':            GROUP.RIMS,
  },
};

// ═══════════════════════════════════════════════════════════════
// FALLBACK CLASSIFICATION KEYWORDS
// ═══════════════════════════════════════════════════════════════
// Used ONLY for materials not found in the per-model map.

const FALLBACK_KEYWORDS = {
  [GROUP.CARBON]: [
    'carbon', 'cf_', 'cfrp',
  ],
  [GROUP.MECHANICAL]: [
    'suspension', 'brake', 'gearbox', 'exhaust', 'cockpit',
    'seatbelt', 'interior', 'cable', 'chrome', 'glass',
    'steering', 'led', 'lcd', 'camera',
  ],
  [GROUP.TIRES]: [
    'tire', 'tyre', 'tread',
  ],
  [GROUP.RIMS]: [
    'rim', 'wheel_hub', 'flask', 'fix_roue',
  ],
  [GROUP.BRANDING]: [
    'decal', 'sticker', 'logo', 'sponsor', 'number',
    'pirelli', 'brand',
  ],
};

// ═══════════════════════════════════════════════════════════════
// RED BULL RB20 — LEGACY CLASSIFICATION (original system)
// ═══════════════════════════════════════════════════════════════
// The original keyword + color-distance heuristic works perfectly
// for the Red Bull model. We preserve it exactly as-is.

const RB_PRIMARY_KEYWORDS = [
  'body', 'primary', 'chassis', 'livery', 'paint', 'carpaint', 'car_paint',
  'bodywork', 'exterior', 'main_body',
];

const RB_SECONDARY_KEYWORDS = [
  'accent', 'secondary', 'detail', 'stripe', 'trim', 'highlight',
  'decal', 'sticker', 'logo', 'brand', 'sponsor', 'graphic',
  'endplate', 'end_plate', 'winglet',
  'rear_wing', 'front_wing', 'halo', 'mirror', 'headrest',
  'front_wing_c', 'front_wheel_windlet', 'rear_wheel_cover',
  'front_wheel_cover', 'cam_tbone',
];

const RB_TIRE_KEYWORDS = ['tire_stripe', 'tyre_stripe', 'compound', 'tire_band'];

const RB_EXCLUDE_KEYWORDS = [
  'carbon', 'glass', 'chrome', 'exhaust', 'gearbox', 'brake',
  'suspension', 'cable', 'cockpit', 'seatbelt', 'interior',
  'tire_side', 'tire_tread', 'wheel_rim', 'wheel_screw', 'wheel_nut',
  'disc', 'led', 'lcd', 'camera', 'ers_led', 'avance', 'drson',
  'tube', 'pirelli', 'flask', 'fix_roue', 'generic', 'rear_light',
  'steeringwheel', 'sw_decal', 'number_16', 'material',
];

function rbMatchesAny(name, keywords) {
  return keywords.some((kw) => name.includes(kw));
}

function colorDistance(c1, c2) {
  return Math.sqrt(
    (c1.r - c2.r) ** 2 + (c1.g - c2.g) ** 2 + (c1.b - c2.b) ** 2
  );
}

/**
 * Original classification for Red Bull RB20.
 * Uses keyword matching first, then color-distance fallback.
 * This was working 10/10 before the refactor.
 */
function classifyRedBull(meshName, matName, originalColor, teamPrimary, teamSecondary) {
  const meshLower = (meshName || '').toLowerCase();
  const matLower = (matName || '').toLowerCase();

  // Skip excluded materials entirely
  if (rbMatchesAny(meshLower, RB_EXCLUDE_KEYWORDS) ||
      rbMatchesAny(matLower, RB_EXCLUDE_KEYWORDS)) {
    return GROUP.UNCLASSIFIED;
  }

  // 1) Keyword matching
  if (rbMatchesAny(meshLower, RB_PRIMARY_KEYWORDS) || rbMatchesAny(matLower, RB_PRIMARY_KEYWORDS)) {
    return GROUP.PRIMARY;
  }
  if (rbMatchesAny(meshLower, RB_SECONDARY_KEYWORDS) || rbMatchesAny(matLower, RB_SECONDARY_KEYWORDS)) {
    return GROUP.SECONDARY;
  }
  if (rbMatchesAny(meshLower, RB_TIRE_KEYWORDS) || rbMatchesAny(matLower, RB_TIRE_KEYWORDS)) {
    return GROUP.TIRES;
  }

  // 2) Color-distance fallback (only if no keyword match)
  if (originalColor) {
    const hsl = { h: 0, s: 0, l: 0 };
    originalColor.getHSL(hsl);
    const isNeutral = hsl.s < 0.08;

    const distP = colorDistance(originalColor, teamPrimary);
    const distS = colorDistance(originalColor, teamSecondary);

    const teamPhsl = { h: 0, s: 0, l: 0 };
    const teamShsl = { h: 0, s: 0, l: 0 };
    teamPrimary.getHSL(teamPhsl);
    teamSecondary.getHSL(teamShsl);

    const PRIMARY_THRESH = 0.35;
    const SECONDARY_THRESH = 0.38;

    if (distP < PRIMARY_THRESH && distP <= distS) {
      if (!isNeutral || teamPhsl.s < 0.1) {
        return GROUP.PRIMARY;
      }
    }
    if (distS < SECONDARY_THRESH && distS < distP) {
      if (!isNeutral || teamShsl.s < 0.1) {
        return GROUP.SECONDARY;
      }
    }
  }

  return GROUP.UNCLASSIFIED;
}

// ═══════════════════════════════════════════════════════════════
// CARS CONFIGURATION
// ═══════════════════════════════════════════════════════════════

const CARS = [
  {
    id: 'redbull',
    name: 'Red Bull RB20',
    team: 'Oracle Red Bull Racing',
    model: '/models/redbull_rb20.glb',
    primary: '#1e41ff',
    secondary: '#ffc906',
  },
  {
    id: 'ferrari',
    name: 'Ferrari SF-24',
    team: 'Scuderia Ferrari',
    model: '/models/ferrari_sf24.glb',
    primary: '#dc0000',
    secondary: '#ffffff',
  },
  {
    id: 'mercedes',
    name: 'Mercedes W15',
    team: 'Mercedes-AMG Petronas',
    model: '/models/mercedes_w15.glb',
    primary: '#00d2be',
    secondary: '#222222',
  },
  {
    id: 'mclaren',
    name: 'McLaren MCL38',
    team: 'McLaren Formula 1 Team',
    model: '/models/mclaren_mcl38.glb',
    primary: '#ff8700',
    secondary: '#47c7fc',
  },
];

const TIRE_COLORS = {
  soft: '#ff3333',
  medium: '#ffd700',
  hard: '#ffffff',
  intermediate: '#39b54a',
  wet: '#2196f3',
};

// ═══════════════════════════════════════════════════════════════
// APPLICATION STATE
// ═══════════════════════════════════════════════════════════════

const state = {
  currentCarIndex: 0,
  primaryColor: CARS[0].primary,
  secondaryColor: CARS[0].secondary,
  tireCompound: 'soft',
  frontWing: 'standard',
  rearWing: 'standard',
  driverNumber: 1,
  loadedModels: {},      // carId → { scene, scale, materialEntries, interactiveMeshes }
  currentModel: null,    // THREE.Group currently in scene
  isTransitioning: false,
  garageOpen: false,
  debugVisible: false,
  showcaseMode: false,
  // Camera focus system
  cameraFocusMode: null,   // null | 'tyres' | 'front-wing' | 'rear-wing'
  savedCamera: null,       // { position: Vector3, target: Vector3 } — stored on focus enter
  highlightedMeshes: [],   // meshes with active emissive highlight
  carSpinPaused: false,    // true when focused on a part — car stops rotating
};

// Camera animation state
const cameraAnim = {
  active: false,
  startPos: new THREE.Vector3(),
  endPos: new THREE.Vector3(),
  startTarget: new THREE.Vector3(),
  endTarget: new THREE.Vector3(),
  progress: 0,
  speed: 0.03,
  onComplete: null,  // callback when animation finishes
};

// Default camera positions
const CAMERA_DEFAULT = {
  position: new THREE.Vector3(5, 2.8, 5),
  target: new THREE.Vector3(0, 0.7, 0),
};

const CAMERA_SHOWCASE = {
  position: new THREE.Vector3(-5, 2.2, 4),
  target: new THREE.Vector3(-0.5, 0.5, 0),
};

// Camera focus positions — now computed dynamically from clicked mesh.
// These are fallback presets if the dynamic computation fails.
const CAMERA_TYRES = {
  position: new THREE.Vector3(4.0, 1.8, 3.0),
  target: new THREE.Vector3(1.6, 0.8, 1.0),
};

const CAMERA_FRONT_WING = {
  position: new THREE.Vector3(2.5, 2.0, 6.0),
  target: new THREE.Vector3(0, 0.8, 3.2),
};

const CAMERA_REAR_WING = {
  position: new THREE.Vector3(2.2, 3.2, -5.5),
  target: new THREE.Vector3(0, 2.0, -3.0),
};

// ═══════════════════════════════════════════════════════════════
// MESH DETECTION PATTERNS
// ═══════════════════════════════════════════════════════════════
// Case-insensitive patterns to auto-find meshes in any GLB.

const TYRE_PATTERNS = ['hub_lf', 'hub_rf', 'hub_rr', 'hub_lr', 'front_tire', 'rear_tire', 'fl', 'fr', 'rear left', 'rear right'];
const FRONT_WING_PATTERNS = ['front_wing', 'frontwing', 'frontflap', 'nosecone', 'nose_', 'a_frontwing', 'a_frontflap', 'frontspoiler'];
const REAR_WING_PATTERNS = ['rear_wing', 'rearwing', 'rwing', 'flap_drs', 'drs', 'rearwingmoving', 'a_rearwing'];

// Exclusions — prevent false positives (e.g., "wing_mirror" matching "wing")
const WING_EXCLUDE_PATTERNS = ['mirror', 'camera_wing', 'windlet'];


// ═══════════════════════════════════════════════════════════════
// PER-TEAM SPECIFICATIONS
// ═══════════════════════════════════════════════════════════════

const CAR_SPECS = {
  redbull: { pu: 'Honda RBPT' },
  ferrari: { pu: 'Ferrari 066/12' },
  mercedes: { pu: 'Mercedes-AMG F1 M15' },
  mclaren: { pu: 'Mercedes-AMG HPP' },
};

// ── DOM HELPERS ─────────────────────────────────────────────────

const $ = (id) => document.getElementById(id);

// ═══════════════════════════════════════════════════════════════
// THREE.JS CORE
// ═══════════════════════════════════════════════════════════════

let scene, camera, renderer, controls;
let garageAnimator = null;

function initThreeJS() {
  const canvas = $('three-canvas');

  // Renderer
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // Scene
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0a0c); // Fallback dark before garage loads
  // No fog — the GLB garage provides its own walls/depth

  // Camera
  camera = new THREE.PerspectiveCamera(
    45,                          // Slightly wider FOV shows more of the circular room
    window.innerWidth / window.innerHeight,
    0.1,
    300
  );
  camera.position.set(6, 2.2, 6); // Inside the circular room, looking at the car

  // Environment (for reflections)
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  const roomEnv = new RoomEnvironment();
  const envTexture = pmremGenerator.fromScene(roomEnv, 0.04).texture;
  scene.environment = envTexture;
  roomEnv.dispose();
  pmremGenerator.dispose();

  // Build F1 Garage Environment (replaces old setupLights + setupGround)
  const garage = buildGarage(scene);  
  garageAnimator = garage.animateGarage;

  // Controls
  controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 0.4, 0); // Target the floating car center
  controls.autoRotate = false;      // Car spins itself — camera stays still for user control
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minPolarAngle = Math.PI / 8;         // Allow looking from above
  controls.maxPolarAngle = Math.PI / 2.05;      // Prevent going below the floor
  controls.minDistance = 4;                     // Close enough to inspect details
  controls.maxDistance = 18;                    // Pull back to see circular room walls
  controls.update();

  // Resize
  window.addEventListener('resize', onResize);
}



function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// ═══════════════════════════════════════════════════════════════
// MATERIAL CLASSIFICATION ENGINE
// ═══════════════════════════════════════════════════════════════

/**
 * Classify a material into a GROUP.
 *
 * Red Bull RB20: uses the legacy keyword + color-distance heuristic
 * (original system that worked perfectly).
 *
 * All other cars: uses deterministic per-model material maps.
 */
function classifyMaterial(carId, matName, hasTexture, meshName, originalColor, car) {
  // ── RED BULL: use original legacy classification ──
  if (carId === 'redbull') {
    const teamPrimary = new THREE.Color(car.primary);
    const teamSecondary = new THREE.Color(car.secondary);
    return classifyRedBull(meshName, matName, originalColor, teamPrimary, teamSecondary);
  }

  // ── ALL OTHER CARS: deterministic per-model map + fallback ──
  const matNameLower = matName.toLowerCase();

  // 1) Exact match in per-model map
  const modelMap = MODEL_MATERIAL_MAPS[carId];
  if (modelMap && modelMap[matName] !== undefined) {
    return modelMap[matName];
  }

  // 2) Fallback keyword matching on lowercased material name
  for (const [group, keywords] of Object.entries(FALLBACK_KEYWORDS)) {
    for (const kw of keywords) {
      if (matNameLower.includes(kw)) {
        return group;
      }
    }
  }

  // 3) If material has a texture but wasn't classified → treat as BRANDING
  //    (preserve original textures — sponsors, decals, etc.)
  if (hasTexture) {
    return GROUP.BRANDING;
  }

  // 4) Default: unclassified, never recolored
  return GROUP.UNCLASSIFIED;
}

// ═══════════════════════════════════════════════════════════════
// MODEL LOADING
// ═══════════════════════════════════════════════════════════════

const gltfLoader = new GLTFLoader();
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath(
  'https://www.gstatic.com/draco/versioned/decoders/1.5.7/'
);
gltfLoader.setDRACOLoader(dracoLoader);

async function loadAllModels() {
  // Load first car (Red Bull) — block until done
  try {
    await loadSingleModel(CARS[0], true);
    enableEnterButton();
  } catch (err) {
    console.error('Failed to load initial model:', err);
    const btnText = $('enter-btn').querySelector('.btn-text');
    btnText.textContent = 'RETRY';
    $('enter-btn').disabled = false;
    $('enter-btn').addEventListener(
      'click',
      () => {
        btnText.textContent = 'LOADING...';
        $('enter-btn').disabled = true;
        loadAllModels();
      },
      { once: true }
    );
    return;
  }

  // Load remaining models sequentially in background
  for (let i = 1; i < CARS.length; i++) {
    try {
      await loadSingleModel(CARS[i], false);
    } catch (err) {
      console.warn(`Failed to load ${CARS[i].id}:`, err);
    }
  }
}

function loadSingleModel(car, trackProgress) {
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      car.model,
      (gltf) => {
        const processed = processModel(gltf, car);
        state.loadedModels[car.id] = processed;
        console.log(`Loaded: ${car.name}`);
        resolve(processed);
      },
      (xhr) => {
        if (trackProgress && xhr.total > 0) {
          const pct = (xhr.loaded / xhr.total) * 100;
          updateLoadingProgress(pct);
        }
      },
      (err) => reject(err)
    );
  });
}

function processModel(gltf, car) {
  const model = gltf.scene;

  // Collect material info with deterministic classification
  const materialEntries = [];
  const seenMaterials = new Set(); // Avoid duplicate entries for shared materials

  model.traverse((child) => {
    if (child.isMesh) {
      // Clone materials so each car's materials are independent
      if (Array.isArray(child.material)) {
        child.material = child.material.map((m) => m.clone());
      } else if (child.material) {
        child.material = child.material.clone();
      }
      child.castShadow = true;
      child.receiveShadow = true;

      // Record every material with its classification
      const mats = Array.isArray(child.material)
        ? child.material
        : [child.material];

      mats.forEach((mat) => {
        // Create a unique key for this material instance
        const entryKey = `${child.name}__${mat.name}__${mat.uuid}`;
        if (seenMaterials.has(entryKey)) return;
        seenMaterials.add(entryKey);

        const hasTexture = !!(mat.map);
        const originalColor = mat.color ? mat.color.clone() : null;
        const materialGroup = classifyMaterial(car.id, mat.name, hasTexture, child.name, originalColor, car);

        const entry = {
          material: mat,
          meshName: child.name || '(unnamed)',
          matName: mat.name || '(unnamed)',
          originalColor,
          hasTexture,
          materialGroup,
        };

        materialEntries.push(entry);
      });
    }
  });

  // ── Debug: log classification table ──
  console.group(`[${car.name}] Material Classification`);
  const groupCounts = {};
  materialEntries.forEach((e) => {
    const hex = e.originalColor ? '#' + e.originalColor.getHexString() : 'n/a';
    const tex = e.hasTexture ? ' [TEX]' : '';
    console.log(
      `  %-30s mat=%-35s color=%-8s → %s%s`,
      `mesh="${e.meshName}"`,
      `"${e.matName}"`,
      hex,
      e.materialGroup,
      tex
    );
    groupCounts[e.materialGroup] = (groupCounts[e.materialGroup] || 0) + 1;
  });
  console.log(`  ─── SUMMARY ───`);
  for (const [group, count] of Object.entries(groupCounts)) {
    console.log(`  ${group}: ${count} materials`);
  }
  console.log(`  TOTAL: ${materialEntries.length} materials`);
  console.groupEnd();

  // Compute bounding box
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  // Scale to fit within ~6.0 units — fills the circular platform nicely
  const scaleFactor = 6.0 / Math.max(size.x, size.y, size.z);
  model.scale.setScalar(scaleFactor);

  // All cars use identical float height and bounding-box centering
  const FLOAT_HEIGHT = 0.3;
  model.position.set(
    -center.x * scaleFactor,
    -box.min.y * scaleFactor + FLOAT_HEIGHT,
    -center.z * scaleFactor
  );

  return { scene: model, scale: scaleFactor, materialEntries };
}

// ═══════════════════════════════════════════════════════════════
// COLOR APPLICATION
// ═══════════════════════════════════════════════════════════════

function applyColors() {
  const car = CARS[state.currentCarIndex];
  const modelData = state.loadedModels[car.id];
  if (!modelData) return;

  const primaryCol = new THREE.Color(state.primaryColor);
  const secondaryCol = new THREE.Color(state.secondaryColor);

  modelData.materialEntries.forEach((entry) => {
    const { material, materialGroup } = entry;

    switch (materialGroup) {
      case GROUP.PRIMARY:
        if (material.color) {
          material.color.copy(primaryCol);
        }
        if (material.metalness !== undefined) {
          material.metalness = Math.max(material.metalness, 0.4);
        }
        if (material.roughness !== undefined) {
          material.roughness = Math.min(material.roughness, 0.15);
        }
        material.needsUpdate = true;
        break;

      case GROUP.SECONDARY:
        if (material.color) {
          material.color.copy(secondaryCol);
        }
        material.needsUpdate = true;
        break;

      case GROUP.BRANDING:
      case GROUP.CARBON:
      case GROUP.MECHANICAL:
      case GROUP.TIRES:
      case GROUP.RIMS:
      case GROUP.UNCLASSIFIED:
      default:
        break;
    }
  });

  // Apply tyre compound colour on top
  applyTyreCompound();
}

// ═══════════════════════════════════════════════════════════════
// TYRE COMPOUND COLOUR SYSTEM
// Pirelli compound colours (official F1 specification)
// ═══════════════════════════════════════════════════════════════

const COMPOUND_COLORS = {
  soft:         new THREE.Color(0xff1801), // Pirelli red
  medium:       new THREE.Color(0xffd700), // Pirelli yellow
  hard:         new THREE.Color(0xf5f5f5), // Pirelli white
  intermediate: new THREE.Color(0x39b54a), // Pirelli green
  wet:          new THREE.Color(0x0067ff), // Pirelli blue
};

// Per-car material names that carry the compound colour marking.
// These are derived from actual GLB material names (case-sensitive).
const TYRE_COMPOUND_MATERIALS = {
  // Red Bull RB20 — sidewall sticker logos + coloured tyre band
  redbull: ['stickers_wheel', 'TIRE_SIDES'],

  // Ferrari SF-24 — tyre sidewall surface (logos baked in via texture)
  ferrari: ['TIRE_SIDES'],

  // Mercedes W15 — the wheel rim ring (Material.003) shows compound colour.
  // Do NOT include Material.034 — that is the primary body paint.
  mercedes: ['Material.003'],

  // McLaren MCL38 — wheel screws/nuts (the bolt-like lug structures)
  // and the tyre sidewall materials
  mclaren: ['wheel_screw', 'wheel_screw.001', 'wheel_nut', 'front_tire', 'rear_tire'],
};

/**
 * Walk all material entries for the current car and recolour any
 * material whose name is in the per-car compound target list.
 */
function applyTyreCompound() {
  const car = CARS[state.currentCarIndex];
  const modelData = state.loadedModels[car.id];
  if (!modelData) return;

  const targetNames = TYRE_COMPOUND_MATERIALS[car.id];
  if (!targetNames || targetNames.length === 0) return;

  const compoundColor = COMPOUND_COLORS[state.tireCompound] || COMPOUND_COLORS.soft;

  modelData.materialEntries.forEach(({ material }) => {
    if (!material || !material.name) return;
    if (targetNames.includes(material.name)) {
      // Only recolour if the material has a colour channel
      // (some texture-only materials may not respond to .color)
      if (material.color) {
        material.color.copy(compoundColor);
        // Give compound markings a slight sheen
        if (material.metalness !== undefined) material.metalness = 0.2;
        if (material.roughness !== undefined) material.roughness = 0.35;
        material.needsUpdate = true;
      }
    }
  });
}

// ═══════════════════════════════════════════════════════════════
// DEBUG PANEL
// ═══════════════════════════════════════════════════════════════

function buildDebugPanel() {
  const car = CARS[state.currentCarIndex];
  const modelData = state.loadedModels[car.id];
  const container = $('debug-panel-content');
  if (!container || !modelData) return;

  // Group entries by materialGroup
  const grouped = {};
  for (const group of Object.values(GROUP)) {
    grouped[group] = [];
  }
  modelData.materialEntries.forEach((entry) => {
    grouped[entry.materialGroup].push(entry);
  });

  let html = `<div class="debug-title">${car.name} — Material Map</div>`;
  html += `<div class="debug-stats">Total: ${modelData.materialEntries.length} materials</div>`;

  for (const [group, entries] of Object.entries(grouped)) {
    if (entries.length === 0) continue;

    const badgeColor = GROUP_COLORS[group] || '#525252';
    html += `<div class="debug-group">`;
    html += `<div class="debug-group-header">`;
    html += `<span class="debug-badge" style="background:${badgeColor}">${group}</span>`;
    html += `<span class="debug-count">${entries.length}</span>`;
    html += `</div>`;

    entries.forEach((e) => {
      const hex = e.originalColor ? '#' + e.originalColor.getHexString() : '—';
      const tex = e.hasTexture ? '📄' : '';
      html += `<div class="debug-row">`;
      html += `<span class="debug-mesh">${e.meshName}</span>`;
      html += `<span class="debug-mat">${e.matName}</span>`;
      html += `<span class="debug-color"><span class="debug-swatch" style="background:${hex}"></span>${hex}</span>`;
      html += `<span class="debug-tex">${tex}</span>`;
      html += `</div>`;
    });

    html += `</div>`;
  }

  container.innerHTML = html;
}

function toggleDebugPanel() {
  state.debugVisible = !state.debugVisible;
  const panel = $('debug-panel');
  if (panel) {
    panel.classList.toggle('visible', state.debugVisible);
    if (state.debugVisible) {
      buildDebugPanel();
    }
  }
}

// ═══════════════════════════════════════════════════════════════
// CAMERA ANIMATION
// ═══════════════════════════════════════════════════════════════

function animateCameraTo(targetPos, targetLookAt, speed = 0.02, onComplete = null) {
  cameraAnim.startPos.copy(camera.position);
  cameraAnim.endPos.copy(targetPos);
  cameraAnim.startTarget.copy(controls.target);
  cameraAnim.endTarget.copy(targetLookAt);
  cameraAnim.progress = 0;
  cameraAnim.speed = speed;
  cameraAnim.active = true;
  cameraAnim.onComplete = onComplete;

  // Disable controls during animation for cinematic feel
  controls.enabled = false;
}

function updateCameraAnimation() {
  if (!cameraAnim.active) return;

  cameraAnim.progress += cameraAnim.speed;
  if (cameraAnim.progress >= 1) {
    cameraAnim.progress = 1;
    cameraAnim.active = false;
    // Re-enable controls
    controls.enabled = true;
    if (cameraAnim.onComplete) {
      cameraAnim.onComplete();
      cameraAnim.onComplete = null;
    }
  }

  // Smooth ease-in-out
  const t = cameraAnim.progress;
  const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  camera.position.lerpVectors(cameraAnim.startPos, cameraAnim.endPos, ease);
  controls.target.lerpVectors(cameraAnim.startTarget, cameraAnim.endTarget, ease);
}

// ═══════════════════════════════════════════════════════════════
// AUTOMATIC MESH DETECTION
// ═══════════════════════════════════════════════════════════════

/**
 * Auto-detect interactive meshes (tyres, front wing, rear wing)
 * by scanning node names with pattern matching.
 * Works regardless of GLB model structure.
 */
function detectInteractiveMeshes(modelScene) {
  const tyres = [];
  const frontWing = [];
  const rearWing = [];

  modelScene.traverse((child) => {
    const name = (child.name || '').toLowerCase();
    if (!name) return;

    // Check exclusions for wing detection
    const isExcluded = WING_EXCLUDE_PATTERNS.some(p => name.includes(p));

    // Tyre detection
    if (TYRE_PATTERNS.some(p => name === p.toLowerCase() || name.startsWith(p.toLowerCase() + '_') || name.startsWith(p.toLowerCase() + '.'))) {
      tyres.push(child);
      return;
    }

    // Front wing detection (skip excluded)
    if (!isExcluded && FRONT_WING_PATTERNS.some(p => name.startsWith(p.toLowerCase()))) {
      frontWing.push(child);
      return;
    }

    // Rear wing detection (skip excluded)
    if (!isExcluded && REAR_WING_PATTERNS.some(p => name.startsWith(p.toLowerCase()))) {
      rearWing.push(child);
    }
  });

  return { tyres, frontWing, rearWing };
}


// ═══════════════════════════════════════════════════════════════
// CAMERA FOCUS MANAGEMENT
// ═══════════════════════════════════════════════════════════════

/**
 * Enter a camera focus mode (tyres, front-wing, rear-wing).
 * Saves current camera if not already in a focus.
 * Only animates if switching to a different focus mode.
 */
function enterCameraFocus(mode) {
  // Already in this focus mode — skip camera animation
  if (state.cameraFocusMode === mode) return;

  // Save camera if entering from no-focus state
  if (state.cameraFocusMode === null) {
    state.savedCamera = {
      position: camera.position.clone(),
      target: controls.target.clone(),
    };
  }

  state.cameraFocusMode = mode;

  // Pause car spin during focus for stable viewing
  state.carSpinPaused = true;

  // Try to compute dynamic camera from the mesh group bounding box
  const cam = computeFocusCamera(mode);

  animateCameraTo(cam.position, cam.target, 0.018);
}

/**
 * Exit camera focus mode and restore the saved camera position.
 * Called when switching to color/DNA or non-focus categories.
 */
function exitCameraFocus() {
  if (state.cameraFocusMode === null) return;

  state.cameraFocusMode = null;
  state.carSpinPaused = false; // Resume car spin

  if (state.savedCamera) {
    animateCameraTo(
      state.savedCamera.position,
      state.savedCamera.target,
      0.022
    );
    state.savedCamera = null;
  }
}
/**
 * Compute a camera position/target dynamically based on the bounding box
 * of the mesh group for the given focus mode, in world space.
 * Accounts for car's current Y-rotation so the camera always
 * frames the part correctly regardless of spin angle.
 */
function computeFocusCamera(mode) {
  const car = CARS[state.currentCarIndex];
  const modelData = state.loadedModels[car.id];
  if (!modelData?.interactiveMeshes) {
    switch (mode) {
      case 'tyres':      return CAMERA_TYRES;
      case 'front-wing': return CAMERA_FRONT_WING;
      case 'rear-wing':  return CAMERA_REAR_WING;
      default:           return CAMERA_TYRES;
    }
  }

  let meshes;
  switch (mode) {
    case 'tyres':      meshes = modelData.interactiveMeshes.tyres; break;
    case 'front-wing': meshes = modelData.interactiveMeshes.frontWing; break;
    case 'rear-wing':  meshes = modelData.interactiveMeshes.rearWing; break;
    default:           meshes = [];
  }

  if (meshes.length === 0) {
    switch (mode) {
      case 'tyres':      return CAMERA_TYRES;
      case 'front-wing': return CAMERA_FRONT_WING;
      case 'rear-wing':  return CAMERA_REAR_WING;
      default:           return CAMERA_TYRES;
    }
  }

  // For tyres: zoom into a single tyre, not all four
  const focusMeshes = (mode === 'tyres' && meshes.length > 0) ? [meshes[0]] : meshes;

  // Compute world-space bounding box of the target meshes
  const bbox = new THREE.Box3();
  focusMeshes.forEach((mesh) => {
    mesh.traverse((child) => {
      if (child.isMesh) {
        child.updateWorldMatrix(true, false);
        bbox.union(new THREE.Box3().setFromObject(child));
      }
    });
    if (mesh.isMesh) {
      mesh.updateWorldMatrix(true, false);
      bbox.union(new THREE.Box3().setFromObject(mesh));
    }
  });

  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  bbox.getCenter(center);
  bbox.getSize(size);

  // Pull-back distance — tight but leaves some margin
  const maxDim = Math.max(size.x, size.y, size.z, 0.3);
  const dist = Math.max(maxDim * 1.5, 1.8); // At least 1.8m away

  let camPos;
  switch (mode) {
    case 'tyres':
      // Low side angle — tight on the tyre compound
      camPos = new THREE.Vector3(
        center.x + dist * 0.55,
        center.y + dist * 0.25,
        center.z + dist * 0.35
      );
      break;
    case 'front-wing':
      // Front-quarter view, slightly above nose level
      camPos = new THREE.Vector3(
        center.x + dist * 0.4,
        center.y + dist * 0.45,
        center.z + dist * 0.85
      );
      break;
    case 'rear-wing':
      // Behind and above, tight on the DRS flap
      camPos = new THREE.Vector3(
        center.x + dist * 0.3,
        center.y + dist * 0.35,
        center.z - dist * 0.55
      );
      break;
    default:
      camPos = new THREE.Vector3(
        center.x + dist,
        center.y + dist * 0.4,
        center.z + dist
      );
  }

  return {
    position: camPos,
    target: center.clone(),
  };
}

// ═══════════════════════════════════════════════════════════════
// 3D CLICK-TO-FOCUS RAYCASTER
// ═══════════════════════════════════════════════════════════════

const raycaster = new THREE.Raycaster();
const clickMouse = new THREE.Vector2();

/**
 * Determine which part category a clicked mesh belongs to.
 * Walks up the parent chain and checks against detected interactive meshes.
 */
function identifyClickedPart(clickedMesh) {
  const car = CARS[state.currentCarIndex];
  const modelData = state.loadedModels[car.id];
  if (!modelData?.interactiveMeshes) return null;

  const { tyres, frontWing, rearWing } = modelData.interactiveMeshes;

  // Check if the clicked mesh (or any ancestor) is in one of the groups
  let node = clickedMesh;
  while (node) {
    if (tyres.some(m => m === node || isDescendantOf(clickedMesh, m))) return 'tyres';
    if (frontWing.some(m => m === node || isDescendantOf(clickedMesh, m))) return 'front-wing';
    if (rearWing.some(m => m === node || isDescendantOf(clickedMesh, m))) return 'rear-wing';
    node = node.parent;
  }

  return null;
}

function isDescendantOf(child, parent) {
  let node = child;
  while (node) {
    if (node === parent) return true;
    node = node.parent;
  }
  return false;
}

function setupClickToFocus() {
  const canvas = renderer.domElement;
  let pointerDownPos = null;

  // Track pointer down position to distinguish click vs. drag
  canvas.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  });

  canvas.addEventListener('pointerup', (e) => {
    if (!pointerDownPos) return;

    // Only count as a click if the pointer didn't move much (not a drag/orbit)
    const dx = e.clientX - pointerDownPos.x;
    const dy = e.clientY - pointerDownPos.y;
    if (Math.sqrt(dx * dx + dy * dy) > 5) {
      pointerDownPos = null;
      return;
    }
    pointerDownPos = null;

    if (!state.currentModel || !state.garageOpen) return;

    // Convert to normalized device coordinates
    const rect = canvas.getBoundingClientRect();
    clickMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    clickMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(clickMouse, camera);

    // Intersect only with the car model
    const intersects = raycaster.intersectObject(state.currentModel, true);

    if (intersects.length > 0) {
      const hitMesh = intersects[0].object;
      const part = identifyClickedPart(hitMesh);

      if (part) {
        enterCameraFocus(part);
      } else if (state.cameraFocusMode !== null) {
        // Clicked on car body (non-interactive part) — exit focus
        exitCameraFocus();
      }
    } else if (state.cameraFocusMode !== null) {
      // Clicked on empty space — exit focus
      exitCameraFocus();
    }
  });
}

// ═══════════════════════════════════════════════════════════════
// EMISSIVE HOVER HIGHLIGHTING
// ═══════════════════════════════════════════════════════════════

const HIGHLIGHT_COLOR = new THREE.Color(0x863bff);
const HIGHLIGHT_INTENSITY = 0.12;

/**
 * Apply subtle emissive glow to a set of mesh groups.
 * Skips materials that already have an active tyre compound emissive.
 */
function highlightMeshes(meshGroups) {
  clearHighlights();
  if (!meshGroups || meshGroups.length === 0) return;

  meshGroups.forEach((group) => {
    group.traverse((child) => {
      if (!child.isMesh) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((mat) => {
        // Skip materials that already have tyre compound emissive
        if (mat.emissiveIntensity > 0.1 && mat._savedEmissive === undefined) {
          return;
        }
        if (mat._savedEmissive === undefined) {
          mat._savedEmissive = mat.emissive ? mat.emissive.clone() : new THREE.Color(0);
          mat._savedEmissiveIntensity = mat.emissiveIntensity || 0;
        }
        mat.emissive = HIGHLIGHT_COLOR.clone();
        mat.emissiveIntensity = HIGHLIGHT_INTENSITY;
        mat.needsUpdate = true;
        state.highlightedMeshes.push(mat);
      });
    });
  });
}

/**
 * Clear all emissive highlights, restoring original values.
 */
function clearHighlights() {
  state.highlightedMeshes.forEach((mat) => {
    if (mat._savedEmissive !== undefined) {
      mat.emissive.copy(mat._savedEmissive);
      mat.emissiveIntensity = mat._savedEmissiveIntensity;
      delete mat._savedEmissive;
      delete mat._savedEmissiveIntensity;
      mat.needsUpdate = true;
    }
  });
  state.highlightedMeshes = [];
}

// ═══════════════════════════════════════════════════════════════
// SHOWCASE MODE
// ═══════════════════════════════════════════════════════════════

function enterShowcase() {
  if (state.showcaseMode) return;
  state.showcaseMode = true;

  const car = CARS[state.currentCarIndex];
  const configuratorUI = $('configurator-ui');
  const showcaseOverlay = $('showcase-overlay');

  // Hide configurator controls
  configuratorUI.classList.add('showcase-active');

  // Populate showcase panel
  $('showcase-team').textContent = car.team;
  $('showcase-name').textContent = car.name;
  $('showcase-primary-swatch').style.background = state.primaryColor;
  $('showcase-primary-val').textContent = state.primaryColor.toUpperCase();
  $('showcase-secondary-swatch').style.background = state.secondaryColor;
  $('showcase-secondary-val').textContent = state.secondaryColor.toUpperCase();
  $('showcase-front-wing').textContent = capitalize(state.frontWing);
  $('showcase-rear-wing').textContent = capitalize(state.rearWing);
  $('showcase-tire').textContent = capitalize(state.tireCompound);
  $('showcase-driver-num').textContent = `#${state.driverNumber}`;
  $('showcase-pu').textContent = CAR_SPECS[car.id]?.pu || 'N/A';

  // Show showcase panel
  setTimeout(() => {
    showcaseOverlay.classList.add('visible');
  }, 300);

  // Move camera to showcase position
  animateCameraTo(CAMERA_SHOWCASE.position, CAMERA_SHOWCASE.target, 0.02);
  controls.autoRotateSpeed = 0.6;
}

function exitShowcase() {
  if (!state.showcaseMode) return;
  state.showcaseMode = false;

  const configuratorUI = $('configurator-ui');
  const showcaseOverlay = $('showcase-overlay');

  // Hide showcase panel
  showcaseOverlay.classList.remove('visible');

  // Restore configurator
  setTimeout(() => {
    configuratorUI.classList.remove('showcase-active');
  }, 400);

  // Move camera back
  animateCameraTo(CAMERA_DEFAULT.position, CAMERA_DEFAULT.target, 0.025);
  controls.autoRotateSpeed = 1.2;
}

function capitalize(str) {
  return str.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

// ═══════════════════════════════════════════════════════════════
// DISPLAY CAR
// ═══════════════════════════════════════════════════════════════

function displayCar(index) {
  const car = CARS[index];
  const modelData = state.loadedModels[car.id];
  if (!modelData) return;

  // Clear highlights before removing model
  clearHighlights();

  // Remove current model from scene
  if (state.currentModel) {
    scene.remove(state.currentModel);
  }

  // Add new model
  state.currentModel = modelData.scene;
  state.currentModel.rotation.y = 0;               // Reset spin
  scene.add(state.currentModel);

  // Auto-detect interactive meshes if not cached
  if (!modelData.interactiveMeshes) {
    modelData.interactiveMeshes = detectInteractiveMeshes(modelData.scene);
    console.log(`[${car.name}] Detected meshes:`, {
      tyres: modelData.interactiveMeshes.tyres.map(n => n.name),
      frontWing: modelData.interactiveMeshes.frontWing.map(n => n.name),
      rearWing: modelData.interactiveMeshes.rearWing.map(n => n.name),
    });
  }

  // Reset colors to team defaults
  state.primaryColor = car.primary;
  state.secondaryColor = car.secondary;

  // Apply colors to model
  applyColors();


  // Update all UI elements
  updateUI(car, index);

  // Refresh debug panel if visible
  if (state.debugVisible) {
    buildDebugPanel();
  }

  // Reset camera focus
  state.cameraFocusMode = null;
  state.savedCamera = null;
}

// ═══════════════════════════════════════════════════════════════
// DNA NAVIGATION
// ═══════════════════════════════════════════════════════════════

function navigateCar(direction) {
  if (state.isTransitioning) return;

  const newIndex =
    (state.currentCarIndex + direction + CARS.length) % CARS.length;
  const newCar = CARS[newIndex];

  // Check if model is loaded
  if (!state.loadedModels[newCar.id]) {
    showModelLoading();
    // Wait for it to load, then switch
    const waitForLoad = setInterval(() => {
      if (state.loadedModels[newCar.id]) {
        clearInterval(waitForLoad);
        hideModelLoading();
        performSwitch(newIndex);
      }
    }, 200);
    return;
  }

  performSwitch(newIndex);
}

function performSwitch(newIndex) {
  state.isTransitioning = true;

  const flash = $('transition-flash');
  flash.classList.add('active');

  setTimeout(() => {
    state.currentCarIndex = newIndex;
    displayCar(newIndex);

    setTimeout(() => {
      flash.classList.remove('active');
      state.isTransitioning = false;
    }, 80);
  }, 220);
}

// ═══════════════════════════════════════════════════════════════
// UI UPDATES
// ═══════════════════════════════════════════════════════════════

function updateUI(car, index) {
  // Car info panel
  $('car-name').textContent = car.name;
  $('car-team').textContent = car.team;
  $('car-index').textContent = `${index + 1} / ${CARS.length}`;

  // Color pickers
  $('primary-color').value = normalizeHex(car.primary);
  $('primary-hex').textContent = car.primary.toUpperCase();
  $('secondary-color').value = normalizeHex(car.secondary);
  $('secondary-hex').textContent = car.secondary.toUpperCase();

  // Reset tire compound to soft
  state.tireCompound = 'soft';
  document.querySelectorAll('.tire-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.compound === 'soft');
  });

  // Reset wing selections
  $('front-wing-options').querySelectorAll('.option-btn').forEach((btn, i) => {
    btn.classList.toggle('active', i === 0);
  });
  $('rear-wing-options').querySelectorAll('.option-btn').forEach((btn, i) => {
    btn.classList.toggle('active', i === 0);
  });
  state.frontWing = 'standard';
  state.rearWing = 'standard';

  // Reset driver number
  $('driver-number').value = 1;
  state.driverNumber = 1;
}

function normalizeHex(hex) {
  // Ensure 7-char hex for <input type="color">
  if (hex.length === 4) {
    return '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
  }
  return hex;
}

// ═══════════════════════════════════════════════════════════════
// LOADING UI
// ═══════════════════════════════════════════════════════════════

function updateLoadingProgress(pct) {
  const bar = $('btn-progress');
  if (bar) bar.style.width = `${pct}%`;
}

function enableEnterButton() {
  const btn = $('enter-btn');
  btn.disabled = false;
  btn.querySelector('.btn-text').textContent = 'ENTER GARAGE';
  const bar = $('btn-progress');
  bar.style.width = '100%';
  setTimeout(() => (bar.style.opacity = '0'), 600);
}

function showModelLoading() {
  $('model-loading').classList.add('visible');
}

function hideModelLoading() {
  $('model-loading').classList.remove('visible');
}

// ═══════════════════════════════════════════════════════════════
// GARAGE DOOR ANIMATION
// ═══════════════════════════════════════════════════════════════

function openGarage() {
  if (state.garageOpen) return;
  state.garageOpen = true;

  const garageDoor = $('garage-door');
  const landingContent = $('landing-content');
  const landingScreen = $('landing-screen');
  const configuratorUI = $('configurator-ui');

  // Fade out branding
  landingContent.style.opacity = '0';
  landingContent.style.pointerEvents = 'none';

  // Open the garage door
  setTimeout(() => {
    garageDoor.classList.add('open');
  }, 300);

  // After door opens, reveal configurator
  setTimeout(() => {
    landingScreen.classList.add('hidden');
    landingScreen.style.pointerEvents = 'none';
    configuratorUI.classList.add('visible');

    // Display the first car
    displayCar(0);
  }, 1400);
}

// ═══════════════════════════════════════════════════════════════
// EVENT LISTENERS
// ═══════════════════════════════════════════════════════════════

function setupEventListeners() {
  // Enter Garage button
  $('enter-btn').addEventListener('click', openGarage);

  // Primary color
  $('primary-color').addEventListener('input', (e) => {
    state.primaryColor = e.target.value;
    $('primary-hex').textContent = e.target.value.toUpperCase();
    applyColors();
  });

  // Secondary color
  $('secondary-color').addEventListener('input', (e) => {
    state.secondaryColor = e.target.value;
    $('secondary-hex').textContent = e.target.value.toUpperCase();
    applyColors();
  });

  // Tire compound — with camera focus
  $('tire-options').addEventListener('click', (e) => {
    const btn = e.target.closest('.tire-btn');
    if (!btn) return;
    document
      .querySelectorAll('.tire-btn')
      .forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.tireCompound = btn.dataset.compound;

    // Camera focus (only animates on first entry)
    enterCameraFocus('tyres');

    applyColors();
  });

  // Front wing — with camera focus
  $('front-wing-options').addEventListener('click', (e) => {
    const btn = e.target.closest('.option-btn');
    if (!btn) return;
    $('front-wing-options')
      .querySelectorAll('.option-btn')
      .forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.frontWing = btn.dataset.value;

    // Camera focus
    enterCameraFocus('front-wing');
  });

  // Rear wing — with camera focus
  $('rear-wing-options').addEventListener('click', (e) => {
    const btn = e.target.closest('.option-btn');
    if (!btn) return;
    $('rear-wing-options')
      .querySelectorAll('.option-btn')
      .forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.rearWing = btn.dataset.value;

    // Camera focus
    enterCameraFocus('rear-wing');
  });

  // Exit camera focus when interacting with colors
  $('primary-color').addEventListener('focus', () => exitCameraFocus());
  $('secondary-color').addEventListener('focus', () => exitCameraFocus());

  // Hover highlighting on sidebar sections
  const setupHover = (sectionEl, getMeshes) => {
    if (!sectionEl) return;
    sectionEl.addEventListener('mouseenter', () => {
      const car = CARS[state.currentCarIndex];
      const modelData = state.loadedModels[car.id];
      if (!modelData?.interactiveMeshes) return;
      highlightMeshes(getMeshes(modelData.interactiveMeshes));
    });
    sectionEl.addEventListener('mouseleave', () => clearHighlights());
  };

  // Find sections by data-focus attribute
  document.querySelectorAll('[data-focus]').forEach((section) => {
    const focusType = section.dataset.focus;
    if (focusType === 'tyres') {
      setupHover(section, (m) => m.tyres);
    } else if (focusType === 'front-wing') {
      setupHover(section, (m) => m.frontWing);
    } else if (focusType === 'rear-wing') {
      setupHover(section, (m) => m.rearWing);
    }
  });

  // Driver number
  $('num-minus').addEventListener('click', () => {
    const input = $('driver-number');
    const val = Math.max(1, parseInt(input.value || '1') - 1);
    input.value = val;
    state.driverNumber = val;
  });

  $('num-plus').addEventListener('click', () => {
    const input = $('driver-number');
    const val = Math.min(99, parseInt(input.value || '1') + 1);
    input.value = val;
    state.driverNumber = val;
  });

  $('driver-number').addEventListener('change', (e) => {
    const val = Math.min(99, Math.max(1, parseInt(e.target.value) || 1));
    e.target.value = val;
    state.driverNumber = val;
  });

  // DNA navigation
  $('dna-up').addEventListener('click', () => navigateCar(-1));
  $('dna-down').addEventListener('click', () => navigateCar(1));

  // FINISH button
  $('finish-btn').addEventListener('click', enterShowcase);

  // Back to Garage button
  $('back-to-garage').addEventListener('click', exitShowcase);

  // Keyboard navigation
  window.addEventListener('keydown', (e) => {
    // Debug panel toggle (D key)
    if (e.key === 'd' || e.key === 'D') {
      if (e.target.tagName === 'INPUT') return;
      toggleDebugPanel();
      return;
    }

    // Escape exits showcase
    if (e.key === 'Escape' && state.showcaseMode) {
      exitShowcase();
      return;
    }

    // Reset camera (R key)
    if ((e.key === 'r' || e.key === 'R') && !state.showcaseMode) {
      if (e.target.tagName === 'INPUT') return;
      animateCameraTo(CAMERA_DEFAULT.position, CAMERA_DEFAULT.target);
      return;
    }

    if (!state.garageOpen || state.showcaseMode) return;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      navigateCar(-1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      navigateCar(1);
    }
  });
}

// ═══════════════════════════════════════════════════════════════
// ANIMATION LOOP
// ═══════════════════════════════════════════════════════════════

const CAR_SPIN_SPEED = 0.3;       // Radians per second — smooth showcase rotation

function animate() {
  requestAnimationFrame(animate);

  // Update camera animation if active
  updateCameraAnimation();

  // Animate garage environment
  if (garageAnimator) garageAnimator(performance.now());

  // ── Car auto-rotation ────────────────────────────────────────
  if (state.currentModel && !state.carSpinPaused) {
    state.currentModel.rotation.y += CAR_SPIN_SPEED * (1 / 60);
  }

  controls.update();
  renderer.render(scene, camera);
}

// ═══════════════════════════════════════════════════════════════
// INITIALIZATION
// ═══════════════════════════════════════════════════════════════

function init() {
  initThreeJS();
  setupClickToFocus();  // 3D click-to-zoom on tyres/wings
  setupEventListeners();
  animate();
  loadAllModels();
}

// Start when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
