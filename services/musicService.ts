
import { BiomeType } from '../utils/noise';

// Generative Ambient Music Engine
// Supports multiple themes based on biomes

interface MusicTheme {
    scale: number[]; // MIDI notes
    oscTypes: OscillatorType[];
    filterFreq: number; // Hz
    reverbMix: number; // 0 to 1
    tempoRange: [number, number]; // [min, max] delay in seconds
    attack: number;
    release: number;
}

const THEMES: Record<string, MusicTheme> = {
    // Default / Grassland: Calm, C Major Pentatonic
    grassland: {
        scale: [48, 50, 52, 55, 57, 60, 62, 64, 67, 69, 72, 74, 76, 79],
        oscTypes: ['sine', 'triangle'],
        filterFreq: 800,
        reverbMix: 0.4,
        tempoRange: [2, 6],
        attack: 1.5,
        release: 6.0
    },
    // Desert: Exotic, E Phrygian Dominant-ish, Dry
    desert: {
        scale: [52, 53, 56, 57, 59, 60, 64, 65, 68, 69, 72],
        oscTypes: ['triangle'],
        filterFreq: 1200,
        reverbMix: 0.2, // Dryer
        tempoRange: [3, 7],
        attack: 0.8,
        release: 4.0
    },
    // Snow: Cold, Crystal, Lydian/Major, High Reverb
    snow: {
        scale: [60, 62, 64, 66, 67, 69, 72, 74, 76, 78, 81],
        oscTypes: ['sine'],
        filterFreq: 2000,
        reverbMix: 0.7,
        tempoRange: [4, 8],
        attack: 0.5,
        release: 7.0
    },
    // Jungle/Swamp: Mysterious, Dorian, Active
    jungle: {
        scale: [48, 50, 51, 53, 55, 60, 62, 63, 65, 67, 72],
        oscTypes: ['triangle', 'sine'],
        filterFreq: 600, // Denser
        reverbMix: 0.5,
        tempoRange: [1.5, 4.5],
        attack: 1.0,
        release: 5.0
    },
    // Swamp Specific: Darker, Slower
    swamp: {
        scale: [36, 38, 39, 43, 45, 48, 50, 51, 55],
        oscTypes: ['triangle', 'sine'],
        filterFreq: 400,
        reverbMix: 0.6,
        tempoRange: [4, 8],
        attack: 2.0,
        release: 6.0
    },
    // Volcano/Scorched: Ominous, Whole Tone / Low, Dark
    volcano: {
        scale: [36, 38, 40, 42, 44, 46, 48, 50, 52],
        oscTypes: ['triangle', 'sawtooth'],
        filterFreq: 400,
        reverbMix: 0.6,
        tempoRange: [5, 9],
        attack: 2.0,
        release: 8.0
    },
    // Water (Surface): Relaxed, Flowing
    water: {
        scale: [48, 50, 52, 55, 57, 60, 62, 64, 67, 69],
        oscTypes: ['sine'],
        filterFreq: 900,
        reverbMix: 0.5,
        tempoRange: [2.5, 5.5],
        attack: 1.5,
        release: 5.0
    },
    // Underwater: Muffled, Deep
    underwater: {
        scale: [36, 38, 40, 43, 45, 48, 50, 52],
        oscTypes: ['sine'],
        filterFreq: 200, // Very muffled
        reverbMix: 0.8,
        tempoRange: [2, 5],
        attack: 2.0,
        release: 6.0
    },
    // Autumn: Nostalgic, Gentle
    autumn: {
        scale: [48, 52, 55, 59, 60, 64, 67, 71, 72],
        oscTypes: ['triangle', 'sine'],
        filterFreq: 700,
        reverbMix: 0.45,
        tempoRange: [3, 7],
        attack: 1.2,
        release: 5.5
    }
};

export class MusicService {
    private static instance: MusicService;
    private ctx: AudioContext | null = null;
    private isPlaying = false;
    private nextNoteTime = 0;
    private reverbBuffer: AudioBuffer | null = null;
    
    private currentTheme: MusicTheme = THEMES.grassland;

    private constructor() {}

    static getInstance() {
        if (!MusicService.instance) {
            MusicService.instance = new MusicService();
        }
        return MusicService.instance;
    }

    setBiome(biome: BiomeType | null, isUnderwater: boolean) {
        if (isUnderwater) {
            this.currentTheme = THEMES.underwater;
            return;
        }

        switch (biome) {
            case 'desert':
            case 'mesa':
            case 'savanna':
                this.currentTheme = THEMES.desert;
                break;
            case 'snow':
            case 'stone':
                this.currentTheme = THEMES.snow;
                break;
            case 'jungle':
                this.currentTheme = THEMES.jungle;
                break;
            case 'swamp':
                this.currentTheme = THEMES.swamp;
                break;
            case 'autumn':
                this.currentTheme = THEMES.autumn;
                break;
            case 'volcano':
            case 'scorched':
                this.currentTheme = THEMES.volcano;
                break;
            case 'water':
            case 'beach':
                this.currentTheme = THEMES.water;
                break;
            default:
                this.currentTheme = THEMES.grassland;
                break;
        }
    }

    start() {
        if (this.isPlaying) return;
        
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        this.ctx = new AudioContextClass();
        this.isPlaying = true;
        
        this.reverbBuffer = this.createReverbImpulse(3.0);
        
        this.schedule();
    }

    stop() {
        this.isPlaying = false;
        this.ctx?.close();
        this.ctx = null;
    }

    private schedule() {
        if (!this.isPlaying || !this.ctx) return;

        const now = this.ctx.currentTime;
        if (now >= this.nextNoteTime) {
            this.playRandomNote();
            // Schedule next based on current theme tempo
            const min = this.currentTheme.tempoRange[0];
            const max = this.currentTheme.tempoRange[1];
            const delay = min + Math.random() * (max - min);
            this.nextNoteTime = now + delay;
        }

        requestAnimationFrame(() => this.schedule());
    }

    private playRandomNote() {
        if (!this.ctx || !this.reverbBuffer) return;

        const theme = this.currentTheme;

        const noteIndex = Math.floor(Math.random() * theme.scale.length);
        const midiNote = theme.scale[noteIndex];
        const freq = 440 * Math.pow(2, (midiNote - 69) / 12);

        const t = this.ctx.currentTime;
        
        const osc = this.ctx.createOscillator();
        const typeIdx = Math.floor(Math.random() * theme.oscTypes.length);
        osc.type = theme.oscTypes[typeIdx];
        osc.frequency.setValueAtTime(freq, t);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.1, t + theme.attack);
        gain.gain.exponentialRampToValueAtTime(0.001, t + theme.attack + theme.release);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(theme.filterFreq, t);

        const reverb = this.ctx.createConvolver();
        reverb.buffer = this.reverbBuffer;
        
        const dryGain = this.ctx.createGain();
        dryGain.gain.value = 1.0 - (theme.reverbMix * 0.5);
        
        const wetGain = this.ctx.createGain();
        wetGain.gain.value = theme.reverbMix;

        osc.connect(gain);
        gain.connect(filter);
        
        filter.connect(dryGain);
        filter.connect(reverb);
        reverb.connect(wetGain);
        
        dryGain.connect(this.ctx.destination);
        wetGain.connect(this.ctx.destination);

        osc.start(t);
        osc.stop(t + theme.attack + theme.release + 1.0);
    }

    private createReverbImpulse(duration: number): AudioBuffer {
        const rate = this.ctx!.sampleRate;
        const length = rate * duration;
        const impulse = this.ctx!.createBuffer(2, length, rate);
        const left = impulse.getChannelData(0);
        const right = impulse.getChannelData(1);

        for (let i = 0; i < length; i++) {
            const decay = Math.pow(1 - i / length, 2);
            left[i] = (Math.random() * 2 - 1) * decay;
            right[i] = (Math.random() * 2 - 1) * decay;
        }
        return impulse;
    }
}
