
// A simple, self-contained implementation of Simplex Noise 2D/3D to avoid external dependencies issues.
// Based on standard implementation.

/* eslint-disable no-bitwise */
const F2 = 0.5 * (Math.sqrt(3.0) - 1.0);
const G2 = (3.0 - Math.sqrt(3.0)) / 6.0;

class SimplexNoise {
  private p: Uint8Array;
  private perm: Uint8Array;
  private permMod12: Uint8Array;
  private grad3: Float32Array;

  constructor(seedStr: string) {
    this.grad3 = new Float32Array([1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0,
      1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1,
      0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1]);
    
    // Simple hash to number
    let seed = 0;
    for (let i = 0; i < seedStr.length; i++) {
        seed = ((seed << 5) - seed) + seedStr.charCodeAt(i);
        seed |= 0;
    }

    this.p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) {
      this.p[i] = i;
    }

    // Shuffle
    for (let i = 255; i > 0; i--) {
        seed = (seed * 1664525 + 1013904223) | 0; // LCG
        const r = (Math.abs(seed) % (i + 1));
        const t = this.p[i];
        this.p[i] = this.p[r];
        this.p[r] = t;
    }

    this.perm = new Uint8Array(512);
    this.permMod12 = new Uint8Array(512);
    for (let i = 0; i < 512; i++) {
      this.perm[i] = this.p[i & 255];
      this.permMod12[i] = this.perm[i] % 12;
    }
  }

  noise2D(xin: number, yin: number): number {
    let n0 = 0, n1 = 0, n2 = 0;
    const s = (xin + yin) * F2;
    const i = Math.floor(xin + s);
    const j = Math.floor(yin + s);
    const t = (i + j) * G2;
    const X0 = i - t;
    const Y0 = j - t;
    const x0 = xin - X0;
    const y0 = yin - Y0;

    let i1, j1;
    if (x0 > y0) { i1 = 1; j1 = 0; }
    else { i1 = 0; j1 = 1; }

    const x1 = x0 - i1 + G2;
    const y1 = y0 - j1 + G2;
    const x2 = x0 - 1.0 + 2.0 * G2;
    const y2 = y0 - 1.0 + 2.0 * G2;

    const ii = i & 255;
    const jj = j & 255;

    const gi0 = this.permMod12[ii + this.perm[jj]];
    const gi1 = this.permMod12[ii + i1 + this.perm[jj + j1]];
    const gi2 = this.permMod12[ii + 1 + this.perm[jj + 1]];

    let t0 = 0.5 - x0 * x0 - y0 * y0;
    if (t0 < 0) n0 = 0.0;
    else {
      t0 *= t0;
      n0 = t0 * t0 * (this.grad3[gi0 * 3] * x0 + this.grad3[gi0 * 3 + 1] * y0);
    }

    let t1 = 0.5 - x1 * x1 - y1 * y1;
    if (t1 < 0) n1 = 0.0;
    else {
      t1 *= t1;
      n1 = t1 * t1 * (this.grad3[gi1 * 3] * x1 + this.grad3[gi1 * 3 + 1] * y1);
    }

    let t2 = 0.5 - x2 * x2 - y2 * y2;
    if (t2 < 0) n2 = 0.0;
    else {
      t2 *= t2;
      n2 = t2 * t2 * (this.grad3[gi2 * 3] * x2 + this.grad3[gi2 * 3 + 1] * y2);
    }

    return 70.0 * (n0 + n1 + n2);
  }
}

// Cache noise instances to avoid re-creating them (expensive)
const noiseCache: Record<string, SimplexNoise> = {};

export const getNoiseInstance = (seed: string) => {
    if (!noiseCache[seed]) {
        noiseCache[seed] = new SimplexNoise(seed);
    }
    return noiseCache[seed];
};

// Fractal Brownian Motion for more detail
// Uses offsets instead of seed changes to prevent cache misses
export const fbm = (x: number, y: number, seed: string, octaves = 4, persistence = 0.5, lacunarity = 2, offsetX = 0, offsetY = 0) => {
    const noise = getNoiseInstance(seed);
    let total = 0;
    let frequency = 1;
    let amplitude = 1;
    let maxValue = 0;
    
    for(let i=0; i<octaves; i++) {
        total += noise.noise2D((x + offsetX) * frequency, (y + offsetY) * frequency) * amplitude;
        maxValue += amplitude;
        amplitude *= persistence;
        frequency *= lacunarity;
    }
    
    return total / maxValue;
};

export const getMoisture = (x: number, z: number, seed: string): number => {
    // Large scale moisture map
    // Offset 1000 to decorrelate from height
    const n = fbm(x * 0.002, z * 0.002, seed, 2, 0.5, 2, 1000, 1000); 
    // Normalize roughly to 0..1
    return Math.max(0, Math.min(1, (n + 1) * 0.5));
};

export const getTerrainHeight = (x: number, z: number, seed: string): number => {
    // Base continent shape
    const scale = 0.005;
    const base = fbm(x * scale, z * scale, seed, 2);
    
    // Mountains
    // Offset 2000
    const mScale = 0.02;
    let mountains = fbm(x * mScale, z * mScale, seed, 4, 0.5, 2, 2000, 2000);
    mountains = Math.pow(Math.abs(mountains), 2) * 25; // Sharp peaks

    // Combine
    let height = (base * 10) + mountains;
    
    // Create "Caves" / Ravines using ridge noise
    // Offset 3000
    const cScale = 0.03;
    const caveNoise = fbm(x * cScale, z * cScale, seed, 2, 0.5, 2, 3000, 3000);
    const ravine = 1.0 - Math.abs(caveNoise); // Ridge
    if (ravine < 0.1) {
       height -= (0.1 - ravine) * 150; // Deep drop
    }

    // Ocean floor flattening
    if (height < -5) height = -5 + (height * 0.1);

    return height;
};

export type BiomeType = 
    | 'water' 
    | 'beach' 
    | 'desert' 
    | 'grassland' 
    | 'jungle' 
    | 'stone' 
    | 'snow' 
    | 'volcano' 
    | 'scorched' 
    | 'swamp' 
    | 'mesa' 
    | 'savanna' 
    | 'autumn';

export const getBiome = (height: number, moisture: number): BiomeType => {
    if (height < -1.4) return 'water';
    
    // Lowlands
    if (height < 1.5) {
        if (moisture > 0.8) return 'swamp';
        if (moisture < 0.25) return 'desert';
        return 'beach';
    }
    
    // High Altitude Features
    if (height > 45) {
        if (moisture < 0.2) return 'volcano';
        return 'snow';
    }
    
    // Mid-High Altitude
    if (height > 25) {
         if (moisture < 0.2) return 'mesa'; // High dry plateaus
         if (moisture < 0.3) return 'scorched';
         if (moisture < 0.5) return 'stone';
         return 'snow';
    }

    // Standard Terrain (Midlands)
    if (moisture < 0.2) return 'desert';
    if (moisture < 0.35) return 'savanna';
    if (moisture < 0.55) return 'grassland';
    if (moisture < 0.75) return 'autumn';
    return 'jungle';
};
