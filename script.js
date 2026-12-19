
import * as THREE from
"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

// HTML elements
const container = document.getElementById("game-container");
const scoreText = document.getElementById("score");
const levelText = document.getElementById("level");
const bestText = document.getElementById("best");
const statusText = document.getElementById("status");
const loading = document.getElementById("loading");

// Scene setup
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x030714);
scene.fog = new THREE.Fog(0x030714, 12, 35);

const camera = new THREE.PerspectiveCamera(
  65, 1, 0.1, 100
);
camera.position.set(0, 5, 10);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// Lights
scene.add(new THREE.HemisphereLight(0x8bdfff, 0x111122, 2));

const light = new THREE.PointLight(0x00ddff, 35, 30);
light.position.set(0, 7, 3);
scene.add(light);

// Floor
const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(24, 24),
  new THREE.MeshStandardMaterial({
    color: 0x101a32,
    metalness: 0.5,
    roughness: 0.6
  })
);

floor.rotation.x = -Math.PI / 2;
floor.position.y = -1.2;
scene.add(floor);

// Grid
const grid = new THREE.GridHelper(24, 24, 0x00dfff, 0x19395a);
grid.position.y = -1.18;
scene.add(grid);

// Player
const player = new THREE.Mesh(
  new THREE.IcosahedronGeometry(0.65, 2),
  new THREE.MeshStandardMaterial({
    color: 0x00eaff,
    metalness: 0.8,
    roughness: 0.15,
    emissive: 0x004466
  })
);

player.position.set(0, 0, 0);
player.castShadow = true;
scene.add(player);

// Decorative stars
const starGeometry = new THREE.BufferGeometry();
const starPositions = [];

for (let i = 0; i < 400; i++) {
  starPositions.push(
    (Math.random() - 0.5) * 40,
    Math.random() * 20 - 2,
    (Math.random() - 0.5) * 40
  );
}

starGeometry.setAttribute(
  "position",
  new THREE.Float32BufferAttribute(starPositions, 3)
);

const stars = new THREE.Points(
  starGeometry,
  new THREE.PointsMaterial({
    color: 0x75dfff,
    size: 0.07
  })
);
scene.add(stars);

// Collectible energy orb
let orb;

function createOrb() {
  if (orb) scene.remove(orb);

  orb = new THREE.Mesh(
    new THREE.TorusGeometry(0.35, 0.12, 12, 24),
    new THREE.MeshStandardMaterial({
      color: 0xffd700,
      emissive: 0xaa6600,
      metalness: 0.7,
      roughness: 0.2
    })
  );

  orb.position.set(
    Math.round((Math.random() * 6 - 3) * 10) / 10,
    0,
    Math.round((Math.random() * 6 - 3) * 10) / 10
  );

  scene.add(orb);
}

createOrb();

// Game variables
let score = 0;
let best = 0;
let level = 1;
let playing = false;
let soundOn = true;
let audioContext = null;

try {
  best = Number(localStorage.getItem("ultra3d-best")) || 0;
} catch (error) {
  best = 0;
}

bestText.textContent = best;

// Sound effect
function playSound(frequency = 600) {
  if (!soundOn) return;

  try {
    audioContext ??= new AudioContext();

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.frequency.value = frequency;
    oscillator.type = "sine";

    gain.gain.setValueAtTime(0.12, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001, audioContext.currentTime + 0.2
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.2);
  } catch (error) {
    console.log("Audio unavailable");
  }
}

// Start
function startGame() {
  if (playing) return;

  playing = true;
  statusText.textContent = "PLAYING";
  playSound(500);
}

document.getElementById("startBtn").onclick = startGame;

// Pause
document.getElementById("pauseBtn").onclick = () => {
  playing = !playing;
  statusText.textContent = playing ? "PLAYING" : "PAUSED";
  document.getElementById("pauseBtn").textContent =
    playing ? "PAUSE" : "RESUME";
};

// Restart
function resetGame() {
  score = 0;
  level = 1;
  playing = false;

  player.position.set(0, 0, 0);

  scoreText.textContent = score;
  levelText.textContent = level;

  statusText.textContent = "READY";
  document.getElementById("pauseBtn").textContent = "PAUSE";

  createOrb();
}

document.getElementById("resetBtn").onclick = resetGame;

// Sound toggle
document.getElementById("soundBtn").onclick = () => {
  soundOn = !soundOn;
  document.getElementById("soundBtn").textContent =
    soundOn ? "SOUND: ON" : "SOUND: OFF";

  if (soundOn) playSound();
};

// Movement
const moveSpeed = 0.35;

function move(direction) {
  if (!playing) return;

  switch (direction) {
    case "up":
      player.position.z -= moveSpeed;
      break;
    case "down":
      player.position.z += moveSpeed;
      break;
    case "left":
      player.position.x -= moveSpeed;
      break;
    case "right":
      player.position.x += moveSpeed;
      break;
  }

  player.position.x = THREE.MathUtils.clamp(
    player.position.x, -5, 5
  );

  player.position.z = THREE.MathUtils.clamp(
    player.position.z, -5, 5
  );
}

// Keyboard controls
window.addEventListener("keydown", (event) => {
  const keys = {
    ArrowUp: "up",
    w: "up",
    ArrowDown: "down",
    s: "down",
    ArrowLeft: "left",
    a: "left",
    ArrowRight: "right",
    d: "right"
  };

  const direction = keys[event.key];

  if (direction) {
    event.preventDefault();
    move(direction);
  }
});

// Mobile controls
document.querySelectorAll("[data-move]").forEach(button => {
  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    move(button.dataset.move);
  });
});

// Collision and score
function checkCollision() {
  if (!orb || !playing) return;

  const distance = player.position.distanceTo(orb.position);

  if (distance < 0.9) {
    score += 10;
    level = Math.floor(score / 50) + 1;

    scoreText.textContent = score;
    levelText.textContent = level;

    if (score > best) {
      best = score;
      bestText.textContent = best;

      try {
        localStorage.setItem("ultra3d-best", best);
      } catch (error) {
        console.log("Score saving unavailable");
      }
    }

    playSound(850);
    createOrb();
  }
}

// Animation
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;

  player.rotation.x += delta * 0.7;
  player.rotation.y += delta * 1.2;

  if (orb) {
    orb.rotation.x += delta;
    orb.rotation.y += delta * 1.5;
    orb.position.y = Math.sin(time * 2) * 0.15;
  }

  stars.rotation.y += delta * 0.015;

  if (playing) {
    checkCollision();
  }

  camera.position.x +=
    (player.position.x * 0.2 - camera.position.x) * delta * 2;

  camera.lookAt(0, 0, 0);

  renderer.render(scene, camera);
}

animate();

// Responsive screen
function resizeGame() {
  const width = container.clientWidth;
  const height = container.clientHeight;

  if (!width || !height) return;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
}

window.addEventListener("resize", resizeGame);

resizeGame();

loading.style.display = "none";
document.getElementById("menuBtn").onclick = () => {
  document.getElementById("navigation").classList.toggle("open");
};
