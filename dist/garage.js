/* ═══════════════════════════════════════════════════════════════
   AEROFORGE — F1 Garage Environment
   Uses the asphalt_6_garage.glb 3D model as the environment.
   The car rotates on the circular turntable in the garage.
   ═══════════════════════════════════════════════════════════════ */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ═══════════════════════════════════════════════════════════════
// TURNTABLE POSITION
// From GLB analysis (units: cm, converted to meters by scale 0.01):
//   Turntable mesh center: (1280.93, 0.00, 2086.63) cm
//   → After scale 0.01: (12.8093, 0, 20.8663) meters
// We offset the garage so the turntable sits at world origin (0, 0, 0)
// which is where the F1 car model is placed.
// ═══════════════════════════════════════════════════════════════
const GARAGE_SCALE = 0.01;

// ── CIRCULAR PLATFORM (from GLB bounding box analysis) ─────────────
// mesh[10] "mesh_10_41" — the large circular white floor disc:
//   center_cm = (-493.65, 11.63, 1726.92)
//   size_cm   = (1868.53, 23.51, 1868.53)   → radius ≈ 9.34 m after scale
//
// Offset = -center_cm * scale  →  so the disc center lands at world (0,0,0)
// Y offset also lowers the platform floor to Y≈0 (where the car sits).
const CIRCLE_CENTER_CM = new THREE.Vector3(-493.65, 11.63, 1726.92);
const GARAGE_OFFSET = CIRCLE_CENTER_CM.clone().multiplyScalar(-GARAGE_SCALE);
// GARAGE_OFFSET ≈ (4.9365, -0.1163, -17.2692)

/**
 * Build the F1 garage environment using the asphalt_6_garage.glb model.
 *
 * @param {THREE.Scene} scene — The main Three.js scene.
 * @returns {{ garageGroup: THREE.Group, animateGarage: Function, promise: Promise }}
 */
export function buildGarage(scene) {
  const garageGroup = new THREE.Group();
  garageGroup.name = 'F1_Garage_GLB';
  scene.add(garageGroup);

  // ── LIGHTING ──────────────────────────────────────────────────
  // Ambient fill — low, warm-neutral
  const ambient = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambient);

  // Hemisphere — warm ceiling / cool floor
  const hemi = new THREE.HemisphereLight(0xfaf0e6, 0x0a0a14, 0.35);
  scene.add(hemi);

  // Key overhead light over turntable
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
  keyLight.position.set(2, 8, 3);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 30;
  keyLight.shadow.camera.left = -6;
  keyLight.shadow.camera.right = 6;
  keyLight.shadow.camera.top = 6;
  keyLight.shadow.camera.bottom = -6;
  keyLight.shadow.bias = -0.001;
  scene.add(keyLight);

  // Fill light from the left
  const fillLight = new THREE.DirectionalLight(0xc5d8ff, 0.8);
  fillLight.position.set(-5, 4, -2);
  scene.add(fillLight);

  // Rim light from back-right
  const rimLight = new THREE.DirectionalLight(0xff4a1a, 0.5);
  rimLight.position.set(4, 3, -6);
  scene.add(rimLight);

  // Subtle floor bounce light
  const bounceLight = new THREE.PointLight(0x223344, 0.6, 12);
  bounceLight.position.set(0, 0.3, 0);
  scene.add(bounceLight);

  // ── LOAD GARAGE GLB ──────────────────────────────────────────
  const loader = new GLTFLoader();
  const loadPromise = new Promise((resolve, reject) => {
    loader.load(
      'asphalt_6_garage.glb',
      (gltf) => {
        const garageScene = gltf.scene;

        // Scale from cm to meters
        garageScene.scale.setScalar(GARAGE_SCALE);

        // Offset so the circular turntable aligns with world origin
        garageScene.position.copy(GARAGE_OFFSET);

        // Enable shadows and improve materials
        garageScene.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;

            // Boost material quality for each mesh
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            mats.forEach((mat) => {
              if (!mat) return;
              // Slightly increase metalness for a premium look
              if (mat.metalness !== undefined && mat.metalness < 0.1) {
                mat.metalness = 0.1;
              }
              // Reduce roughness a little for reflections
              if (mat.roughness !== undefined && mat.roughness > 0.8) {
                mat.roughness = 0.8;
              }
              mat.needsUpdate = true;
            });
          }
        });

        garageGroup.add(garageScene);
        console.log('[Garage] asphalt_6_garage.glb loaded successfully');
        resolve(garageGroup);
      },
      (xhr) => {
        if (xhr.total > 0) {
          const pct = Math.round((xhr.loaded / xhr.total) * 100);
          console.log(`[Garage] Loading: ${pct}%`);
        }
      },
      (err) => {
        console.error('[Garage] Failed to load garage GLB:', err);
        reject(err);
      }
    );
  });

  // No per-frame animation needed (no procedural screens)
  const animateGarage = () => {};

  return { garageGroup, animateGarage, promise: loadPromise };
}
