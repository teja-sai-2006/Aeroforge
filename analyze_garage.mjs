/**
 * Analyze the garage GLB to find the circular turntable/platform
 * by checking mesh bounding box positions and sizes.
 */
import { readFile } from 'fs/promises';

const file = 'asphalt_6_garage.glb';
const buffer = await readFile(file);
const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);

const chunk0Length = view.getUint32(12, true);
const jsonBytes = buffer.slice(20, 20 + chunk0Length);
const gltf = JSON.parse(jsonBytes.toString('utf8'));

// Find binary chunk
let binOffset = 20 + chunk0Length;
// align to 4 bytes
while (binOffset % 4 !== 0) binOffset++;
const chunk1Length = view.getUint32(binOffset, true);
// const chunk1Type = view.getUint32(binOffset + 4, true); // should be 0x004E4942 = BIN
const binData = buffer.slice(binOffset + 8, binOffset + 8 + chunk1Length);

function getAccessorData(accessorIndex) {
  const accessor = gltf.accessors[accessorIndex];
  const bufferView = gltf.bufferViews[accessor.bufferView];
  const byteOffset = (bufferView.byteOffset || 0) + (accessor.byteOffset || 0);
  const componentType = accessor.componentType; // 5126 = FLOAT
  const count = accessor.count;
  
  const typeComponents = { 'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16 };
  const numComponents = typeComponents[accessor.type] || 1;
  
  if (componentType === 5126) { // FLOAT32
    const result = [];
    for (let i = 0; i < count; i++) {
      const element = [];
      for (let j = 0; j < numComponents; j++) {
        element.push(new DataView(binData.buffer, binData.byteOffset + byteOffset + (i * numComponents + j) * 4, 4).getFloat32(0, true));
      }
      result.push(numComponents === 1 ? element[0] : element);
    }
    return result;
  }
  return [];
}

// For each mesh, compute bounding box
console.log('=== MESH BOUNDING BOXES ===');
if (gltf.meshes) {
  gltf.meshes.forEach((mesh, mi) => {
    mesh.primitives.forEach((prim, pi) => {
      const posAttr = prim.attributes.POSITION;
      if (posAttr === undefined) return;
      const accessor = gltf.accessors[posAttr];
      // Use min/max from accessor if available
      if (accessor.min && accessor.max) {
        const [minX, minY, minZ] = accessor.min;
        const [maxX, maxY, maxZ] = accessor.max;
        const cx = (minX + maxX) / 2;
        const cy = (minY + maxY) / 2;
        const cz = (minZ + maxZ) / 2;
        const sX = maxX - minX;
        const sY = maxY - minY;
        const sZ = maxZ - minZ;
        // Flag potentially circular: sX ≈ sZ (roughly equal), small sY
        const isRound = Math.abs(sX - sZ) / Math.max(sX, sZ, 0.001) < 0.2;
        const flag = isRound && sY < 1.5 ? '*** POSSIBLE TURNTABLE ***' : '';
        console.log(`  mesh[${mi}] "${mesh.name}": center=(${cx.toFixed(2)}, ${cy.toFixed(2)}, ${cz.toFixed(2)}) size=(${sX.toFixed(2)}, ${sY.toFixed(2)}, ${sZ.toFixed(2)}) ${flag}`);
      }
    });
  });
}

// Overall scene bounding box
console.log('\n=== OVERALL SCENE BOUNDS ===');
let globalMin = [Infinity, Infinity, Infinity];
let globalMax = [-Infinity, -Infinity, -Infinity];
if (gltf.meshes) {
  gltf.meshes.forEach((mesh) => {
    mesh.primitives.forEach((prim) => {
      const posAttr = prim.attributes.POSITION;
      if (posAttr === undefined) return;
      const accessor = gltf.accessors[posAttr];
      if (accessor.min && accessor.max) {
        for (let i = 0; i < 3; i++) {
          if (accessor.min[i] < globalMin[i]) globalMin[i] = accessor.min[i];
          if (accessor.max[i] > globalMax[i]) globalMax[i] = accessor.max[i];
        }
      }
    });
  });
}
console.log(`  Min: [${globalMin.map(v=>v.toFixed(2)).join(', ')}]`);
console.log(`  Max: [${globalMax.map(v=>v.toFixed(2)).join(', ')}]`);
const center = globalMin.map((v, i) => (v + globalMax[i]) / 2);
const size = globalMin.map((v, i) => globalMax[i] - v);
console.log(`  Center: [${center.map(v=>v.toFixed(2)).join(', ')}]`);
console.log(`  Size: [${size.map(v=>v.toFixed(2)).join(', ')}]`);
