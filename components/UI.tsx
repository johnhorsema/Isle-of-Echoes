import React, { useState, useEffect } from 'react';
import { useGameStore } from '../store';
import { BiomeType } from '../utils/noise';

export const UI: React.FC = () => {
  const seed = useGameStore((state) => state.seed);
  const setSeed = useGameStore((state) => state.setSeed);
  const isPaused = useGameStore((state) => state.isPaused);
  const setPaused = useGameStore((state) => state.setPaused);
  const playerPos = useGameStore((state) => state.playerPos);
  const forcedBiome = useGameStore((state) => state.forcedBiome);
  const setForcedBiome = useGameStore((state) => state.setForcedBiome);
  
  const [copied, setCopied] = useState(false);
  const [localSeed, setLocalSeed] = useState(seed);

  // Sync local seed when the global seed changes
  useEffect(() => {
    setLocalSeed(seed);
  }, [seed]);

  // Derive coordinates from the store state
  const lat = parseFloat(playerPos[2].toFixed(1));
  const long = parseFloat(playerPos[0].toFixed(1));

  const handleCopy = () => {
    const url = `${window.location.origin}${window.location.pathname}?seed=${seed}&lat=${lat}&long=${long}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleResume = () => {
    const canvas = document.querySelector('canvas');
    canvas?.requestPointerLock();
    setPaused(false);
  };

  const handleBiomeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
      const val = e.target.value;
      if (val === 'procedural') {
          setForcedBiome(null);
      } else {
          setForcedBiome(val as BiomeType);
      }
  };

  const handleRandomSeed = () => {
    const newSeed = Math.random().toString(36).substring(7);
    setSeed(newSeed);
  };

  const handleApplySeed = () => {
    if (localSeed.trim()) {
      setSeed(localSeed.trim());
    }
  };

  if (!isPaused) {
    return (
        <div className="absolute top-4 left-4 text-white drop-shadow-md text-sm opacity-70 pointer-events-none">
            <p>LAT: {lat}</p>
            <p>LONG: {long}</p>
            <p className="mt-2 text-xs opacity-50">{forcedBiome ? forcedBiome.toUpperCase() : 'PROCEDURAL'}</p>
        </div>
    );
  }

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-gray-900/90 p-8 rounded-lg border border-gray-700 text-center max-w-md w-full shadow-2xl">
        <h2 className="text-3xl font-bold mb-2 text-white">PAUSED</h2>
        <p className="text-gray-400 text-sm mb-6">Explore, relax, and discover.</p>

        <div className="space-y-4">
          <div className="bg-black/30 p-4 rounded text-left">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">World Settings</p>
            <div className="mb-4">
                <label className="text-xs text-gray-400 block mb-1">Biome Generator</label>
                <select 
                    value={forcedBiome || 'procedural'} 
                    onChange={handleBiomeChange}
                    className="w-full bg-gray-800 text-white text-sm rounded px-3 py-2 border border-gray-600 focus:outline-none focus:border-emerald-500"
                >
                    <option value="procedural">Procedural (Default)</option>
                    <option value="grassland">Forest / Grassland</option>
                    <option value="autumn">Autumn Forest</option>
                    <option value="swamp">Swamp</option>
                    <option value="jungle">Jungle</option>
                    <option value="savanna">Savanna</option>
                    <option value="desert">Desert</option>
                    <option value="mesa">Mesa / Badlands</option>
                    <option value="snow">Snow / Tundra</option>
                    <option value="volcano">Volcano</option>
                </select>
            </div>

            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Current Seed</p>
            <div className="flex gap-2 mb-2">
                 <input 
                    type="text"
                    value={localSeed}
                    onChange={(e) => setLocalSeed(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleApplySeed()}
                    className="flex-1 bg-gray-800 text-white text-sm rounded px-3 py-2 border border-gray-600 focus:outline-none focus:border-emerald-500 font-mono"
                 />
                 <button 
                    onClick={handleRandomSeed}
                    className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded transition-colors"
                    title="Randomize Seed"
                 >
                    🎲
                 </button>
            </div>
            
            <div className="flex justify-between items-center mb-1">
                 <button
                    onClick={handleApplySeed}
                    disabled={localSeed === seed}
                    className={`text-xs px-3 py-1 rounded font-bold transition-colors ${localSeed === seed ? 'bg-gray-800 text-gray-500 cursor-not-allowed' : 'bg-emerald-600 text-white hover:bg-emerald-500'}`}
                 >
                    APPLY
                 </button>

                 <button 
                    onClick={handleCopy}
                    className="text-xs bg-gray-700 hover:bg-gray-600 px-2 py-1 rounded text-white transition-colors"
                >
                    {copied ? 'COPIED!' : 'SHARE URL'}
                </button>
            </div>

            <p className="text-xs text-gray-500 mt-2">
                Coordinates: {lat}, {long}
            </p>
          </div>

          <button 
            onClick={handleResume}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded transition-colors"
          >
            RESUME
          </button>
          
          <p className="text-xs text-gray-500 mt-4">
            Press ESC to pause. <br/>
            WASD to Move. SPACE to Jump/Swim Up.<br/>
            SHIFT to Sprint. C to Dive.
          </p>
        </div>
      </div>
    </div>
  );
};