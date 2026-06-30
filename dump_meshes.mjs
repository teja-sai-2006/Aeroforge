/**
 * Dump mesh and material names from GLB files
 * Uses Three.js GLTFLoader in Node.js context
 */
import { readFile } from 'fs/promises';
import { join } from 'path';

// We'll parse the GLB binary directly to extract mesh/material names
// GLB format: 12-byte header, then chunks

const MODELS = [
  { name: 'Red Bull RB20', file: 'dist/models/redbull_rb20.glb' },
  { name: 'Ferrari SF-24', file: 'dist/models/ferrari_sf24.glb' },
  { name: 'Mercedes W15', file: 'dist/models/mercedes_w15.glb' },
  { name: 'McLaren MCL38', file: 'dist/models/mclaren_mcl38.glb' },
];

for (const model of MODELS) {
  console.log(`\n${'='.repeat(70)}`);
  console.log(`  ${model.name}`);
  console.log(`${'='.repeat(70)}`);
  
  try {
    const buffer = await readFile(join(process.cwd(), model.file));
    const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    
    // GLB Header: magic(4) + version(4) + length(4)
    const magic = view.getUint32(0, true);
    if (magic !== 0x46546C67) { // 'glTF'
      console.log('  Not a valid GLB file');
      continue;
    }
    
    // First chunk: JSON
    const chunk0Length = view.getUint32(12, true);
    const chunk0Type = view.getUint32(16, true);
    
    if (chunk0Type !== 0x4E4F534A) { // 'JSON'
      console.log('  First chunk is not JSON');
      continue;
    }
    
    const jsonBytes = buffer.slice(20, 20 + chunk0Length);
    const gltf = JSON.parse(jsonBytes.toString('utf8'));
    
    // Extract mesh names
    if (gltf.meshes) {
      console.log(`\n  MESHES (${gltf.meshes.length}):`);
      gltf.meshes.forEach((mesh, i) => {
        console.log(`    [${i}] ${mesh.name || '(unnamed)'}`);
      });
    }
    
    // Extract node names (often more descriptive)
    if (gltf.nodes) {
      console.log(`\n  NODES (${gltf.nodes.length}):`);
      gltf.nodes.forEach((node, i) => {
        const hasMesh = node.mesh !== undefined;
        if (hasMesh) {
          const meshName = gltf.meshes[node.mesh]?.name || '(unnamed mesh)';
          console.log(`    [${i}] NODE="${node.name || '(unnamed)'}" → MESH="${meshName}"`);
        }
      });
    }
    
    // Extract material names with colors
    if (gltf.materials) {
      console.log(`\n  MATERIALS (${gltf.materials.length}):`);
      gltf.materials.forEach((mat, i) => {
        let colorInfo = '';
        if (mat.pbrMetallicRoughness?.baseColorFactor) {
          const [r, g, b, a] = mat.pbrMetallicRoughness.baseColorFactor;
          const hexR = Math.round(r * 255).toString(16).padStart(2, '0');
          const hexG = Math.round(g * 255).toString(16).padStart(2, '0');
          const hexB = Math.round(b * 255).toString(16).padStart(2, '0');
          colorInfo = ` color=#${hexR}${hexG}${hexB}`;
        }
        if (mat.pbrMetallicRoughness?.baseColorTexture !== undefined) {
          colorInfo += ' [HAS_TEXTURE]';
        }
        const metalness = mat.pbrMetallicRoughness?.metallicFactor ?? 'default';
        const roughness = mat.pbrMetallicRoughness?.roughnessFactor ?? 'default';
        console.log(`    [${i}] "${mat.name || '(unnamed)'}"${colorInfo}  metal=${metalness} rough=${roughness}`);
      });
    }
    
  } catch (e) {
    console.error(`  Error: ${e.message}`);
  }
}

console.log('\n\nDONE!');
