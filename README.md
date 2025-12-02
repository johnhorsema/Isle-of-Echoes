# Isle of Echoes 🌊🌲🏔️

**Isle of Echoes** is a procedural, open-world exploration experience designed for relaxation and discovery. Built with React Three Fiber, it features infinite terrain generation, dynamic weather systems, and a fully generative ambient soundtrack that adapts to the environment.

## ✨ Features

*   **Infinite Procedural World:** Explore a limitless terrain generated on the fly using Simplex Noise and FBM (Fractal Brownian Motion).
*   **Diverse Biomes:** Discover 10+ unique biomes including Lush Grasslands, Autumn Forests, Scorched Volcanoes, Snowy Tundras, Swamps, and Deserts.
*   **Generative Audio Engine:** A custom Web Audio API synthesizer creates unique ambient soundscapes in real-time based on your current biome (e.g., Phrygian scales in deserts, muffled low-pass filters underwater).
*   **Dynamic Atmosphere:** Volumetric clouds, environmental lighting, and biome-specific weather particles (snow, falling leaves, fireflies, volcanic ash).
*   **Shareable Seeds:** Found a beautiful vista? Share the URL to teleport others to your exact seed and coordinates.

## 🎮 Controls

| Key | Action |
| :--- | :--- |
| **W, A, S, D** | Move |
| **Space** | Jump / Swim Up |
| **Shift** | Sprint |
| **C / Ctrl** | Crouch / Dive |
| **Mouse** | Look |
| **Esc** | Pause / Settings |

## 🛠️ Tech Stack

*   **Core:** [React 19](https://react.dev/)
*   **3D Engine:** [Three.js](https://threejs.org/)
*   **Renderer:** [React Three Fiber](https://docs.pmnd.rs/react-three-fiber) & [Drei](https://github.com/pmndrs/drei)
*   **State Management:** [Zustand](https://github.com/pmndrs/zustand)
*   **Styling:** [Tailwind CSS](https://tailwindcss.com/)
*   **Audio:** Native Web Audio API (No external sound assets)

## 🗺️ Roadmap

We are actively working on expanding the Isle. Here is what is coming next:

*   **Phase 1: Immersion (Current)**
    *   [x] Biome-specific weather
    *   [x] Generative music
    *   [ ] Day/Night cycle with dynamic lighting
    *   [ ] Advanced water shaders

*   **Phase 2: Life**
    *   [ ] Procedural fauna (birds, fish, grazing animals)
    *   [ ] Interactive flora
    *   [ ] Sound effects for footsteps and water splashes

*   **Phase 3: Persistence & Sharing**
    *   [ ] Local storage for favorite locations
    *   [ ] Screenshot camera mode
    *   [ ] Multiplayer presence (seeing other explorers)

## 🤝 Contributing

We welcome explorers and builders! Here is how you can contribute:

1.  **Fork** the repository.
2.  **Create a Branch** for your feature (`git checkout -b feature/AmazingFeature`).
3.  **Commit** your changes (`git commit -m 'Add some AmazingFeature'`).
4.  **Push** to the branch (`git push origin feature/AmazingFeature`).
5.  **Open a Pull Request**.

### Areas looking for help:
*   **Optimization:** Improvements to chunk loading/unloading logic.
*   **Shaders:** Custom shaders for water, grass wind, or cloud rendering.
*   **Music:** New scales and oscillator configurations for the `MusicService`.

## 📄 License

This project is open source and available under the MIT License.