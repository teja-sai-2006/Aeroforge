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
  console.log(`  ${model.name} — ALL MATERIALS`);
  console.log(`${'='.repeat(70)}`);
  
  const buffer = await readFile(join(process.cwd(), model.file));
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const chunk0Length = view.getUint32(12, true);
  const jsonBytes = buffer.slice(20, 20 + chunk0Length);
  const gltf = JSON.parse(jsonBytes.toString('utf8'));

  if (gltf.materials) {
    gltf.materials.forEach((mat, i) => {
      let colorInfo = '';
      if (mat.pbrMetallicRoughness?.baseColorFactor) {
        const [r, g, b] = mat.pbrMetallicRoughness.baseColorFactor;
        const hex = '#' + [r,g,b].map(v => Math.round(v*255).toString(16).padStart(2,'0')).join('');
        colorInfo = ` color=${hex}`;
      }
      const hasTex = mat.pbrMetallicRoughness?.baseColorTexture !== undefined ? ' [TEX]' : '';
      console.log(`  [${i}] "${mat.name || '(unnamed)'}${colorInfo}${hasTex}`);
    });
  }
}
console.log('\nDONE!');
