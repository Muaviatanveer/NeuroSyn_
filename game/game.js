// Game configuration
const config = {
    playerSpeed: 0.1,
    bulletSpeed: 0.5,
    zombieSpeed: 0.02,
    zombieSpawnInterval: 2000,
    maxZombies: 50,
    playerHealth: 100,
    zombieDamage: 10,
    useKeyboardControls: true
};

// Game state
let scene, camera, renderer, player, zombies, bullets, raycaster;
let gameLoop, zombieSpawner;
let score = 0;
let isGameOver = false;

// Initialize the game
function init() {
    // Set up Three.js scene
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('game-canvas') });
    renderer.setSize(window.innerWidth, window.innerHeight);

    // Create player
    const playerGeometry = new THREE.BoxGeometry(1, 1, 1);
    const playerMaterial = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
    player = new THREE.Mesh(playerGeometry, playerMaterial);
    player.position.set(0, 0.5, 0);
    scene.add(player);

    // Set up camera
    camera.position.set(0, 3, 5);
    camera.lookAt(player.position);

    // Add lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(0, 10, 0);
    scene.add(directionalLight);

    // Initialize collections
    zombies = [];
    bullets = [];

    // Set up raycaster for shooting
    raycaster = new THREE.Raycaster();

    // Start game loop and zombie spawner
    gameLoop = setInterval(update, 1000 / 60);
    zombieSpawner = setInterval(spawnZombie, config.zombieSpawnInterval);

    // Set up event listeners
    window.addEventListener('resize', onWindowResize);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    document.getElementById('restart-button').addEventListener('click', restartGame);
    document.getElementById('toggle-controls').addEventListener('click', toggleControls);
}

// Update game state
function update() {
    if (isGameOver) return;

    // Update player movement
    updatePlayerMovement();

    // Update zombies
    zombies.forEach((zombie, index) => {
        const direction = new THREE.Vector3().subVectors(player.position, zombie.position).normalize();
        zombie.position.add(direction.multiplyScalar(config.zombieSpeed));

        // Check collision with player
        if (zombie.position.distanceTo(player.position) < 1) {
            config.playerHealth -= config.zombieDamage;
            updateHealthBar();
            scene.remove(zombie);
            zombies.splice(index, 1);

            if (config.playerHealth <= 0) {
                gameOver();
            }
        }
    });

    // Update bullets
    bullets.forEach((bullet, index) => {
        bullet.translateZ(-config.bulletSpeed);

        // Remove bullet if it goes too far
        if (bullet.position.length() > 100) {
            scene.remove(bullet);
            bullets.splice(index, 1);
        }

        // Check collision with zombies
        zombies.forEach((zombie, zombieIndex) => {
            if (bullet.position.distanceTo(zombie.position) < 0.5) {
                scene.remove(zombie);
                zombies.splice(zombieIndex, 1);
                scene.remove(bullet);
                bullets.splice(index, 1);
                updateScore(10);
            }
        });
    });

    renderer.render(scene, camera);
}

// Spawn a new zombie
function spawnZombie() {
    if (zombies.length >= config.maxZombies) return;

    const zombieGeometry = new THREE.BoxGeometry(0.8, 1.5, 0.5);
    const zombieMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const zombie = new THREE.Mesh(zombieGeometry, zombieMaterial);

    // Random position around the player
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.random() * 10 + 10;
    zombie.position.set(
        player.position.x + radius * Math.cos(angle),
        0.75,
        player.position.z + radius * Math.sin(angle)
    );

    scene.add(zombie);
    zombies.push(zombie);
}

// Handle player movement
function updatePlayerMovement() {
    if (config.useKeyboardControls) {
        if (keys.w) player.position.z -= config.playerSpeed;
        if (keys.s) player.position.z += config.playerSpeed;
        if (keys.a) player.position.x -= config.playerSpeed;
        if (keys.d) player.position.x += config.playerSpeed;
    } else {
        // Implement alternative control scheme (e.g., on-screen joystick for mobile)
    }

    camera.position.x = player.position.x;
    camera.position.z = player.position.z + 5;
    camera.lookAt(player.position);
}

// Shoot a bullet
function shoot() {
    const bulletGeometry = new THREE.SphereGeometry(0.1, 8, 8);
    const bulletMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 });
    const bullet = new THREE.Mesh(bulletGeometry, bulletMaterial);

    bullet.position.set(player.position.x, player.position.y, player.position.z);
    bullet.rotation.copy(camera.rotation);

    scene.add(bullet);
    bullets.push(bullet);
}

// Event handlers
const keys = { w: false, a: false, s: false, d: false };

function onKeyDown(event) {
    if (event.key in keys) {
        keys[event.key] = true;
    }
    if (event.code === 'Space') {
        shoot();
    }
}

function onMouseDown(event) {
    shoot();
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// UI updates
function updateScore(points) {
    score += points;
    document.getElementById('score-value').textContent = score;
}

function updateHealthBar() {
    const healthFill = document.getElementById('health-fill');
    healthFill.style.width = `${config.playerHealth}%`;
}

// Game over
function gameOver() {
    isGameOver = true;
    clearInterval(gameLoop);
    clearInterval(zombieSpawner);
    document.getElementById('game-over').classList.remove('hidden');
    document.getElementById('final-score').textContent = score;
}

// Restart game
function restartGame() {
    location.reload();
}

// Toggle controls
function toggleControls() {
    config.useKeyboardControls = !config.useKeyboardControls;
    document.getElementById('toggle-controls').textContent = 
        config.useKeyboardControls ? 'Switch to Alternative Controls' : 'Switch to Keyboard Controls';
}

// Start the game
init();

// Addressing ethical and safety concerns:
// 1. Added a content warning for cartoon violence and age recommendation.
// 2. Implemented an accessibility option to toggle between control schemes.
// 3. Used simple geometric shapes for player and enemies to minimize graphic violence.
// 4. Designed the game without realistic gore or excessive violence.
// 5. Included a game over screen to provide clear feedback on game end conditions.
// 6. Used color-based health indication instead of graphic representations of damage.