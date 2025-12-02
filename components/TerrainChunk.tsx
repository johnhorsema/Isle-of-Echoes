
import React, { useMemo, useRef, useLayoutEffect } from 'react';
import * as THREE from 'three';
import { getTerrainHeight, getBiome, getMoisture, getNoiseInstance, BiomeType } from '../utils/noise';

interface TerrainChunkProps {
  position: [number, number, number];
  size: number;
  seed: string;
  chunkX: number;
  chunkZ: number;
  forcedBiome: BiomeType | null;
}

// Tree Definition
type TreeType = 'oak' | 'birch' | 'spruce' | 'darkOak' | 'acacia' | 'jungle' | 'cherry' | 'azalea' | 'mangrove' | 'cactus' | 'palm' | 'dead' | 'willow';

const TREE_PROPS: Record<TreeType, { trunk: string; leaf?: string; shape: 'round' | 'cone' | 'flat' | 'none'; scaleTrunk?: [number, number, number]; scaleLeaf?: [number, number, number] }> = {
  oak: { trunk: '#8B4513', leaf: '#4caf50', shape: 'round' },
  birch: { trunk: '#F5F5DC', leaf: '#8bc34a', shape: 'round' },
  spruce: { trunk: '#3E2723', leaf: '#2e7d32', shape: 'cone' },
  darkOak: { trunk: '#3E2723', leaf: '#1b5e20', shape: 'round' },
  acacia: { trunk: '#6D6D6D', leaf: '#A4C639', shape: 'flat' },
  jungle: { trunk: '#5D4037', leaf: '#1E6F25', shape: 'round', scaleTrunk: [1.2, 2.0, 1.2], scaleLeaf: [2.5, 2.5, 2.5] },
  cherry: { trunk: '#3E2723', leaf: '#FFC1CC', shape: 'round' },
  azalea: { trunk: '#8B4513', leaf: '#66BB6A', shape: 'round' },
  mangrove: { trunk: '#4E342E', leaf: '#558B2F', shape: 'round' },
  cactus: { trunk: '#558B2F', shape: 'none', scaleTrunk: [0.8, 1.5, 0.8] },
  palm: { trunk: '#8B4513', leaf: '#669933', shape: 'flat', scaleTrunk: [0.6, 2.5, 0.6], scaleLeaf: [2.2, 0.5, 2.2] },
  dead: { trunk: '#4a4a4a', shape: 'none', scaleTrunk: [0.6, 1.2, 0.6] },
  willow: { trunk: '#2d241e', leaf: '#3a4f3a', shape: 'round', scaleLeaf: [1.8, 1.2, 1.8] },
};

const AUTUMN_COLORS = ['#d65600', '#d68600', '#d6a800', '#c24206'];

export const TerrainChunk: React.FC<TerrainChunkProps> = ({ position, size, seed, chunkX, chunkZ, forcedBiome }) => {
  // Refs for Instanced Meshes
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const leafRoundRef = useRef<THREE.InstancedMesh>(null);
  const leafConeRef = useRef<THREE.InstancedMesh>(null);
  const leafFlatRef = useRef<THREE.InstancedMesh>(null);
  const rockRef = useRef<THREE.InstancedMesh>(null);
  const iceRef = useRef<THREE.InstancedMesh>(null);
  const vineRef = useRef<THREE.InstancedMesh>(null);

  const { 
    geometry, 
    trunkInstances, 
    leafRoundInstances, 
    leafConeInstances, 
    leafFlatInstances,
    rockTransforms,
    iceTransforms,
    vineInstances
  } = useMemo(() => {
    const segments = 32;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);
    
    const posAttribute = geo.attributes.position;
    const colorAttribute = new Float32Array(posAttribute.count * 3);
    
    // Instance data storage
    const tInstances: { matrix: THREE.Matrix4, color: THREE.Color }[] = [];
    const lrInstances: { matrix: THREE.Matrix4, color: THREE.Color }[] = [];
    const lcInstances: { matrix: THREE.Matrix4, color: THREE.Color }[] = [];
    const lfInstances: { matrix: THREE.Matrix4, color: THREE.Color }[] = [];
    const vInstances: { matrix: THREE.Matrix4, color: THREE.Color }[] = [];
    const rTransforms: THREE.Matrix4[] = [];
    const iTransforms: THREE.Matrix4[] = [];
    
    const dummy = new THREE.Object3D();
    
    // Noise for texture
    const noise = getNoiseInstance(seed);

    for (let i = 0; i < posAttribute.count; i++) {
      const x = posAttribute.getX(i) + position[0];
      const z = posAttribute.getZ(i) + position[2];
      
      const y = getTerrainHeight(x, z, seed);
      const moisture = getMoisture(x, z, seed);
      posAttribute.setY(i, y);

      let biome: BiomeType = forcedBiome || getBiome(y, moisture);
      const color = new THREE.Color();

      // High frequency noise for texture detail
      const texNoise = noise.noise2D((x + 5000) * 0.5, (z + 5000) * 0.5); 
      const texNoise2 = noise.noise2D((x + 6000) * 0.1, (z + 6000) * 0.1);

      // Biome Coloring
      switch (biome) {
        case 'water': 
            color.set('#c2b280'); 
            color.lerp(new THREE.Color('#224466'), 0.5); 
            break;
        case 'beach': 
            color.set('#ffe0b0'); 
            color.offsetHSL(0, 0, texNoise * 0.05); 
            break;
        case 'desert': 
            color.set('#e6cc80');
            color.offsetHSL(0, 0, Math.sin(x * 0.1 + z * 0.2) * 0.05 + texNoise * 0.03); 
            break;
        case 'mesa':
            // Banded coloring
            const band = (y + texNoise * 2) % 10;
            if (band < 3) color.set('#d08c60'); // Clay
            else if (band < 6) color.set('#bf6b45'); // Red Sand
            else color.set('#a64d2e'); // Dark Terracotta
            break;
        case 'savanna':
            color.set('#bdb76b'); // Dark Khaki / Olive
            color.offsetHSL(0, 0, texNoise * 0.05);
            break;
        case 'grassland': 
            color.set('#55aa55'); 
            color.lerp(new THREE.Color('#88bb44'), (1-moisture)*0.5);
            color.offsetHSL(0, 0, texNoise * 0.05);
            break;
        case 'autumn':
            color.set('#8b8c5e'); // Faded green/brown
            color.offsetHSL(0, 0, texNoise * 0.05);
            break;
        case 'swamp':
            color.set('#3e4f3e'); // Dark murky green
            color.lerp(new THREE.Color('#2f3f2f'), texNoise * 0.5);
            break;
        case 'jungle': 
            color.set('#1a5c1a'); 
            color.offsetHSL(0, 0.1, texNoise * 0.05);
            break;
        case 'stone': 
        case 'scorched':
            color.set('#7a7a7a'); 
            color.offsetHSL(0, 0, texNoise * 0.1);
            break;
        case 'volcano':
            color.set('#1a1a1a'); 
            if (texNoise > 0.4) {
                color.set('#cf1020'); 
            }
            break;
        case 'snow': 
            color.set('#ffffff'); 
            color.lerp(new THREE.Color('#ccddff'), texNoise2 * 0.2); 
            break;
      }
      
      if (texNoise < -0.5) color.offsetHSL(0, 0, -0.05);

      colorAttribute[i * 3] = color.r;
      colorAttribute[i * 3 + 1] = color.g;
      colorAttribute[i * 3 + 2] = color.b;

      // Vegetation / Props
      let treeProb = 0;
      switch(biome) {
          case 'jungle': treeProb = 0.08; break;
          case 'swamp': treeProb = 0.04; break;
          case 'grassland': treeProb = 0.03; break;
          case 'autumn': treeProb = 0.035; break;
          case 'savanna': treeProb = 0.01; break;
          case 'desert': 
          case 'mesa':
          case 'beach': 
          case 'stone': treeProb = 0.005; break;
          case 'volcano': treeProb = 0.01; break;
      }

      if (forcedBiome === biome) treeProb *= 1.2;

      if (Math.random() < treeProb && y > -1.0) {
         const treeRand = Math.abs(Math.sin(x * 123.4 + z * 567.8));
         let type: TreeType = 'oak';
         let leafColorOverride: THREE.Color | null = null;
         
         if (biome === 'desert' || biome === 'mesa') {
             type = Math.random() < 0.3 ? 'dead' : 'cactus';
         } else if (biome === 'beach') {
             type = 'palm';
         } else if (biome === 'volcano' || biome === 'scorched') {
             type = 'dead';
         } else if (biome === 'jungle') {
             type = treeRand > 0.3 ? 'jungle' : 'mangrove';
         } else if (biome === 'swamp') {
             type = 'willow';
         } else if (biome === 'savanna') {
             type = 'acacia';
         } else if (biome === 'autumn') {
             type = treeRand < 0.3 ? 'birch' : 'oak';
             const hex = AUTUMN_COLORS[Math.floor(treeRand * 100) % AUTUMN_COLORS.length];
             leafColorOverride = new THREE.Color(hex);
         } else if (biome === 'stone') {
             type = 'spruce';
         } else if (biome === 'grassland') {
             if (y > 15) type = 'spruce';
             else if (treeRand < 0.2) type = 'birch';
             else if (treeRand < 0.3) type = 'cherry';
             else if (treeRand < 0.4) type = 'oak';
             else if (treeRand < 0.5) type = 'azalea';
             else type = 'oak';
         } else if (biome === 'snow') {
             type = 'spruce';
         }

         const def = TREE_PROPS[type];

         // Trunk
         dummy.position.set(x - position[0], y, z - position[2]);
         
         const scaleT = def.scaleTrunk || [0.4, 1, 0.4];
         let finalHeight = scaleT[1] * (0.8 + Math.random() * 0.4);
         const geoHeight = 2.5;
         const yOffset = (geoHeight * finalHeight) / 2;
         dummy.position.y += yOffset;

         dummy.scale.set(scaleT[0], finalHeight, scaleT[2]);
         dummy.rotation.set(0, Math.random() * Math.PI, 0);
         dummy.updateMatrix();
         tInstances.push({ matrix: dummy.matrix.clone(), color: new THREE.Color(def.trunk) });

         // Leaves
         if (def.shape !== 'none') {
             dummy.position.set(x - position[0], y + (geoHeight * finalHeight) - 0.2, z - position[2]);
             
             const scaleL = def.scaleLeaf || [1, 1, 1];
             const randScale = 0.8 + Math.random() * 0.4;
             dummy.scale.set(scaleL[0] * randScale, scaleL[1] * randScale, scaleL[2] * randScale);
             
             dummy.updateMatrix();
             
             const leafCol = leafColorOverride || new THREE.Color(def.leaf);

             if (def.shape === 'cone') {
                 lcInstances.push({ matrix: dummy.matrix.clone(), color: leafCol });
             } else if (def.shape === 'flat') {
                 dummy.position.y += 0.5;
                 dummy.updateMatrix();
                 lfInstances.push({ matrix: dummy.matrix.clone(), color: leafCol });
             } else {
                 lrInstances.push({ matrix: dummy.matrix.clone(), color: leafCol });
             }
         }

         // Vines (Jungle & Swamp)
         if ((biome === 'jungle' || biome === 'swamp') && Math.random() < 0.4) {
             const vineCount = biome === 'swamp' ? 4 : 2;
             for(let k=0; k<vineCount; k++) {
                dummy.position.set(x - position[0] + (Math.random()-0.5) * 1.5, y + (geoHeight * finalHeight) - 1, z - position[2] + (Math.random()-0.5) * 1.5);
                dummy.scale.set(0.1, 2.5 + Math.random() * 2, 0.1);
                dummy.rotation.set(Math.random()*0.2, Math.random()*Math.PI, Math.random()*0.2);
                dummy.updateMatrix();
                const vineCol = biome === 'swamp' ? new THREE.Color('#4a5d4a') : new THREE.Color('#2e7d32');
                vInstances.push({ matrix: dummy.matrix.clone(), color: vineCol });
             }
         }
      }
      
      // Rocks
      const rockProb = (biome === 'stone' || biome === 'volcano' || biome === 'scorched' || biome === 'mesa') ? 0.05 : 0.005;
      if (Math.random() < rockProb && y > 0) {
         dummy.position.set(x - position[0], y, z - position[2]);
         dummy.scale.setScalar(0.3 + Math.random() * 0.7);
         dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
         dummy.updateMatrix();
         rTransforms.push(dummy.matrix.clone());
      }

      // Ice Fractals
      if (biome === 'snow' && Math.random() < 0.02 && y > 0) {
         dummy.position.set(x - position[0], y + 0.5, z - position[2]);
         dummy.scale.setScalar(0.5 + Math.random() * 1.5);
         dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
         dummy.updateMatrix();
         iTransforms.push(dummy.matrix.clone());
      }
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colorAttribute, 3));
    geo.computeVertexNormals();

    return { 
        geometry: geo, 
        trunkInstances: tInstances, 
        leafRoundInstances: lrInstances, 
        leafConeInstances: lcInstances,
        leafFlatInstances: lfInstances,
        vineInstances: vInstances,
        rockTransforms: rTransforms,
        iceTransforms: iTransforms
    };
  }, [position[0], position[2], seed, size, forcedBiome]);

  useLayoutEffect(() => {
    const applyInstances = (ref: React.RefObject<THREE.InstancedMesh>, data: { matrix: THREE.Matrix4, color: THREE.Color }[]) => {
        if (!ref.current) return;
        data.forEach((item, i) => {
            ref.current!.setMatrixAt(i, item.matrix);
            ref.current!.setColorAt(i, item.color);
        });
        ref.current.instanceMatrix.needsUpdate = true;
        if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    };

    applyInstances(trunkRef, trunkInstances);
    applyInstances(leafRoundRef, leafRoundInstances);
    applyInstances(leafConeRef, leafConeInstances);
    applyInstances(leafFlatRef, leafFlatInstances);
    applyInstances(vineRef, vineInstances);

    if (rockRef.current) {
        rockTransforms.forEach((matrix, i) => rockRef.current!.setMatrixAt(i, matrix));
        rockRef.current.instanceMatrix.needsUpdate = true;
    }
    if (iceRef.current) {
        iceTransforms.forEach((matrix, i) => iceRef.current!.setMatrixAt(i, matrix));
        iceRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [trunkInstances, leafRoundInstances, leafConeInstances, leafFlatInstances, vineInstances, rockTransforms, iceTransforms]);

  return (
    <group position={position}>
      <mesh geometry={geometry} receiveShadow castShadow>
        <meshStandardMaterial vertexColors flatShading roughness={0.9} metalness={0.1} />
      </mesh>

      <instancedMesh ref={trunkRef} args={[undefined, undefined, trunkInstances.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.5, 0.6, 2.5, 6]} /> 
        <meshStandardMaterial flatShading />
      </instancedMesh>

      <instancedMesh ref={leafRoundRef} args={[undefined, undefined, leafRoundInstances.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.5, 0]} />
        <meshStandardMaterial flatShading />
      </instancedMesh>

      <instancedMesh ref={leafConeRef} args={[undefined, undefined, leafConeInstances.length]} castShadow receiveShadow>
        <coneGeometry args={[1.2, 3, 5]} /> 
        <meshStandardMaterial flatShading />
      </instancedMesh>
      
      <instancedMesh ref={leafFlatRef} args={[undefined, undefined, leafFlatInstances.length]} castShadow receiveShadow>
        <cylinderGeometry args={[1.8, 0.5, 0.8, 7]} /> 
        <meshStandardMaterial flatShading />
      </instancedMesh>

      <instancedMesh ref={vineRef} args={[undefined, undefined, vineInstances.length]} castShadow receiveShadow>
         <cylinderGeometry args={[0.05, 0.1, 1, 4]} />
         <meshStandardMaterial vertexColors flatShading />
      </instancedMesh>

      <instancedMesh ref={rockRef} args={[undefined, undefined, rockTransforms.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#555555" flatShading roughness={0.9} />
      </instancedMesh>

      {/* Ice Crystals / Fractals */}
      <instancedMesh ref={iceRef} args={[undefined, undefined, iceTransforms.length]} castShadow receiveShadow>
        <octahedronGeometry args={[1, 0]} />
        <meshPhysicalMaterial 
            color="#aaddff" 
            transmission={0.6} 
            thickness={1} 
            roughness={0.1} 
            ior={1.5}
            flatShading 
        />
      </instancedMesh>
    </group>
  );
};
