/**
 * Dump GLTF node hierarchy with parent-child relationships
 * to identify wing groups for rotation
 */
import { readFile } from 'fs/promises';
import { join } from 'path';

const MODELS = [
  { name: 'Red Bull RB20', file: 'dist/models/redbull_rb20.glb' },
  { name: 'Ferrari SF-24', file: 'dist/models/ferrari_sf24.glb' },
  { name: 'Mercedes W15', file: 'dist/models/mercedes_w15.glb' },
  { name: 'McLaren MCL38', file: 'dist/models/mclaren_mcl38.glb' },
];

for (const model of MODELS) {
  console.log(`\n${'='.repeat(70)}`);
  console.log(`  ${model.name} — Node Hierarchy`);
  console.log(`${'='.repeat(70)}`);
  
  try {
    const buffer = await readFile(join(process.cwd(), model.file));
    const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    
    const chunk0Length = view.getUint32(12, true);
    const jsonBytes = buffer.slice(20, 20 + chunk0Length);
    const gltf = JSON.parse(jsonBytes.toString('utf8'));
    
    if (!gltf.nodes) continue;
    
    // Build parent map
    const parentOf = {};
    gltf.nodes.forEach((node, i) => {
      if (node.children) {
        node.children.forEach(childIdx => {
          parentOf[childIdx] = i;
        });
      }
    });
    
    // Find wing-related nodes (search by name keywords)
    const wingKeywords = ['wing', 'flap', 'drs', 'aero', 'front_', 'rear_', 'endplate', 'nose'];
    
    console.log(`\n  WING-RELATED NODES:`);
    gltf.nodes.forEach((node, i) => {
      const name = (node.name || '').toLowerCase();
      const isWing = wingKeywords.some(kw => name.includes(kw));
      if (isWing) {
        const hasMesh = node.mesh !== undefined;
        const meshName = hasMesh ? gltf.meshes[node.mesh]?.name : null;
        const parent = parentOf[i] !== undefined ? gltf.nodes[parentOf[i]]?.name : null;
        const childCount = node.children ? node.children.length : 0;
        const translation = node.translation ? `pos=[${node.translation.map(v=>v.toFixed(3))}]` : '';
        const rotation = node.rotation ? `rot=[${node.rotation.map(v=>v.toFixed(3))}]` : '';
        console.log(`    [${i}] "${node.name}" parent="${parent}" mesh=${meshName||'—'} children=${childCount} ${translation} ${rotation}`);
      }
    });
    
    // Print top-level scene structure (first 2 levels)
    console.log(`\n  SCENE STRUCTURE (top 3 levels):`);
    const scenes = gltf.scenes || [{ nodes: [0] }];
    const rootNodes = scenes[0]?.nodes || [0];
    
    function printNode(idx, depth, maxDepth) {
      if (depth > maxDepth || !gltf.nodes[idx]) return;
      const node = gltf.nodes[idx];
      const indent = '    ' + '  '.repeat(depth);
      const hasMesh = node.mesh !== undefined;
      const meshName = hasMesh ? `→ mesh="${gltf.meshes[node.mesh]?.name}"` : '';
      const childCount = node.children ? node.children.length : 0;
      console.log(`${indent}[${idx}] "${node.name || '(unnamed)'}" ${meshName} ${childCount > 0 ? `(${childCount} children)` : ''}`);
      if (node.children) {
        node.children.forEach(c => printNode(c, depth + 1, maxDepth));
      }
    }
    
    rootNodes.forEach(r => printNode(r, 0, 3));
    
  } catch (e) {
    console.error(`  Error: ${e.message}`);
  }
}
