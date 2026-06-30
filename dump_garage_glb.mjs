import { readFile } from 'fs/promises';

const file = 'asphalt_6_garage.glb';
const buffer = await readFile(file);
const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);

const chunk0Length = view.getUint32(12, true);
const jsonBytes = buffer.slice(20, 20 + chunk0Length);
const gltf = JSON.parse(jsonBytes.toString('utf8'));

console.log('=== GLTF ASSET ===');
console.log(JSON.stringify(gltf.asset, null, 2));
console.log('\n=== SCENE NODES (all) ===');
if (gltf.nodes) {
  gltf.nodes.forEach((node, i) => {
    const pos = node.translation ? `pos=[${node.translation.map(v=>v.toFixed(2)).join(',')}]` : '';
    const rot = node.rotation ? `rot=[${node.rotation.map(v=>v.toFixed(3)).join(',')}]` : '';
    const scl = node.scale ? `scl=[${node.scale.map(v=>v.toFixed(3)).join(',')}]` : '';
    const hasMesh = node.mesh !== undefined;
    const meshName = hasMesh ? `mesh="${gltf.meshes[node.mesh]?.name}"` : '';
    const kids = node.children ? `children=${node.children.join(',')}` : '';
    console.log(`  [${i}] "${node.name || '(unnamed)'}" ${pos} ${rot} ${scl} ${meshName} ${kids}`);
  });
}

console.log('\n=== MESHES ===');
if (gltf.meshes) {
  gltf.meshes.forEach((m, i) => {
    console.log(`  [${i}] "${m.name}" primitives=${m.primitives.length}`);
  });
}

// Look for circular/turntable/car-related node names
console.log('\n=== KEYWORDS SEARCH (circle, turntable, platform, car, disc, round) ===');
const keywords = ['circle', 'turntable', 'platform', 'car', 'disc', 'round', 'lift', 'center', 'stage', 'spin'];
if (gltf.nodes) {
  gltf.nodes.forEach((node, i) => {
    const name = (node.name || '').toLowerCase();
    if (keywords.some(k => name.includes(k))) {
      const pos = node.translation ? `pos=[${node.translation.map(v=>v.toFixed(2)).join(',')}]` : '';
      const scl = node.scale ? `scl=[${node.scale.map(v=>v.toFixed(3)).join(',')}]` : '';
      console.log(`  [${i}] "${node.name}" ${pos} ${scl}`);
    }
  });
}
