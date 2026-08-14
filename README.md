# 🎾 Hyper Tennis 3D - Ultra-Realistic WebGL Tennis Simulation

[![Live Demo](https://img.shields.io/badge/🎮%20Play%20Live%20Demo-hyper--tennis--3d.vercel.app-success?style=for-the-badge&logo=vercel)](https://hyper-tennis-3d.vercel.app/)

[![Three.js](https://img.shields.io/badge/Three.js-r128-black?style=flat-square&logo=three.js)](https://threejs.org/)
[![WebGL](https://img.shields.io/badge/WebGL-2.0-red?style=flat-square&logo=webgl)](https://www.khronos.org/webgl/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-yellow?style=flat-square&logo=javascript)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](LICENSE)

An ultra-realistic 3D browser-based tennis game powered by Three.js and custom aerodynamic Magnus spin physics. Experience Grand Slam tournament play across world-famous stadiums with high-IQ AI opponents, full 360° stadium grandstands with over 460 distinct 3D spectators, official chair umpires, ball kids, and real-time Hawk-Eye electronic line review.

👉 **Play Now in Browser:** **[https://hyper-tennis-3d.vercel.app/](https://hyper-tennis-3d.vercel.app/)**

---

## 🌟 Key Features

- **🎾 Aerodynamic Magnus Spin Physics**: Realistic topspin, backspin slice, flat cannonball drives, defensive lobs, and drop shots with true bounce decay and air friction.
- **🌆 4 Iconic Grand Slam Tournament Venues**:
  - 🗽 **New York Open** (Arthur Ashe Stadium Bowl & 360° Midtown Manhattan / Empire State Building / WTC skyline)
  - 🌴 **Los Angeles Championship** (Hollywood Hills, DTLA high-rises, and sunset palm avenues)
  - 🌲 **Seattle Masters** (Space Needle, snow-capped Mount Rainier volcano, alpine chalets, and pine forests)
  - 🏙️ **Dallas Classic** (Reunion Tower sphere, Bank of America plaza, and Fountain Place glass towers)
- **👥 3D Stadium Spectators & Court Crew**:
  - Over **460 individual 3D spectator models** with diverse skin tones, spectator hats, and colorful shirts filling 5-tier grandstands in all 360°.
  - **Elevated Chair Umpire Tower** with seated 3D umpire, tournament headset, sunglasses, and shade canopy.
  - **6 Ball Kids (Ball Crew)**: Alert crouching net ball kids and standing baseline ball kids holding tennis balls.
  - **4 Seated Line Umpires**: Watching service and baseline boundaries.
- **👁️ 360° Free Look Camera**: Click the eye button to freely rotate and orbit around the stadium in all directions with zoom controls.
- **🎥 Multi-Angle Broadcast Cameras**: TV Broadcast, Dynamic Action, Third-Person, and First-Person POV angles.
- **🔬 Hawk-Eye 3D Electronic Review**: Close line calls trigger real-time 3D camera zoom and impact ring measurements.
- **🔊 Procedural Web Audio Engine**: Synthesized racquet strikes, shoe skids, ball bounces, net cord pings, crowd applause, and speech-synthesized umpire score calls.
- **⚡ Pro AI Engine**: Multiple difficulty levels (`Club Pro`, `Tournament Seed`, `Grand Slam Legend`) with anticipation and positional court coverage.

---

## 🎮 Game Controls

| Key | Action | Description |
| :--- | :--- | :--- |
| **W / A / S / D** or **Arrows** | **Move Player** | Fluid court coverage (A = Left, D = Right, W = Forward, S = Back) |
| **Shift** | **Sprint** | Fast burst speed to reach wide balls |
| **Space** / **J** | **Topspin** | Heavy forward rotation; dips over net and kicks high on bounce |
| **K** | **Slice / Backspin** | Low floating trajectory; skids low off surface |
| **L** | **Flat Rocket** | Maximum forward velocity and punch |
| **I** | **Lob** | High defensive arc to clear net rushers |
| **O** | **Drop Shot** | Soft touch feathering just over the net |
| **C** | **Change Camera** | Cycle between Broadcast, Dynamic, 3rd-Person, and 1st-Person |
| **Mouse Drag / Wheel** | **360° Free Look** | Rotate and zoom camera in Free Look mode |

---

## 🚀 Getting Started

### 🌐 Play Online
No installation required! Play immediately at:
👉 **[https://hyper-tennis-3d.vercel.app/](https://hyper-tennis-3d.vercel.app/)**

### 💻 Play Locally
No build step or Node dependencies required! Simply clone and open:

```bash
# Clone the repository
git clone https://github.com/vijaysai1102/hyper-tennis-3d.git

# Navigate into the folder
cd hyper-tennis-3d

# Open index.html in any modern web browser
# (or serve with any static web server e.g. npx serve / Live Server)
```

---

## 🛠️ Tech Stack

- **Graphics Engine**: [Three.js](https://threejs.org/) (WebGL / PCFSoftShadowMap / PBR Materials)
- **Audio Engine**: Web Audio API Procedural Synthesizers & Web Speech API
- **Physics**: Custom Magnus Effect Ball Aerodynamics & Raycast Net Collision
- **UI & HUD**: Modern CSS3 Glassmorphism HUD overlay
- **Deployment**: [Vercel](https://vercel.com/)

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
