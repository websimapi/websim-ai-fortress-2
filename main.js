import * as THREE from 'three';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

let scene, camera, renderer;
let player, platform;
let playerVelocity = new THREE.Vector3(0, 0, 0);
let playerOnGround = false;

// Gun and projectile variables
let gun, muzzle;
const projectiles = []; // Player projectiles
const PROJECTILE_SPEED = 40.0;
const PROJECTILE_LIFESPAN = 1.5; // seconds

// Player Ammo & Reloading
const PLAYER_MAX_AMMO_IN_CLIP = 30;
let playerCurrentAmmoInClip = PLAYER_MAX_AMMO_IN_CLIP;
let playerIsReloading = false;
let playerReloadTimer = 0;
const PLAYER_RELOAD_TIME = 2.0; // seconds
let ammoDisplayElement;
let tf2ScoutViewImageElement;
let crosshairElement; // New: Crosshair element
let inventoryBarElement; // New: For the inventory bar
let cookieTexture = null; // New: For the cookie poster

// Scoring system
let redTeamScore = 0;
let blueTeamScore = 0;
const MAX_TEAM_SCORE = 15; // Score needed to "win" (for bar fill, no win condition yet)
let redScoreBarTextElement, redScoreBarValueElement;
let blueScoreBarTextElement, blueScoreBarValueElement;
let healthPacksCountElement, ammoPacksCountElement;

// Enemy projectile variables
const enemyProjectiles = [];
const ENEMY_PROJECTILE_SPEED = 15.0;
const ENEMY_PROJECTILE_LIFESPAN = 2.5; // Increased lifespan for larger map
const ENEMY_PROJECTILE_DAMAGE = 5;
const ENEMY_PROJECTILE_RADIUS = 0.1;
let enemyProjectileGeometry, enemyProjectileMaterial; // To be initialized
const RESPAWN_DELAY = 3.0; // seconds for enemy respawn

// Enemy shooting behavior
const ENEMY_MIN_SHOOT_INTERVAL = 2.5; // min seconds between shot attempts
const ENEMY_MAX_SHOOT_INTERVAL = 5.0; // max seconds between shot attempts
const ENEMY_SHOOT_COOLDOWN = 1.0;    // seconds an enemy must wait after firing
const ENEMY_TARGETING_RANGE = 20.0; // Max distance enemy will target from

// Teammate variables
const teammates = [];
let teammateGeometry, teammateMaterial; // For 3D model
const TEAMMATE_COUNT = 4;
const TEAMMATE_MAX_HEALTH = 80; // Added teammate health
// Teammate dimensions (3D model)
const TEAMMATE_HEIGHT = 1.8 * 0.9; // Slightly shorter than player/enemy
const TEAMMATE_RADIUS = 0.4 * 0.9; // Slightly smaller radius
const TEAMMATE_HEALTH_BAR_OFFSET_Y = 0.4; // Vertical offset for teammate health bar
const TEAMMATE_SPAWN_OFFSET = 2.5; // Distance from player center for initial spawn pattern
const TEAMMATE_SHOOT_RANGE = 35.0; // Increased range for larger map
const TEAMMATE_SHOOT_COOLDOWN_MIN = 1.8; // seconds
const TEAMMATE_SHOOT_COOLDOWN_MAX = 3.2; // seconds
const TEAMMATE_PROJECTILE_SPEED = 28.0;
const TEAMMATE_PROJECTILE_LIFESPAN = 2.2; // Increased lifespan for larger map
const TEAMMATE_PROJECTILE_DAMAGE = 12;
const TEAMMATE_PROJECTILE_RADIUS = 0.09;
const teammateProjectiles = [];
let teammateProjectileGeometry, teammateProjectileMaterial;
const TEAMMATE_RESPAWN_DELAY = 5.0; // seconds for teammate respawn

// Teammate movement constants
const TEAMMATE_MOVE_SPEED_BASE = 1.1;
const TEAMMATE_MIN_SPEED_FACTOR = 0.7;
const TEAMMATE_MAX_SPEED_FACTOR = 1.2;
const TEAMMATE_MIN_DIR_CHANGE_TIME = 2.0;
const TEAMMATE_MAX_DIR_CHANGE_TIME = 4.5;

// Audio variables
let audioContext;
let shootSoundBuffer, enemyHitSoundBuffer, playerHitSoundBuffer, reloadSoundBuffer, collectSoundBuffer, collectHealthSoundBuffer; // Added collectSoundBuffer

// Player health variables
let playerMaxHealth = 100;
let playerCurrentHealth = 100;
let playerHealthBarTextElement, playerHealthBarValueElement;
let playerIsDead = false; // New: Player death state
let playerRespawnTimer = 0; // New: Player respawn timer
const PLAYER_RESPAWN_TIME = 3.0; // New: Seconds to respawn

// Global array for wall bounding boxes
let allGameWalls = []; // New: Combined array for all walls

const playerSpeed = 5.0;         // Units per second for forward/backward
const playerStrafeSpeed = 4.0;   // Units per second for strafing
const playerTurnSpeed = Math.PI; // Radians per second (180 degrees/sec)
const playerHeight = 1.8;        // Total height of the capsule
const playerRadius = 0.4;        // Radius of the capsule
const jumpStrength = 8.0;
const gravity = 20.0;

// NPC Jump constants
const NPC_JUMP_STRENGTH = 6.0; // Slightly less than player
const NPC_MIN_JUMP_INTERVAL = 3.0; // seconds
const NPC_MAX_JUMP_INTERVAL = 7.0; // seconds

// Wall constants
const WALL_HEIGHT = 5;
const WALL_THICKNESS = 0.5;
const DOOR_WIDTH = 3; // Define a width for the doorway
const ROOF_THICKNESS = 0.5; // New: Define roof thickness

const keysPressed = {};
const clock = new THREE.Clock();

// Helper vectors for projectile-capsule collision detection
const _projHit_segmentPointA = new THREE.Vector3();
const _projHit_segmentPointB = new THREE.Vector3();
const _projHit_lineVec = new THREE.Vector3();
const _projHit_pointVec = new THREE.Vector3();
const _projHit_closestPointOnSegment = new THREE.Vector3();

const playerEyeHeightOffset = playerHeight * 0.35; // Relative to player's base, for camera height

// Enemy variables
const enemies = [];
const ENEMY_COUNT = 5;
// Enemy dimensions based on player size
const ENEMY_HEIGHT = playerHeight; 
const ENEMY_RADIUS = playerRadius;
const ENEMY_MAX_HEALTH = 100;
let enemyGeometry, enemyMaterial;

// Enemy movement constants
const ENEMY_MOVE_SPEED_BASE = 1.0; // Base speed, units per second
const ENEMY_MIN_SPEED_FACTOR = 0.7; // Factor of base speed
const ENEMY_MAX_SPEED_FACTOR = 1.3; // Factor of base speed
const ENEMY_MIN_DIR_CHANGE_TIME = 2.0; // seconds
const ENEMY_MAX_DIR_CHANGE_TIME = 5.0; // seconds

// CSS2D Renderer for health bars
let css2DRenderer;

// Respawn point
let bluePadSpawnPoint = new THREE.Vector3();
let redPadSpawnPoint = new THREE.Vector3(); // Used for teammate respawn
let playerRedPadSpawnPoint = new THREE.Vector3(); // Specific for player

// Tree variables
const TREE_COUNT = 15;
const SIDE_TREE_COUNT = 32;
const CENTRAL_TREE_COUNT = 8;
const TOTAL_TREE_COUNT = SIDE_TREE_COUNT + CENTRAL_TREE_COUNT;
const trees = [];
let treeLeafTexture;
const TREE_TRUNK_RADIUS = 0.5;
const TREE_TRUNK_HEIGHT = 3;
const TREE_CANOPY_RADIUS = 1.5;
const TREE_CANOPY_HEIGHT_OFFSET = TREE_TRUNK_HEIGHT - 0.5; // Canopy starts a bit down the trunk

// Cloud variables
const CLOUD_COUNT = 25;
const clouds = [];
let cloudTexture;
let skyboxTexture = null; // New: Variable for the skybox texture
let ammoBoxTexture = null; // New: Variable for the ammo box texture

// Menu and Game State
let mainMenuElement, startGameButtonElement;
let gameContainerElement, playerHudElement, mobileControlsElement, overlayElementsElement;
let gameInitialized = false;

// Game Timer
let gameTimerDisplayElement;
let gameTimeRemaining = 180; // 3 minutes in seconds
let gameTimerActive = false;
let isGameOver = false; // Global flag for game over state

// Multiplayer variables
let room = null;
let currentPlayerTeam = null;
let isMultiplayer = false;
let redTeamPlayers = [];
let blueTeamPlayers = [];
const AI_PLAYERS_PER_TEAM = 2; // Number of AI players to add when teams are unbalanced

// Team selection elements
let teamSelectionElement, redTeamSection, blueTeamSection;
let joinRedTeamButton, joinBlueTeamButton, startMultiplayerGameButton;
let redPlayersListElement, bluePlayersListElement;

// New: Bobbing animation variables for TF2 Scout View
let isPlayerMovingHorizontally = false;
let bobbingTime = 0;
const BOBBING_AMPLITUDE = 4; // pixels
const BOBBING_FREQUENCY = 12; // Speed of bobbing

// Collectible Box
let collectibleBoxMesh = null;
let collectibleBoxCollected = false;
let collectibleBoxRespawnTimer = 0;
const COLLECTIBLE_BOX_SIZE = 0.6; // Slightly larger for visibility
const COLLECTIBLE_BOX_RESPAWN_TIME = 7.0; // seconds
const COLLECTIBLE_BOX_COLOR = 0xffcc00; // Brighter Orange-yellow
const COLLECTIBLE_BOX_HOVER_HEIGHT = 0.4; // How much it hovers above ground
const COLLECTIBLE_AMMO_BONUS = 15; // Amount of ammo given by the collectible box

// New: Health Box
let healthBoxMesh = null;
let healthBoxCollected = false;
let healthBoxRespawnTimer = 0;
const HEALTH_BOX_SIZE = 0.6;
const HEALTH_BOX_COLOR = 0xadd8e6; // Light Blue
const HEALTH_BOX_HOVER_HEIGHT = 0.4;
const HEALTH_BOX_RESPAWN_TIME = 10.0; // seconds
const HEALTH_COLLECT_BONUS = 20; // Amount of health restored

// New: Inventory State
let playerHealthPacksCollectedThisLife = 0;
let playerAmmoPacksCollectedThisLife = 0;

// --- Audio Functions ---
async function loadSound(url) {
    if (!audioContext) return null;
    try {
        const response = await fetch(url);
        const arrayBuffer = await response.arrayBuffer();
        return await audioContext.decodeAudioData(arrayBuffer);
    } catch (e) {
        console.error(`Failed to load or decode sound: ${url}`, e);
        return null;
    }
}

async function loadTexture(url) {
    const textureLoader = new THREE.TextureLoader();
    try {
        const texture = await textureLoader.loadAsync(url);
        return texture;
    } catch (e) {
        console.error(`Failed to load texture: ${url}`, e);
        return null;
    }
}

function playSound(buffer) {
    if (!audioContext || !buffer) return;
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContext.destination);
    source.start(0);
}

// --- End Audio Functions ---

// New helper function to promisify CubeTextureLoader.load
function loadCubeTextureAsync(urls) {
    return new Promise((resolve, reject) => {
        new THREE.CubeTextureLoader().load(urls, resolve, undefined, reject);
    });
}

function init() {
    mainMenuElement = document.getElementById('main-menu');
    startGameButtonElement = document.getElementById('start-game-button');
    teamSelectionElement = document.getElementById('team-selection');
    joinRedTeamButton = document.getElementById('join-red-team');
    joinBlueTeamButton = document.getElementById('join-blue-team');
    startMultiplayerGameButton = document.getElementById('start-multiplayer-game');
    redPlayersListElement = document.getElementById('red-players-list');
    bluePlayersListElement = document.getElementById('blue-players-list');
    gameContainerElement = document.getElementById('container');
    playerHudElement = document.getElementById('player-hud');
    mobileControlsElement = document.getElementById('mobile-controls');
    overlayElementsElement = document.getElementById('overlay-elements');
    inventoryBarElement = document.getElementById('inventory-bar'); // New: Get inventory bar
    tf2ScoutViewImageElement = document.getElementById('tf2-scout-view'); // Get scout view element
    gameTimerDisplayElement = document.getElementById('game-timer-display'); // Get timer element
    crosshairElement = document.getElementById('crosshair'); // New: Get crosshair element

    // Show menu, hide game elements
    mainMenuElement.classList.remove('hidden');
    gameContainerElement.classList.add('hidden');
    playerHudElement.classList.add('hidden');
    gameTimerDisplayElement.classList.add('hidden'); // Hide timer with menu
    mobileControlsElement.classList.add('hidden');
    overlayElementsElement.classList.add('hidden');
    teamSelectionElement.classList.add('hidden');
    if (inventoryBarElement) inventoryBarElement.classList.add('hidden'); // New: Hide inventory bar
    if (crosshairElement) crosshairElement.classList.add('hidden'); // New: Hide crosshair with menu
    
    // Ensure mobile controls also get the flex display style when unhidden
    // This is needed because "hidden" uses display:none !important
    // We could also set styles directly in JS, but handling it in CSS is cleaner if possible.
    // For simplicity, we will assume mobile controls `display: flex` is set by default when not hidden.
    // If not, we might need to explicitly set `mobileControlsElement.style.display = 'flex';` in startGame.

    startGameButtonElement.addEventListener('click', startSinglePlayerGame);
    joinRedTeamButton.addEventListener('click', () => joinTeam('red'));
    joinBlueTeamButton.addEventListener('click', () => joinTeam('blue'));
    startMultiplayerGameButton.addEventListener('click', startMultiplayerGame);
    
    // Add multiplayer lobby button
    const multiplayerButton = document.createElement('button');
    multiplayerButton.textContent = 'Multiplayer Lobby';
    multiplayerButton.addEventListener('click', initializeMultiplayer);
    startGameButtonElement.parentNode.insertBefore(multiplayerButton, startGameButtonElement.nextSibling);
}

async function initializeMultiplayer() {
    try {
        room = new WebsimSocket();
        await room.initialize();
        
        room.subscribePresence((presence) => {
            // Handle other players joining/leaving during gameplay
            console.log("Player presence updated:", presence);
        });
        
        room.subscribeRoomState((roomState) => {
            // Sync game state if needed
        });
        
        room.onmessage = (event) => {
            handleMultiplayerMessage(event.data);
        };
        
        // Auto-assign to red team and start game immediately
        isMultiplayer = true;
        currentPlayerTeam = 'red';
        
        room.updatePresence({
            team: 'red',
            ready: true
        });
        
        // Start the game immediately (skip lobby)
        startGame();
        
    } catch (error) {
        console.error('Failed to initialize multiplayer:', error);
        alert('Failed to connect to multiplayer. Try again.');
    }
}

function joinTeam(team) {
    currentPlayerTeam = team;
    room.updatePresence({
        team: team,
        ready: true
    });
    updateStartGameButton();
}

function updatePlayerLists() {
    if (!room) return;
    
    redTeamPlayers = [];
    blueTeamPlayers = [];
    
    // Get real players from presence
    Object.entries(room.presence).forEach(([clientId, presence]) => {
        if (presence.team === 'red') {
            redTeamPlayers.push({
                id: clientId,
                name: room.peers[clientId]?.username || 'Player',
                avatar: room.peers[clientId]?.avatarUrl || '/blue_bean.png',
                isAI: false
            });
        } else if (presence.team === 'blue') {
            blueTeamPlayers.push({
                id: clientId,
                name: room.peers[clientId]?.username || 'Player',
                avatar: room.peers[clientId]?.avatarUrl || '/blue_bean.png',
                isAI: false
            });
        }
    });
    
    // Add AI players to balance teams
    balanceTeamsWithAI();
    
    // Update UI
    renderPlayerList(redPlayersListElement, redTeamPlayers);
    renderPlayerList(bluePlayersListElement, blueTeamPlayers);
}

function balanceTeamsWithAI() {
    const redCount = redTeamPlayers.length;
    const blueCount = blueTeamPlayers.length;
    const totalPlayers = redCount + blueCount;
    
    // If we have players but teams are unbalanced, add AI
    if (totalPlayers > 0) {
        const targetPerTeam = Math.max(AI_PLAYERS_PER_TEAM, Math.ceil(totalPlayers / 2));
        
        // Add AI to red team if needed
        while (redTeamPlayers.length < targetPerTeam) {
            redTeamPlayers.push({
                id: `ai_red_${redTeamPlayers.length}`,
                name: `Red Bean ${redTeamPlayers.length + 1}`,
                avatar: '/red_bean.png',
                isAI: true
            });
        }
        
        // Add AI to blue team if needed
        while (blueTeamPlayers.length < targetPerTeam) {
            blueTeamPlayers.push({
                id: `ai_blue_${blueTeamPlayers.length}`,
                name: `Blue Bean ${blueTeamPlayers.length + 1}`,
                avatar: '/blue_bean.png',
                isAI: true
            });
        }
    }
}

function renderPlayerList(container, players) {
    container.innerHTML = '';
    players.forEach(player => {
        const playerItem = document.createElement('div');
        playerItem.className = `player-item ${player.isAI ? 'ai-player' : ''}`;
        
        const avatar = document.createElement('img');
        avatar.src = player.avatar;
        avatar.className = 'player-avatar';
        avatar.alt = player.name;
        
        const name = document.createElement('span');
        name.className = 'player-name';
        name.textContent = player.name;
        
        playerItem.appendChild(avatar);
        playerItem.appendChild(name);
        container.appendChild(playerItem);
    });
}

function updateStartGameButton() {
    const hasPlayers = redTeamPlayers.some(p => !p.isAI) || blueTeamPlayers.some(p => !p.isAI);
    const playerIsInTeam = currentPlayerTeam !== null;
    
    if (hasPlayers && playerIsInTeam) {
        startMultiplayerGameButton.classList.remove('disabled');
        startMultiplayerGameButton.disabled = false;
    } else {
        startMultiplayerGameButton.classList.add('disabled');
        startMultiplayerGameButton.disabled = true;
    }
}

function startMultiplayerGame() {
    if (startMultiplayerGameButton.disabled) return;
    
    // Only the first player to click starts the game for everyone
    room.updateRoomState({
        gameStarted: true,
        gameStartTime: Date.now()
    });
}

function startSinglePlayerGame() {
    isMultiplayer = false;
    currentPlayerTeam = 'red'; // Single player is always red team
    startGame();
}

function handleMultiplayerMessage(data) {
    switch (data.type) {
        case "connected":
            console.log(`Player ${data.username} joined the game`);
            break;
        case "disconnected":
            console.log(`Player ${data.username} left the game`);
            break;
        case "playerDamaged":
            if (data.targetClientId === room.clientId) {
                playerCurrentHealth -= data.damage;
                updatePlayerHealthDisplay();
                if (playerCurrentHealth <= 0 && !playerIsDead) {
                    handlePlayerDeath();
                }
            }
            break;
        case "playerProjectile":
            // Handle other players' projectiles
            if (data.shooterId !== room.clientId) {
                createRemotePlayerProjectile(data);
            }
            break;
        case "enemyProjectile":
            // Handle enemy projectiles from other clients
            break;
    }
}

function createRemotePlayerProjectile(data) {
    const projectileGeometry = new THREE.SphereGeometry(0.08, 8, 8);
    const projectileMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x00ff00, // Different color for other players
        emissive: 0x00ff00, 
        emissiveIntensity: 0.5 
    });
    const projectileMesh = new THREE.Mesh(projectileGeometry, projectileMaterial);
    projectileMesh.castShadow = true;

    projectileMesh.position.fromArray(data.position);
    const direction = new THREE.Vector3().fromArray(data.direction);
    const velocity = direction.multiplyScalar(PROJECTILE_SPEED);

    projectiles.push({
        mesh: projectileMesh,
        velocity: velocity,
        spawnTime: clock.getElapsedTime(),
        shooterId: data.shooterId
    });
    scene.add(projectileMesh);
}

function startGame() {
    // Hide menu/team selection, show game elements
    mainMenuElement.classList.add('hidden');
    teamSelectionElement.classList.add('hidden');
    gameContainerElement.classList.remove('hidden');
    playerHudElement.classList.remove('hidden');
    gameTimerDisplayElement.classList.remove('hidden'); // Show timer

    // Check if mobile controls should be displayed (e.g., based on screen size)
    // For now, always show them if they exist.
    // Small delay to ensure elements are visible before three.js tries to use their dimensions
    // if (window.matchMedia("(max-width: 768px)").matches) { // Example condition
        mobileControlsElement.classList.remove('hidden');
        mobileControlsElement.style.display = 'flex'; // Explicitly set flex
    // } else {
    // mobileControlsElement.classList.add('hidden'); // Or hide if not mobile
    // }
    overlayElementsElement.classList.remove('hidden');
    overlayElementsElement.style.display = 'block'; // Explicitly set block
    if (inventoryBarElement) inventoryBarElement.classList.remove('hidden'); // New: Show inventory bar
    if (crosshairElement) crosshairElement.classList.remove('hidden'); // New: Show crosshair

    resetGameTimer(); // Resets timer, gameTimerActive, isGameOver, and timer display
    redTeamScore = 0; // Reset scores
    blueTeamScore = 0;
    updateScoreDisplay(); // Update HUD

    if (gameInitialized) {
        handlePlayerRespawn(); // Resets player state (health, ammo, position, visibility)
        // Enemies and teammates are not fully reset to initial positions yet, they continue their cycle.
        resetInventoryCounts(); // New: Reset inventory counts on subsequent game starts
        updateInventoryDisplay(); // New: Update inventory display
        return; 
    }

    // Initialize AudioContext on first user interaction
    try {
        if (!audioContext) { // Create if it doesn't exist
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioContext && audioContext.state === 'suspended') {
            audioContext.resume().then(async () => { 
                console.log("AudioContext resumed successfully.");
                loadGameSounds(); // Load sounds after context is ready
                treeLeafTexture = await loadTexture('/cartoon_tree_leaves.png');
                if (treeLeafTexture) {
                    treeLeafTexture.wrapS = THREE.RepeatWrapping;
                    treeLeafTexture.wrapT = THREE.RepeatWrapping;
                    treeLeafTexture.repeat.set(2, 2); // Adjust tiling as needed
                }
                cloudTexture = await loadTexture('/cloud_texture.png'); // Load cloud texture
                ammoBoxTexture = await loadTexture('/AmmoBoxTexture.png'); // Load ammo box texture
                skyboxTexture = await loadCubeTextureAsync([ // Load skybox
                    '/asset_skybox_px.png', '/asset_skybox_nx.png',
                    '/asset_skybox_py.png', '/asset_skybox_ny.png',
                    '/asset_skybox_pz.png', '/asset_skybox_nz.png'
                ]);
                cookieTexture = await loadTexture('/cookie.png'); // New: Load cookie texture
                initializeGameWorld(); // Initialize world after audio and essential textures are ready
                handlePlayerRespawn(); // Ensure player starts correctly after world init.
                initializeInventory(); // New: Initialize inventory display elements
                gameInitialized = true;
            }).catch(e => console.error("Error resuming AudioContext or loading assets:", e));
        } else if (audioContext) {
            loadGameSounds(); // Load sounds if context is already running
            // Load tree texture here too if audio context was already running
            Promise.all([
                loadTexture('/cartoon_tree_leaves.png'),
                loadTexture('/cloud_texture.png'), // Load cloud texture
                loadTexture('/AmmoBoxTexture.png'), // Load ammo box texture
                loadCubeTextureAsync([ // Load skybox
                    '/asset_skybox_px.png', '/asset_skybox_nx.png',
                    '/asset_skybox_py.png', '/asset_skybox_ny.png',
                    '/asset_skybox_pz.png', '/asset_skybox_nz.png'
                ]),
                loadTexture('/cookie.png') // New: Load cookie texture
            ]).then(([treeTex, cldTex, ammoTex, skyTex, cookTex]) => {
                treeLeafTexture = treeTex;
                if (treeLeafTexture) {
                    treeLeafTexture.wrapS = THREE.RepeatWrapping;
                    treeLeafTexture.wrapT = THREE.RepeatWrapping;
                    treeLeafTexture.repeat.set(2, 2);
                }
                cloudTexture = cldTex;
                ammoBoxTexture = ammoTex; // Assign loaded ammo box texture
                skyboxTexture = skyTex; // Assign loaded skybox texture
                cookieTexture = cookTex; // New: Assign loaded cookie texture
                initializeGameWorld();
                handlePlayerRespawn();
                initializeInventory(); // New: Initialize inventory display elements
                gameInitialized = true;
            }).catch(e => console.error("Error loading textures:", e));
        }
    } catch (e) {
        console.error("Web Audio API is not supported or failed to initialize.", e);
        // Fallback if audio context fails but we still want to try and load textures/init world
        Promise.all([
            loadTexture('/cartoon_tree_leaves.png'),
            loadTexture('/cloud_texture.png'), // Load cloud texture in fallback
            loadTexture('/AmmoBoxTexture.png'), // Load ammo box texture in fallback
            loadCubeTextureAsync([ // Load skybox in fallback
                '/asset_skybox_px.png', '/asset_skybox_nx.png',
                '/asset_skybox_py.png', '/asset_skybox_ny.png',
                '/asset_skybox_pz.png', '/asset_skybox_nz.png'
            ]),
            loadTexture('/cookie.png') // New: Load cookie texture in fallback
        ]).then(([treeTex, cldTex, ammoTex, skyTex, cookTex]) => {
            treeLeafTexture = treeTex;
            if (treeLeafTexture) {
                treeLeafTexture.wrapS = THREE.RepeatWrapping;
                treeLeafTexture.wrapT = THREE.RepeatWrapping;
                treeLeafTexture.repeat.set(2, 2);
            }
            cloudTexture = cldTex;
            ammoBoxTexture = ammoTex; // Assign loaded ammo box texture
            skyboxTexture = skyTex; // Assign loaded skybox texture
            cookieTexture = cookTex; // New: Assign loaded cookie texture
            initializeGameWorld(); // Proceed even if texture fails
            handlePlayerRespawn();
            initializeInventory(); // New: Initialize inventory display elements
            gameInitialized = true;
        }).catch(texError => {
            console.error("Failed to load textures in fallback:", texError);
            initializeGameWorld(); // Proceed even if texture fails
            handlePlayerRespawn();
            initializeInventory(); // New: Initialize inventory display elements
            gameInitialized = true;
        });
    }
    
    // initializeGameWorld(); // Moved to be called after texture loading
    // handlePlayerRespawn(); 
    // gameInitialized = true; // Moved
}

function loadGameSounds() {
    if (audioContext) {
        loadSound('/shoot.mp3').then(buffer => { 
            shootSoundBuffer = buffer;
            if (!buffer) console.log("Shoot sound buffer is null after loading.");
        });
        loadSound('/enemy_hit.mp3').then(buffer => { 
            enemyHitSoundBuffer = buffer;
            if (!buffer) console.log("Enemy hit sound buffer is null after loading.");
        });
        loadSound('/player_hit.mp3').then(buffer => {
            playerHitSoundBuffer = buffer;
            if (!buffer) console.log("Player hit sound buffer is null after loading.");
        });
        loadSound('/reload.mp3').then(buffer => { // Load reload sound
            reloadSoundBuffer = buffer;
            if (!buffer) console.log("Reload sound buffer is null after loading.");
        });
        loadSound('/collect_item.mp3').then(buffer => { // Load collect sound
            collectSoundBuffer = buffer;
            if (!buffer) console.log("Collect item sound buffer is null after loading.");
        });
        loadSound('/asset_collect_health.mp3').then(buffer => { // Load health collect sound
            collectHealthSoundBuffer = buffer;
            if (!buffer) console.log("Collect health sound buffer is null after loading.");
        });
    }
}

function initializeGameWorld() {
    // Scene
    scene = new THREE.Scene();
    // scene.background = new THREE.Color(0x87ceeb); // Sky blue // REMOVED
    if (skyboxTexture) {
        scene.background = skyboxTexture;
    } else {
        scene.background = new THREE.Color(0x87ceeb); // Fallback solid color
        console.warn("Skybox texture not loaded, using fallback background color.");
    }
    scene.fog = new THREE.Fog(0x87ceeb, 30, 150); // Adjusted fog for skybox: same color, adjusted distances

    // Camera
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 200); // Increased far plane for skybox visibility

    // Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    gameContainerElement.appendChild(renderer.domElement); // Append to game container

    // CSS2D Renderer
    css2DRenderer = new CSS2DRenderer();
    css2DRenderer.setSize(window.innerWidth, window.innerHeight);
    css2DRenderer.domElement.style.position = 'absolute';
    css2DRenderer.domElement.style.top = '0px';
    css2DRenderer.domElement.style.pointerEvents = 'none'; // Allow clicks to pass through to canvas
    gameContainerElement.appendChild(css2DRenderer.domElement); // Append to game container

    // Get Player HUD Elements
    playerHealthBarTextElement = document.getElementById('player-health-text');
    playerHealthBarValueElement = document.getElementById('player-health-value');
    ammoDisplayElement = document.getElementById('player-ammo-display'); // Get ammo display element
    
    // Get Score HUD Elements
    redScoreBarTextElement = document.getElementById('red-score-text');
    redScoreBarValueElement = document.getElementById('red-score-value');
    blueScoreBarTextElement = document.getElementById('blue-score-text');
    blueScoreBarValueElement = document.getElementById('blue-score-value');

    if (!playerHealthBarTextElement || !playerHealthBarValueElement || !ammoDisplayElement ||
        !redScoreBarTextElement || !redScoreBarValueElement || !blueScoreBarTextElement || !blueScoreBarValueElement) {
        console.error("Player HUD or Score DOM elements not found! Check HTML IDs.");
    }

    // Initialize player health, ammo, and score display
    updatePlayerHealthDisplay();
    updateAmmoDisplay();
    updateScoreDisplay(); // Initialize score display

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(15, 20, 15); // Adjusted light position slightly for broader coverage
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 100; // Increased far for shadow camera
    directionalLight.shadow.camera.left = -40; // Adjusted shadow frustum for larger platform
    directionalLight.shadow.camera.right = 40;
    directionalLight.shadow.camera.top = 40;
    directionalLight.shadow.camera.bottom = -40;
    scene.add(directionalLight);

    // Platform
    const platformWidth = 70; // Increased platform size
    const platformDepth = 70; // Increased platform size
    const platformGeometry = new THREE.BoxGeometry(platformWidth, 1, platformDepth);
    
    const textureLoader = new THREE.TextureLoader();
    const grassTexture = textureLoader.load('/grass_texture.png');
    grassTexture.wrapS = THREE.RepeatWrapping;
    grassTexture.wrapT = THREE.RepeatWrapping;
    const textureRepeatValue = platformWidth / 5; // Repeat texture every 5 units
    grassTexture.repeat.set(textureRepeatValue, textureRepeatValue);

    const platformMaterial = new THREE.MeshStandardMaterial({ 
        map: grassTexture, 
        color: 0x90ee90 // LightGreen base, texture will be dominant
    });
    platform = new THREE.Mesh(platformGeometry, platformMaterial);
    platform.position.y = -0.5; // Platform top surface is at y=0
    platform.receiveShadow = true;
    scene.add(platform);

    // Colored Pads
    const padWidth = 15;
    const padDepth = 15;
    const padHeight = 0.2;
    const padGeometry = new THREE.BoxGeometry(padWidth, padHeight, padDepth);

    // Blue Pad
    const bluePadMaterial = new THREE.MeshStandardMaterial({ color: 0x0000ff });
    const bluePad = new THREE.Mesh(padGeometry, bluePadMaterial);
    bluePad.position.set(-(platformWidth / 2) + (padWidth / 2) + 5, padHeight / 2, 0); // Position on one side
    bluePad.receiveShadow = true;
    scene.add(bluePad);

    // Store blue pad spawn point for enemies
    bluePadSpawnPoint.set(
        bluePad.position.x,
        bluePad.position.y + (padHeight / 2) + (ENEMY_HEIGHT / 2), // Adjusted for capsule base
        bluePad.position.z
    );

    // Red Pad
    const redPadMaterial = new THREE.MeshStandardMaterial({ color: 0xff0000 });
    const redPad = new THREE.Mesh(padGeometry, redPadMaterial);
    redPad.position.set((platformWidth / 2) - (padWidth / 2) - 5, padHeight / 2, 0); // Position on the other side
    redPad.receiveShadow = true;
    scene.add(redPad);

    // Store red pad spawn point for teammates (adjusting for capsule base)
    redPadSpawnPoint.set(
        redPad.position.x,
        redPad.position.y + (padHeight / 2) + (TEAMMATE_HEIGHT / 2), // Adjusted for capsule base
        redPad.position.z
    );

    // New: Define player spawn point on red pad (adjusting for capsule base)
    playerRedPadSpawnPoint.set(
        redPad.position.x,
        redPad.position.y + (padHeight / 2) + (playerHeight / 2), // Use playerHeight, adjust for capsule base
        redPad.position.z
    );

    createBluePadWalls(bluePad, padWidth, padDepth, WALL_HEIGHT); // Pass WALL_HEIGHT
    createRedPadWalls(redPad, padWidth, padDepth); // New: Create walls for red pad
    createCookiePoster(redPad, padWidth, padDepth, WALL_HEIGHT); // New: Add cookie poster

    createTrees(platformWidth, platformDepth, [bluePad, redPad]); // Create trees
    createClouds(platformWidth * 2, platformDepth * 2); // Create clouds, make spread wider than platform

    // Player
    const playerCapsuleLength = playerHeight - 2 * playerRadius;
    const playerGeometry = new THREE.CapsuleGeometry(playerRadius, playerCapsuleLength, 8, 16);
    const playerMaterial = new THREE.MeshStandardMaterial({ color: 0xcc0000 }); // Red
    player = new THREE.Mesh(playerGeometry, playerMaterial);
    if (player.geometry.boundingBox === null) { // Ensure boundingBox is computed
        player.geometry.computeBoundingBox();
    }
    player.position.set(0, playerHeight / 2, 0);
    player.castShadow = true;
    player.visible = false; 
    scene.add(player);

    // Enemy Assets (3D model)
    const enemyCapsuleLength = ENEMY_HEIGHT - 2 * ENEMY_RADIUS;
    enemyGeometry = new THREE.CapsuleGeometry(ENEMY_RADIUS, enemyCapsuleLength, 8, 16);
    enemyMaterial = new THREE.MeshStandardMaterial({ color: 0x0077ff }); // Blue color for beans

    // Enemy Projectile Assets (shared)
    enemyProjectileGeometry = new THREE.SphereGeometry(ENEMY_PROJECTILE_RADIUS, 8, 8);
    enemyProjectileMaterial = new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 0.4 });

    createEnemies(); // Create enemies

    // Teammate Assets (3D Model)
    const teammateCapsuleLength = TEAMMATE_HEIGHT - 2 * TEAMMATE_RADIUS;
    teammateGeometry = new THREE.CapsuleGeometry(TEAMMATE_RADIUS, teammateCapsuleLength, 8, 16);
    teammateMaterial = new THREE.MeshStandardMaterial({ color: 0xcc0000 }); // Red, like player, or different shade e.g. 0xff4500 (orangered)

    createTeammates(); // Create teammates (now 3D)

    teammateProjectileGeometry = new THREE.SphereGeometry(TEAMMATE_PROJECTILE_RADIUS, 8, 8);
    teammateProjectileMaterial = new THREE.MeshStandardMaterial({ color: 0x00ff00, emissive: 0x00dd00, emissiveIntensity: 0.6 });

    // Gun Model
    const gunGeometry = new THREE.BoxGeometry(0.1, 0.15, 0.7); 
    const gunMaterial = new THREE.MeshStandardMaterial({ color: 0x444444 }); 
    gun = new THREE.Mesh(gunGeometry, gunMaterial);
    gun.position.set(0.25, -0.2, -0.5); 
    
    muzzle = new THREE.Object3D();
    muzzle.position.set(0, 0, -gunGeometry.parameters.depth / 2); 
    gun.add(muzzle);
    camera.add(gun); 

    camera.position.set(
        player.position.x,
        player.position.y + playerEyeHeightOffset,
        player.position.z
    );
    camera.quaternion.copy(player.quaternion);

    // Event Listeners
    document.addEventListener('keydown', (event) => { 
        keysPressed[event.code] = true; 
        if (event.code === 'KeyR') { // Reload key
            handleReload();
        }
        // Resume AudioContext on first interaction (already handled by startGame button)
    });
    document.addEventListener('keyup', (event) => { keysPressed[event.code] = false; });
    window.addEventListener('resize', onWindowResize, false);
    document.addEventListener('mousedown', (event) => {
        // AudioContext resume check handled by startGame
        if (event.button === 0) { 
            handleShoot();
        }
    });

    setupMobileControls();
    createAndSpawnCollectibleBox(); // Create the first collectible box
    createAndSpawnHealthBox(); // Create the health box
    animate();
}

function createBluePadWalls(bluePadObject, padWidth, padDepth, wallHeight) {
    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff }); // White walls
    wallMaterial.metalness = 0.2;
    wallMaterial.roughness = 0.8;

    const wallGroundY = 0; // Walls sit on the main platform surface (y=0)

    // Wall 1: Back wall (along -X side relative to blue pad center)
    const backWallGeometry = new THREE.BoxGeometry(WALL_THICKNESS, wallHeight, padDepth);
    const backWall = new THREE.Mesh(backWallGeometry, wallMaterial);
    backWall.position.set(
        bluePadObject.position.x - (padWidth / 2) - (WALL_THICKNESS / 2),
        wallGroundY + wallHeight / 2,
        bluePadObject.position.z
    );
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    scene.add(backWall);
    const backWallBox = new THREE.Box3().setFromObject(backWall);
    allGameWalls.push(backWallBox); // Use combined array

    // Wall 2: Side wall (along +Z side relative to blue pad center)
    const sideWallLength = padWidth + (2 * WALL_THICKNESS); 
    const sideWall1Geometry = new THREE.BoxGeometry(sideWallLength, wallHeight, WALL_THICKNESS);
    const sideWall1 = new THREE.Mesh(sideWall1Geometry, wallMaterial);
    sideWall1.position.set(
        bluePadObject.position.x, 
        wallGroundY + wallHeight / 2,
        bluePadObject.position.z + (padDepth / 2) + (WALL_THICKNESS / 2)
    );
    sideWall1.castShadow = true;
    sideWall1.receiveShadow = true;
    scene.add(sideWall1);
    const sideWall1Box = new THREE.Box3().setFromObject(sideWall1);
    allGameWalls.push(sideWall1Box); // Use combined array

    // Wall 3: Side wall (along -Z side relative to blue pad center)
    const sideWall2Geometry = new THREE.BoxGeometry(sideWallLength, wallHeight, WALL_THICKNESS);
    const sideWall2 = new THREE.Mesh(sideWall2Geometry, wallMaterial);
    sideWall2.position.set(
        bluePadObject.position.x, 
        wallGroundY + wallHeight / 2,
        bluePadObject.position.z - (padDepth / 2) - (WALL_THICKNESS / 2)
    );
    sideWall2.castShadow = true;
    sideWall2.receiveShadow = true;
    scene.add(sideWall2);
    const sideWall2Box = new THREE.Box3().setFromObject(sideWall2);
    allGameWalls.push(sideWall2Box); // Use combined array

    // Wall 4: Front wall (along +X side relative to blue pad center) with a doorway
    const frontWallX = bluePadObject.position.x + (padWidth / 2) + (WALL_THICKNESS / 2);
    const wallSegmentLength = (padDepth - DOOR_WIDTH) / 2;

    if (wallSegmentLength > 0) { 
        // Segment 1 (e.g., -Z side of the doorway)
        const frontWallSeg1Geometry = new THREE.BoxGeometry(WALL_THICKNESS, wallHeight, wallSegmentLength);
        const frontWallSeg1 = new THREE.Mesh(frontWallSeg1Geometry, wallMaterial);
        frontWallSeg1.position.set(
            frontWallX,
            wallGroundY + wallHeight / 2,
            bluePadObject.position.z - (DOOR_WIDTH / 2) - (wallSegmentLength / 2)
        );
        frontWallSeg1.castShadow = true;
        frontWallSeg1.receiveShadow = true;
        scene.add(frontWallSeg1);
        const frontWallSeg1Box = new THREE.Box3().setFromObject(frontWallSeg1);
        allGameWalls.push(frontWallSeg1Box); // Use combined array

        // Segment 2 (e.g., +Z side of the doorway)
        const frontWallSeg2Geometry = new THREE.BoxGeometry(WALL_THICKNESS, wallHeight, wallSegmentLength);
        const frontWallSeg2 = new THREE.Mesh(frontWallSeg2Geometry, wallMaterial);
        frontWallSeg2.position.set(
            frontWallX,
            wallGroundY + wallHeight / 2,
            bluePadObject.position.z + (DOOR_WIDTH / 2) + (wallSegmentLength / 2)
        );
        frontWallSeg2.castShadow = true;
        frontWallSeg2.receiveShadow = true;
        scene.add(frontWallSeg2);
        const frontWallSeg2Box = new THREE.Box3().setFromObject(frontWallSeg2);
        allGameWalls.push(frontWallSeg2Box); // Use combined array
    } else if (padDepth > 0) { 
        console.warn("Blue Pad: Doorway width is too large for the pad depth. Creating a solid front wall instead.");
        const solidFrontWallGeometry = new THREE.BoxGeometry(WALL_THICKNESS, wallHeight, padDepth);
        const solidFrontWall = new THREE.Mesh(solidFrontWallGeometry, wallMaterial);
        solidFrontWall.position.set(
            frontWallX,
            wallGroundY + wallHeight / 2,
            bluePadObject.position.z
        );
        solidFrontWall.castShadow = true;
        solidFrontWall.receiveShadow = true;
        scene.add(solidFrontWall);
        const solidFrontWallBox = new THREE.Box3().setFromObject(solidFrontWall);
        allGameWalls.push(solidFrontWallBox); // Use combined array
    }

    // Roof for Blue Pad
    const roofMaterial = new THREE.MeshStandardMaterial({ color: 0x0077ff }); // Blue roof
    // The roof should span the entire width and depth of the pad area, including walls.
    const roofWidth = padWidth + 2 * WALL_THICKNESS;
    const roofDepth = padDepth + 2 * WALL_THICKNESS;
    const roofGeometry = new THREE.BoxGeometry(roofWidth, ROOF_THICKNESS, roofDepth);
    const roofMesh = new THREE.Mesh(roofGeometry, roofMaterial);
    roofMesh.position.set(
        bluePadObject.position.x,
        wallGroundY + wallHeight + (ROOF_THICKNESS / 2), // Position it on top of the walls
        bluePadObject.position.z
    );
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true; // Roof can receive shadows from objects above (e.g. player if they jump high)
    scene.add(roofMesh);

    const roofBox = new THREE.Box3().setFromObject(roofMesh);
    allGameWalls.push(roofBox); // Add roof to collision detection
}

function createRedPadWalls(redPadObject, padWidth, padDepth) {
    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff }); // White walls
    wallMaterial.metalness = 0.2;
    wallMaterial.roughness = 0.8;

    const wallGroundY = 0; // Walls sit on the main platform surface (y=0)

    // Wall 1: Back wall (along +X side relative to red pad center)
    const backWallGeometry = new THREE.BoxGeometry(WALL_THICKNESS, WALL_HEIGHT, padDepth);
    const backWall = new THREE.Mesh(backWallGeometry, wallMaterial);
    backWall.position.set(
        redPadObject.position.x + (padWidth / 2) + (WALL_THICKNESS / 2),
        wallGroundY + WALL_HEIGHT / 2,
        redPadObject.position.z
    );
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    scene.add(backWall);
    const backWallBox = new THREE.Box3().setFromObject(backWall);
    allGameWalls.push(backWallBox);

    // Wall 2: Side wall (along +Z side relative to red pad center)
    const sideWallLength = padWidth + (2 * WALL_THICKNESS); 
    const sideWall1Geometry = new THREE.BoxGeometry(sideWallLength, WALL_HEIGHT, WALL_THICKNESS);
    const sideWall1 = new THREE.Mesh(sideWall1Geometry, wallMaterial);
    sideWall1.position.set(
        redPadObject.position.x, 
        wallGroundY + WALL_HEIGHT / 2,
        redPadObject.position.z + (padDepth / 2) + (WALL_THICKNESS / 2)
    );
    sideWall1.castShadow = true;
    sideWall1.receiveShadow = true;
    scene.add(sideWall1);
    const sideWall1Box = new THREE.Box3().setFromObject(sideWall1);
    allGameWalls.push(sideWall1Box);

    // Wall 3: Side wall (along -Z side relative to red pad center)
    const sideWall2Geometry = new THREE.BoxGeometry(sideWallLength, WALL_HEIGHT, WALL_THICKNESS);
    const sideWall2 = new THREE.Mesh(sideWall2Geometry, wallMaterial);
    sideWall2.position.set(
        redPadObject.position.x, 
        wallGroundY + WALL_HEIGHT / 2,
        redPadObject.position.z - (padDepth / 2) - (WALL_THICKNESS / 2)
    );
    sideWall2.castShadow = true;
    sideWall2.receiveShadow = true; 
    scene.add(sideWall2);
    const sideWall2Box = new THREE.Box3().setFromObject(sideWall2);
    allGameWalls.push(sideWall2Box);
    
    // Wall 4: Front wall (along -X side relative to red pad center) with a doorway
    const frontWallX = redPadObject.position.x - (padWidth / 2) - (WALL_THICKNESS / 2);
    const wallSegmentLength = (padDepth - DOOR_WIDTH) / 2;

    if (wallSegmentLength > 0) {
        // Segment 1 (e.g., -Z side of the doorway)
        const frontWallSeg1Geometry = new THREE.BoxGeometry(WALL_THICKNESS, WALL_HEIGHT, wallSegmentLength);
        const frontWallSeg1 = new THREE.Mesh(frontWallSeg1Geometry, wallMaterial);
        frontWallSeg1.position.set(
            frontWallX,
            wallGroundY + WALL_HEIGHT / 2,
            redPadObject.position.z - (DOOR_WIDTH / 2) - (wallSegmentLength / 2)
        );
        frontWallSeg1.castShadow = true;
        frontWallSeg1.receiveShadow = true;
        scene.add(frontWallSeg1);
        const frontWallSeg1Box = new THREE.Box3().setFromObject(frontWallSeg1);
        allGameWalls.push(frontWallSeg1Box);

        // Segment 2 (e.g., +Z side of the doorway)
        const frontWallSeg2Geometry = new THREE.BoxGeometry(WALL_THICKNESS, WALL_HEIGHT, wallSegmentLength);
        const frontWallSeg2 = new THREE.Mesh(frontWallSeg2Geometry, wallMaterial);
        frontWallSeg2.position.set(
            frontWallX,
            wallGroundY + WALL_HEIGHT / 2,
            redPadObject.position.z + (DOOR_WIDTH / 2) + (wallSegmentLength / 2)
        );
        frontWallSeg2.castShadow = true;
        frontWallSeg2.receiveShadow = true;
        scene.add(frontWallSeg2);
        const frontWallSeg2Box = new THREE.Box3().setFromObject(frontWallSeg2);
        allGameWalls.push(frontWallSeg2Box);
    } else if (padDepth > 0) {
        console.warn("Red Pad: Doorway width is too large for the pad depth. Creating a solid front wall instead.");
        const solidFrontWallGeometry = new THREE.BoxGeometry(WALL_THICKNESS, WALL_HEIGHT, padDepth);
        const solidFrontWall = new THREE.Mesh(solidFrontWallGeometry, wallMaterial);
        solidFrontWall.position.set(
            frontWallX,
            wallGroundY + WALL_HEIGHT / 2,
            redPadObject.position.z
        );
        solidFrontWall.castShadow = true;
        solidFrontWall.receiveShadow = true;
        scene.add(solidFrontWall);
        const solidFrontWallBox = new THREE.Box3().setFromObject(solidFrontWall);
        allGameWalls.push(solidFrontWallBox);
    }
    
    // Roof for Red Pad
    const roofMaterial = new THREE.MeshStandardMaterial({ color: 0xff0000 }); // Red roof
    // The roof should span the entire width and depth of the pad area, including walls.
    const roofWidth = padWidth + 2 * WALL_THICKNESS; 
    const roofDepth = padDepth + 2 * WALL_THICKNESS; 
    const roofGeometry = new THREE.BoxGeometry(roofWidth, ROOF_THICKNESS, roofDepth);
    const roofMesh = new THREE.Mesh(roofGeometry, roofMaterial);
    roofMesh.position.set(
        redPadObject.position.x,
        wallGroundY + WALL_HEIGHT + (ROOF_THICKNESS / 2), // Position it on top of the walls
        redPadObject.position.z
    );
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true; 
    scene.add(roofMesh);

    const roofBox = new THREE.Box3().setFromObject(roofMesh);
    allGameWalls.push(roofBox); // Add red roof to collision detection
}

function createCookiePoster(redPadObject, padWidth, padDepth, wallHeight) {
    if (!cookieTexture) {
        console.warn("Cookie texture not loaded, skipping poster creation.");
        return;
    }

    const posterWidth = 2;
    const posterHeight = 2;
    const posterGeometry = new THREE.PlaneGeometry(posterWidth, posterHeight);
    const posterMaterial = new THREE.MeshStandardMaterial({
        map: cookieTexture,
        side: THREE.FrontSide, // Only render the front
        roughness: 0.8, // Less shiny
        metalness: 0.1
    });
    const posterMesh = new THREE.Mesh(posterGeometry, posterMaterial);

    // Position on the inner side of the back wall of the red base.
    // The back wall of the red base is along its +X side.
    // Wall's center X: redPadObject.position.x + (padWidth / 2) + (WALL_THICKNESS / 2)
    // Poster X position should be slightly less than the wall's X, to be on the inner surface.
    const posterX = redPadObject.position.x + (padWidth / 2) + (WALL_THICKNESS / 2) - 0.02; // Small offset from wall

    // Center the poster vertically on the wall. Wall ground Y is 0. Wall height is WALL_HEIGHT.
    // Wall center Y is WALL_HEIGHT / 2.
    const posterY = (wallHeight / 2);

    // Center the poster horizontally (along Z) on the wall segment.
    const posterZ = redPadObject.position.z;

    posterMesh.position.set(posterX, posterY, posterZ);

    // The wall faces -X direction (inward towards the red pad center).
    // A plane geometry by default faces +Z.
    // To make it face -X, rotate it by -PI/2 around the Y axis.
    posterMesh.rotation.y = -Math.PI / 2;

    posterMesh.castShadow = false; // Posters usually don't cast significant shadows
    posterMesh.receiveShadow = true; // Can receive shadows
    scene.add(posterMesh);

    console.log("Cookie poster added to red base.");
}

function createTrees(platformWidth, platformDepth, exclusionZonesObjects = []) {
    const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x8B4513 }); // Brown for trunk
    const leafMaterial = treeLeafTexture ? new THREE.MeshStandardMaterial({ map: treeLeafTexture, color: 0x228B22 }) : new THREE.MeshStandardMaterial({ color: 0x228B22 }); // Green for leaves, fallback color

    const halfPlatformWidth = platformWidth / 2;
    const halfPlatformDepth = platformDepth / 2;
    const groundY = 0; // Trees sit on the main platform surface

    const exclusionPads = exclusionZonesObjects.map(padObj => {
        const padBox = new THREE.Box3().setFromObject(padObj);
        // Expand slightly to prevent trees right on the edge
        padBox.expandByScalar(TREE_TRUNK_RADIUS * 3); 
        return padBox;
    });

    const SIDE_TREE_COUNT = 32;
    const CENTRAL_TREE_COUNT = 8;
    const TOTAL_TREE_COUNT = SIDE_TREE_COUNT + CENTRAL_TREE_COUNT;

    for (let i = 0; i < TOTAL_TREE_COUNT; i++) {
        const treeGroup = new THREE.Group(); // Group trunk and canopy

        // Trunk
        const trunkGeometry = new THREE.CylinderGeometry(TREE_TRUNK_RADIUS * 0.7, TREE_TRUNK_RADIUS, TREE_TRUNK_HEIGHT, 8);
        const trunkMesh = new THREE.Mesh(trunkGeometry, trunkMaterial);
        trunkMesh.position.y = groundY + TREE_TRUNK_HEIGHT / 2;
        trunkMesh.castShadow = true;
        trunkMesh.receiveShadow = true;
        treeGroup.add(trunkMesh);

        // Canopy (Sphere)
        const canopyGeometry = new THREE.SphereGeometry(TREE_CANOPY_RADIUS, 12, 8);
        const canopyMesh = new THREE.Mesh(canopyGeometry, leafMaterial);
        canopyMesh.position.y = groundY + TREE_CANOPY_HEIGHT_OFFSET + TREE_CANOPY_RADIUS * 0.5;
        canopyMesh.castShadow = true;
        // canopyMesh.receiveShadow = true; // Optional for leaves
        treeGroup.add(canopyMesh);

        let x, z;
        let validPosition = false;
        let attempts = 0;
        const maxAttempts = 50; // Max attempts to find a valid position

        while (!validPosition && attempts < maxAttempts) {
            const margin = TREE_TRUNK_RADIUS * 2; // Min distance from platform physical edge
            const sideBandWidth = 10; // How deep the "side" band is from the margin

            if (i < SIDE_TREE_COUNT) {
                // Place on sides
                const sideChoice = Math.random();

                if (sideChoice < 0.25) { // Left side strip
                    x = -halfPlatformWidth + margin + Math.random() * (sideBandWidth - margin);
                    z = (Math.random() - 0.5) * (platformDepth - margin * 2);
                } else if (sideChoice < 0.5) { // Right side strip
                    x = halfPlatformWidth - margin - Math.random() * (sideBandWidth - margin);
                    z = (Math.random() - 0.5) * (platformDepth - margin * 2);
                } else if (sideChoice < 0.75) { // Top side strip (far Z)
                    // X range for top/bottom strips is inset to avoid corners already covered by L/R strips
                    x = (Math.random() - 0.5) * (platformWidth - margin * 2 - (sideBandWidth - margin) * 2);
                    z = -halfPlatformDepth + margin + Math.random() * (sideBandWidth - margin);
                } else { // Bottom side strip (near Z)
                    x = (Math.random() - 0.5) * (platformWidth - margin * 2 - (sideBandWidth - margin) * 2);
                    z = halfPlatformDepth - margin - Math.random() * (sideBandWidth - margin);
                }
            } else {
                // Place more centrally
                // Central region is platformWidth/Depth shrunk, ensure it's inside the side bands
                const centralRegionWidth = platformWidth - margin * 2 - (sideBandWidth - margin) * 2;
                const centralRegionDepth = platformDepth - margin * 2 - (sideBandWidth - margin) * 2;
                
                x = (Math.random() - 0.5) * centralRegionWidth;
                z = (Math.random() - 0.5) * centralRegionDepth;
            }
            
            treeGroup.position.set(x, 0, z); // Temporarily set position to check

            validPosition = true;

            // Check against exclusion pads
            const treeBasePoint = new THREE.Vector3(x, groundY, z);
            for (const padBox of exclusionPads) {
                if (padBox.containsPoint(treeBasePoint)) {
                    validPosition = false;
                    break;
                }
            }
            if (!validPosition) {
                attempts++;
                continue;
            }

            // Check against other trees (simple distance check for trunks)
            for (const existingTree of trees) {
                const distSq = existingTree.position.distanceToSquared(treeGroup.position);
                if (distSq < (TREE_TRUNK_RADIUS * 4) ** 2) { // Min separation (2 * radius for each tree)
                    validPosition = false;
                    break;
                }
            }
            attempts++;
        }
        
        if (!validPosition) {
             console.warn(`Could not find a valid position for tree ${i + 1} after ${maxAttempts} attempts. Skipping.`);
             trunkGeometry.dispose();
             canopyGeometry.dispose();
             continue; // Skip this tree
        }


        treeGroup.position.set(x, 0, z); // Final position if valid
        scene.add(treeGroup);
        trees.push(treeGroup);

        // Add trunk bounding box for collision with player
        const trunkWorldPosition = new THREE.Vector3();
        // The trunkMesh is relative to treeGroup, treeGroup.position is set.
        // So, trunkWorldPosition is treeGroup.position + trunkMesh.position (which is y-offset only)
        trunkWorldPosition.set(
            treeGroup.position.x, 
            groundY + trunkMesh.position.y - TREE_TRUNK_HEIGHT / 2, // Base of the trunk cylinder
            treeGroup.position.z
        );

        const trunkCollisionBox = new THREE.Box3(
            new THREE.Vector3(
                trunkWorldPosition.x - TREE_TRUNK_RADIUS,
                groundY, // Collision from ground up to trunk height
                trunkWorldPosition.z - TREE_TRUNK_RADIUS
            ),
            new THREE.Vector3(
                trunkWorldPosition.x + TREE_TRUNK_RADIUS,
                groundY + TREE_TRUNK_HEIGHT,
                trunkWorldPosition.z + TREE_TRUNK_RADIUS
            )
        );
        allGameWalls.push(trunkCollisionBox);
    }
    // Materials trunkMaterial and leafMaterial are created once and shared by all trees.
    // They should not be disposed here.
}

function createClouds(spreadWidth, spreadDepth) {
    if (!cloudTexture) {
        console.warn("Cloud texture not loaded, skipping cloud creation.");
        return;
    }

    const cloudMaterial = new THREE.MeshBasicMaterial({
        map: cloudTexture,
        transparent: true,
        alphaTest: 0.1, // Adjust this value if edges are too sharp or too faded
        depthWrite: false, // Clouds shouldn't typically write to depth buffer to avoid sorting issues with other transparent objects if they overlap much
        side: THREE.DoubleSide // Render both sides of the plane
    });

    const minCloudHeight = 30;
    const maxCloudHeight = 50;
    const minCloudSize = 15;
    const maxCloudSize = 35;

    for (let i = 0; i < CLOUD_COUNT; i++) {
        const cloudWidth = minCloudSize + Math.random() * (maxCloudSize - minCloudSize);
        // Attempt to maintain aspect ratio of the texture, or make it somewhat variable
        const cloudHeight = cloudWidth * (cloudTexture.image ? (cloudTexture.image.height / cloudTexture.image.width) : 0.5) * (0.8 + Math.random() * 0.4);

        const cloudGeometry = new THREE.PlaneGeometry(cloudWidth, cloudHeight);
        const cloudMesh = new THREE.Mesh(cloudGeometry, cloudMaterial);

        cloudMesh.position.x = (Math.random() - 0.5) * spreadWidth;
        cloudMesh.position.y = minCloudHeight + Math.random() * (maxCloudHeight - minCloudHeight);
        cloudMesh.position.z = (Math.random() - 0.5) * spreadDepth;

        // Rotate clouds to face the camera (or billboarding) can be complex.
        // For simplicity, let them be static planes. Or make them always face Y axis.
        // cloudMesh.lookAt(camera.position); // This would make them always face camera, but can be jittery.
        // A simpler approach is to have them mostly upright or slightly tilted.
        cloudMesh.rotation.x = Math.random() * 0.2 - 0.1; // Slight random tilt
        cloudMesh.rotation.y = Math.random() * Math.PI * 2; // Random orientation around Y

        scene.add(cloudMesh);
        clouds.push({
            mesh: cloudMesh,
            speed: 0.2 + Math.random() * 0.5 // Slower speed for clouds
        });
    }
    // The cloudMaterial is shared, so it's not disposed here.
    // Geometries are unique per cloud, they will be disposed if clouds are removed.
}

function createEnemies() {
    if (!platform || !platform.geometry || !platform.geometry.parameters) {
        console.error("Platform not ready for enemy creation.");
        return;
    }
    if (!enemyGeometry || !enemyMaterial) {
        console.error("Enemy assets (geometry/material) not ready.");
        return;
    }

    const platformWidth = platform.geometry.parameters.width;
    const platformDepth = platform.geometry.parameters.depth;

    for (let i = 0; i < ENEMY_COUNT; i++) {
        const enemyMesh = new THREE.Mesh(enemyGeometry, enemyMaterial);
        enemyMesh.castShadow = true;
        enemyMesh.receiveShadow = false; 

        // Enemy Gun
        const enemyGunGeometry = new THREE.BoxGeometry(0.08, 0.10, 0.4); // Smaller gun
        const enemyGunMaterial = new THREE.MeshStandardMaterial({ color: 0x383838 });
        const enemyGunMesh = new THREE.Mesh(enemyGunGeometry, enemyGunMaterial);
        // Position gun in front of enemy, slightly up. Enemy local Z is "forward" if it were to rotate.
        // Since it doesn't rotate with movement, this means gun points along world Z if enemy isn't rotated.
        // This is fine as shooting is random direction.
        enemyGunMesh.position.set(0, 0.1, ENEMY_RADIUS + enemyGunGeometry.parameters.depth / 2);
        
        const enemyMuzzle = new THREE.Object3D();
        enemyMuzzle.position.set(0, 0, -enemyGunGeometry.parameters.depth / 2); // Tip of the gun
        enemyGunMesh.add(enemyMuzzle);
        enemyMesh.add(enemyGunMesh); // Add gun to the enemy


        let x, z;
        let tooCloseToOtherEnemy;
        let attempts = 0;
        const maxAttempts = 30; 
        const minSpawnDistanceFromCenter = 5.0; 
        const minEnemySeparation = ENEMY_RADIUS * 4; 

        do {
            tooCloseToOtherEnemy = false;
            x = (Math.random() - 0.5) * (platformWidth - ENEMY_RADIUS * 4); 
            z = (Math.random() - 0.5) * (platformDepth - ENEMY_RADIUS * 4); 
            
            if (Math.sqrt(x*x + z*z) < minSpawnDistanceFromCenter) { 
                tooCloseToOtherEnemy = true; 
                attempts++;
                continue;
            }

            for (const existingEnemy of enemies) {
                const distToExisting = Math.sqrt(
                    (x - existingEnemy.mesh.position.x)**2 + 
                    (z - existingEnemy.mesh.position.z)**2
                );
                if (distToExisting < minEnemySeparation) { 
                    tooCloseToOtherEnemy = true;
                    break;
                }
            }
            attempts++;

        } while (tooCloseToOtherEnemy && attempts < maxAttempts);
        
        if (attempts >= maxAttempts && tooCloseToOtherEnemy) {
            console.warn("Could not find an ideal position for an enemy after max attempts. Placing with wider random range.");
            x = (Math.random() - 0.5) * (platformWidth - ENEMY_RADIUS * 2); 
            z = (Math.random() - 0.5) * (platformDepth - ENEMY_RADIUS * 2);
        }

        enemyMesh.position.set(x, ENEMY_HEIGHT / 2, z); 
        scene.add(enemyMesh);

        // Create Health Bar HTML
        const healthBarDiv = document.createElement('div');
        healthBarDiv.className = 'health-bar';

        const healthTextSpan = document.createElement('span');
        healthTextSpan.className = 'health-bar-text';
        healthBarDiv.appendChild(healthTextSpan);

        const healthBarValueWrapper = document.createElement('div');
        healthBarValueWrapper.className = 'health-bar-value-wrapper';
        healthBarDiv.appendChild(healthBarValueWrapper);

        const healthBarValueDiv = document.createElement('div');
        healthBarValueDiv.className = 'health-bar-value';
        healthBarValueWrapper.appendChild(healthBarValueDiv);
        
        const healthBarLabel = new CSS2DObject(healthBarDiv);
        healthBarLabel.position.set(0, ENEMY_HEIGHT / 2 + 0.5, 0); // Position above the enemy
        enemyMesh.add(healthBarLabel); // Attach to enemy mesh


        // Initialize movement properties
        const initialAngle = Math.random() * Math.PI * 2;
        const moveDir = new THREE.Vector3(Math.cos(initialAngle), 0, Math.sin(initialAngle));
        
        const newEnemy = { 
            mesh: enemyMesh, 
            id: `enemy_${i}`,
            health: ENEMY_MAX_HEALTH,
            maxHealth: ENEMY_MAX_HEALTH,
            healthBar: {
                div: healthBarDiv,
                textSpan: healthTextSpan,
                valueDiv: healthBarValueDiv,
                labelObject: healthBarLabel
            },
            moveDirection: moveDir,
            currentSpeed: ENEMY_MOVE_SPEED_BASE * (ENEMY_MIN_SPEED_FACTOR + Math.random() * (ENEMY_MAX_SPEED_FACTOR - ENEMY_MIN_SPEED_FACTOR)),
            timeUntilDirectionChange: ENEMY_MIN_DIR_CHANGE_TIME + Math.random() * (ENEMY_MAX_DIR_CHANGE_TIME - ENEMY_MIN_DIR_CHANGE_TIME),
            gun: enemyGunMesh,
            muzzle: enemyMuzzle,
            timeUntilNextShotAttempt: ENEMY_MIN_SHOOT_INTERVAL + Math.random() * (ENEMY_MAX_SHOOT_INTERVAL - ENEMY_MIN_SHOOT_INTERVAL),
            shootCooldownTimer: 0,
            target: null, 
            respawnTimer: 0, // Initialize respawn timer
            velocityY: 0,
            onGround: true,
            timeUntilNextJumpAttempt: NPC_MIN_JUMP_INTERVAL + Math.random() * (NPC_MAX_JUMP_INTERVAL - NPC_MIN_JUMP_INTERVAL)
        };
        enemies.push(newEnemy);
        updateEnemyHealthBar(newEnemy); // Initialize health bar display
    }
}

function createTeammates() {
    if (!teammateGeometry || !teammateMaterial || !platform || !platform.geometry) {
        console.warn("Teammate assets or platform not ready for teammate creation.");
        return;
    }
    if (teammates.length > 0) {
        console.log("Teammates already created.");
        return;
    }

    const groundY = platform.position.y + platform.geometry.parameters.height / 2;
    // Spawn positions relative to player's initial position (0,0,0) or a defined point.
    // For simplicity, using player's initial area.
    const spawnPositions = [
        new THREE.Vector3(-TEAMMATE_SPAWN_OFFSET, groundY + TEAMMATE_HEIGHT / 2, -TEAMMATE_SPAWN_OFFSET),
        new THREE.Vector3( TEAMMATE_SPAWN_OFFSET, groundY + TEAMMATE_HEIGHT / 2, -TEAMMATE_SPAWN_OFFSET),
        new THREE.Vector3(-TEAMMATE_SPAWN_OFFSET, groundY + TEAMMATE_HEIGHT / 2,  TEAMMATE_SPAWN_OFFSET),
        new THREE.Vector3( TEAMMATE_SPAWN_OFFSET, groundY + TEAMMATE_HEIGHT / 2,  TEAMMATE_SPAWN_OFFSET),
    ];

    for (let i = 0; i < TEAMMATE_COUNT; i++) {
        const teammateMesh = new THREE.Mesh(teammateGeometry, teammateMaterial);
        teammateMesh.castShadow = true;
        
        if (spawnPositions[i]) {
            teammateMesh.position.copy(spawnPositions[i]);
        } else { 
            const angle = (i / TEAMMATE_COUNT) * Math.PI * 2;
            const x = player.position.x + TEAMMATE_SPAWN_OFFSET * 1.5 * Math.cos(angle);
            const z = player.position.z + TEAMMATE_SPAWN_OFFSET * 1.5 * Math.sin(angle);
            teammateMesh.position.set(x, groundY + TEAMMATE_HEIGHT / 2, z);
        }
        
        // Ensure teammates are within platform bounds
        const halfPlatformWidth = platform.geometry.parameters.width / 2 - TEAMMATE_RADIUS;
        const halfPlatformDepth = platform.geometry.parameters.depth / 2 - TEAMMATE_RADIUS;
        teammateMesh.position.x = Math.max(-halfPlatformWidth, Math.min(halfPlatformWidth, teammateMesh.position.x));
        teammateMesh.position.z = Math.max(-halfPlatformDepth, Math.min(halfPlatformDepth, teammateMesh.position.z));

        scene.add(teammateMesh);
        
        // Create Health Bar HTML for Teammate
        const healthBarDiv = document.createElement('div');
        healthBarDiv.className = 'health-bar'; // Reuse enemy health bar styles

        const healthTextSpan = document.createElement('span');
        healthTextSpan.className = 'health-bar-text';
        healthBarDiv.appendChild(healthTextSpan);

        const healthBarValueWrapper = document.createElement('div');
        healthBarValueWrapper.className = 'health-bar-value-wrapper';
        healthBarDiv.appendChild(healthBarValueWrapper);

        const healthBarValueDiv = document.createElement('div');
        healthBarValueDiv.className = 'health-bar-value';
        healthBarValueWrapper.appendChild(healthBarValueDiv);
        
        const healthBarLabel = new CSS2DObject(healthBarDiv);
        // Position above the teammate, slightly adjusted from enemy's offset
        healthBarLabel.position.set(0, TEAMMATE_HEIGHT / 2 + TEAMMATE_HEALTH_BAR_OFFSET_Y, 0); 
        teammateMesh.add(healthBarLabel); // Attach to teammate mesh

        const initialAngle = Math.random() * Math.PI * 2;
        const moveDir = new THREE.Vector3(Math.cos(initialAngle), 0, Math.sin(initialAngle));

        const newTeammate = {
            mesh: teammateMesh,
            shootCooldown: TEAMMATE_SHOOT_COOLDOWN_MIN + Math.random() * (TEAMMATE_SHOOT_COOLDOWN_MAX - TEAMMATE_SHOOT_COOLDOWN_MIN),
            targetEnemy: null,
            moveDirection: moveDir,
            currentSpeed: TEAMMATE_MOVE_SPEED_BASE * (TEAMMATE_MIN_SPEED_FACTOR + Math.random() * (TEAMMATE_MAX_SPEED_FACTOR - TEAMMATE_MIN_SPEED_FACTOR)),
            timeUntilDirectionChange: TEAMMATE_MIN_DIR_CHANGE_TIME + Math.random() * (TEAMMATE_MAX_DIR_CHANGE_TIME - TEAMMATE_MIN_DIR_CHANGE_TIME),
            health: TEAMMATE_MAX_HEALTH, 
            maxHealth: TEAMMATE_MAX_HEALTH,
            healthBar: { // Store health bar elements
                div: healthBarDiv,
                textSpan: healthTextSpan,
                valueDiv: healthBarValueDiv,
                labelObject: healthBarLabel
            },
            respawnTimer: 0, // Initialize respawn timer for teammates
            velocityY: 0,
            onGround: true,
            timeUntilNextJumpAttempt: NPC_MIN_JUMP_INTERVAL + Math.random() * (NPC_MAX_JUMP_INTERVAL - NPC_MIN_JUMP_INTERVAL)
        };
        teammates.push(newTeammate);
        updateTeammateHealthBar(newTeammate); // Initialize health bar display
    }
}

// Helper function for collision checking against all game walls
function checkPlayerWallCollision() {
    if (!player || !player.geometry || allGameWalls.length === 0) return false;

    // Ensure player's matrixWorld is current to get accurate world-space bounding box
    player.updateMatrixWorld(true); 

    const playerWorldAABB = new THREE.Box3();
    if (player.geometry.boundingBox === null) { 
        console.error("Player geometry boundingBox is null in checkPlayerWallCollision!");
        player.geometry.computeBoundingBox(); // Fallback, but should be pre-computed
    }
    playerWorldAABB.copy(player.geometry.boundingBox).applyMatrix4(player.matrixWorld);
    
    for (const wallBox of allGameWalls) { // Iterate over the combined wall array
        if (playerWorldAABB.intersectsBox(wallBox)) {
            return true; // Collision detected
        }
    }
    return false; // No collision
}

function updatePlayerHealthDisplay() {
    if (!playerHealthBarTextElement || !playerHealthBarValueElement) {
        // console.error("Player health bar elements not available to update."); // Can be noisy
        return;
    }

    const currentDisplayHealth = Math.max(0, playerCurrentHealth); // Don't display negative health
    const healthPercentage = (currentDisplayHealth / playerMaxHealth) * 100;
    playerHealthBarTextElement.textContent = `${Math.round(currentDisplayHealth)}/${playerMaxHealth}`;
    playerHealthBarValueElement.style.width = `${healthPercentage}%`;

    if (healthPercentage <= 25) {
        playerHealthBarValueElement.style.backgroundColor = 'red';
    } else if (healthPercentage <= 50) {
        playerHealthBarValueElement.style.backgroundColor = 'orange';
    } else {
        playerHealthBarValueElement.style.backgroundColor = '#4CAF50'; // Green for good health
    }
}

function updateAmmoDisplay() {
    if (!ammoDisplayElement) {
        // console.error("Ammo display element not found."); // Can be noisy
        return;
    }
    if (playerIsReloading) {
        ammoDisplayElement.textContent = `Reloading... (${playerReloadTimer.toFixed(1)}s)`;
    } else {
        ammoDisplayElement.textContent = `Ammo: ${playerCurrentAmmoInClip}/${PLAYER_MAX_AMMO_IN_CLIP}`;
    }
}

function updateScoreDisplay() {
    if (!redScoreBarTextElement || !redScoreBarValueElement || !blueScoreBarTextElement || !blueScoreBarValueElement) {
        // console.error("Score bar elements not found for updating display."); // Can be noisy
        return;
    }
    redScoreBarTextElement.textContent = `RED: ${redTeamScore}`;
    blueScoreBarTextElement.textContent = `BLUE: ${blueTeamScore}`;

    const redPercentage = (redTeamScore / MAX_TEAM_SCORE) * 100;
    const bluePercentage = (blueTeamScore / MAX_TEAM_SCORE) * 100;

    redScoreBarValueElement.style.width = `${Math.min(100, redPercentage)}%`;
    blueScoreBarValueElement.style.width = `${Math.min(100, bluePercentage)}%`;

    // TODO: Optional: Add win condition check here
    // if (redTeamScore >= MAX_TEAM_SCORE) { console.log("Red Team Wins!"); /* Handle game over */ }
    // if (blueTeamScore >= MAX_TEAM_SCORE) { console.log("Blue Team Wins!"); /* Handle game over */ }
}

function updateEnemyHealthBar(enemy) {
    if (!enemy || !enemy.healthBar) return;

    const healthPercentage = (enemy.health / enemy.maxHealth) * 100;
    enemy.healthBar.textSpan.textContent = `${Math.max(0, Math.round(enemy.health))}/${enemy.maxHealth}`; // Use Math.round for display
    enemy.healthBar.valueDiv.style.width = `${healthPercentage}%`;

    if (healthPercentage <= 25) {
        enemy.healthBar.valueDiv.style.backgroundColor = 'red';
    } else if (healthPercentage <= 50) {
        enemy.healthBar.valueDiv.style.backgroundColor = 'orange';
    } else {
        enemy.healthBar.valueDiv.style.backgroundColor = 'limegreen';
    }
}

function updateTeammateHealthBar(teammate) {
    if (!teammate || !teammate.healthBar) return;

    const healthPercentage = (teammate.health / teammate.maxHealth) * 100;
    // Use Math.round for cleaner display, ensure health doesn't show negative if it somehow drops below 0 before removal
    teammate.healthBar.textSpan.textContent = `${Math.max(0, Math.round(teammate.health))}/${teammate.maxHealth}`;
    teammate.healthBar.valueDiv.style.width = `${healthPercentage}%`;

    // Color coding for teammate health bar (can be same or different from enemy)
    if (healthPercentage <= 25) {
        teammate.healthBar.valueDiv.style.backgroundColor = 'darkred'; // Slightly different red
    } else if (healthPercentage <= 50) {
        teammate.healthBar.valueDiv.style.backgroundColor = 'darkorange'; // Slightly different orange
    } else {
        teammate.healthBar.valueDiv.style.backgroundColor = '#32CD32'; // LimeGreen, or a distinct "friendly" green
    }
}

function setupMobileControls() {
    const keyButtons = [
        { id: 'btn-forward', key: 'KeyW' },
        { id: 'btn-backward', key: 'KeyS' },
        { id: 'btn-left', key: 'KeyA' },   
        { id: 'btn-right', key: 'KeyD' },  
        { id: 'btn-jump', key: 'Space' }
    ];

    keyButtons.forEach(buttonInfo => {
        const btnElement = document.getElementById(buttonInfo.id);
        if (btnElement) {
            const press = (e) => {
                e.preventDefault();
                keysPressed[buttonInfo.key] = true;
                btnElement.classList.add('button-pressed'); 
            };
            const release = (e) => {
                e.preventDefault();
                keysPressed[buttonInfo.key] = false;
                btnElement.classList.remove('button-pressed'); 
            };

            btnElement.addEventListener('touchstart', press, { passive: false });
            btnElement.addEventListener('touchend', release, { passive: false });
            btnElement.addEventListener('touchcancel', release, { passive: false });

            btnElement.addEventListener('mousedown', press);
            btnElement.addEventListener('mouseup', release);
            btnElement.addEventListener('mouseleave', (e) => {
                if (keysPressed[buttonInfo.key]) {
                    release(e);
                } else {
                    btnElement.classList.remove('button-pressed');
                }
            });
        }
    });

    const shootButton = document.getElementById('btn-shoot');
    if (shootButton) {
        const pressShoot = (e) => {
            e.preventDefault();
            if (audioContext && audioContext.state === 'suspended') {
                audioContext.resume();
            }
            handleShoot();
            shootButton.classList.add('button-pressed');
        };
        const releaseShoot = (e) => {
            e.preventDefault();
            shootButton.classList.remove('button-pressed');
        };

        shootButton.addEventListener('touchstart', pressShoot, { passive: false });
        shootButton.addEventListener('touchend', releaseShoot, { passive: false });
        shootButton.addEventListener('touchcancel', releaseShoot, { passive: false });
        
        shootButton.addEventListener('mousedown', pressShoot);
        shootButton.addEventListener('mouseup', releaseShoot);
        shootButton.addEventListener('mouseleave', (e) => { 
            shootButton.classList.remove('button-pressed');
        });
    }
}

function handleShoot() {
    if (isGameOver || playerIsDead) return; // Cannot shoot if game over or dead
    if (playerIsReloading || playerCurrentAmmoInClip <= 0) {
        if (!playerIsReloading && playerCurrentAmmoInClip <= 0) {
            // Auto-reload or prompt
            handleReload(); // Attempt to auto-reload if empty
        }
        return;
    }

    if (shootSoundBuffer && audioContext) {
        playSound(shootSoundBuffer);
    }
    playerCurrentAmmoInClip--;
    updateAmmoDisplay();

    const projectileGeometry = new THREE.SphereGeometry(0.08, 8, 8); 
    const projectileMaterial = new THREE.MeshStandardMaterial({ color: 0xffff00, emissive: 0xffff00, emissiveIntensity: 0.5 });
    const projectileMesh = new THREE.Mesh(projectileGeometry, projectileMaterial);
    projectileMesh.castShadow = true;

    const muzzleWorldPosition = new THREE.Vector3();
    muzzle.getWorldPosition(muzzleWorldPosition);
    projectileMesh.position.copy(muzzleWorldPosition);

    const projectileDirection = new THREE.Vector3();
    camera.getWorldDirection(projectileDirection);

    const projectileVelocity = projectileDirection.multiplyScalar(PROJECTILE_SPEED);

    projectiles.push({
        mesh: projectileMesh,
        velocity: projectileVelocity.clone(), 
        spawnTime: clock.getElapsedTime(),
        shooterId: room?.clientId || 'singleplayer' // Add shooter ID
    });
    scene.add(projectileMesh);

    // Broadcast player projectile in multiplayer
    if (isMultiplayer && room) {
        room.send({
            type: "playerProjectile",
            shooterId: room.clientId,
            position: muzzleWorldPosition.toArray(),
            direction: projectileDirection.toArray(),
            timestamp: clock.getElapsedTime()
        });
    }

    if (playerCurrentAmmoInClip <= 0) {
        handleReload(); // Auto-reload after firing last shot
    }
}

function handleReload() {
    if (isGameOver || playerIsDead) return; // Cannot reload if game over or dead
    if (playerIsReloading || playerCurrentAmmoInClip === PLAYER_MAX_AMMO_IN_CLIP) {
        return; // Already reloading or clip is full
    }
    playerIsReloading = true;
    playerReloadTimer = PLAYER_RELOAD_TIME;
    
    if (reloadSoundBuffer && audioContext) {
        playSound(reloadSoundBuffer);
    }
    
    console.log("Reloading...");
    if (tf2ScoutViewImageElement) tf2ScoutViewImageElement.style.display = 'none';
    if (gun) gun.visible = false;
    if (crosshairElement) crosshairElement.style.display = 'none'; // New: Hide crosshair

    updateAmmoDisplay(); 
}

function updateReload(deltaTime) {
    if (playerIsDead && playerIsReloading) { // If died while reloading, cancel reload visually but keep state
        playerIsReloading = false; // Or let it finish silently and then player respawns with full clip
                                   // For now, let's simplify: if died, gun is hidden anyway.
                                   // On respawn, full clip is given.
        if (tf2ScoutViewImageElement) tf2ScoutViewImageElement.style.display = 'none';
        if (gun) gun.visible = false;
        if (crosshairElement) crosshairElement.style.display = 'none'; // New: Hide crosshair
        updateAmmoDisplay(); // Clear "Reloading..." text
        return;
    }
    if (playerIsReloading) {
        playerReloadTimer -= deltaTime;
        updateAmmoDisplay(); // Update timer in UI
        if (crosshairElement) crosshairElement.style.display = 'none'; // New: Hide crosshair during reload

        if (playerReloadTimer <= 0) {
            playerIsReloading = false;
            playerCurrentAmmoInClip = PLAYER_MAX_AMMO_IN_CLIP;
            playerReloadTimer = 0;
            
            if (!playerIsDead) { // Only show gun/view if not dead
                if (tf2ScoutViewImageElement) tf2ScoutViewImageElement.style.display = 'block';
                if (gun) gun.visible = true;
                if (crosshairElement) crosshairElement.style.display = 'block'; // New: Show crosshair
            }

            console.log("Reload complete.");
            updateAmmoDisplay();
        }
    }
}

function handleEnemyShoot(enemy, target) { 
    if (shootSoundBuffer && audioContext) { 
        playSound(shootSoundBuffer);
    }

    const projectileMesh = new THREE.Mesh(enemyProjectileGeometry, enemyProjectileMaterial);
    projectileMesh.castShadow = true;

    const muzzleWorldPosition = new THREE.Vector3();
    enemy.muzzle.getWorldPosition(muzzleWorldPosition);
    projectileMesh.position.copy(muzzleWorldPosition);

    let projectileDirection = new THREE.Vector3();
    let targetPosition = new THREE.Vector3();

    if (target) {
        if (target === player) { 
            targetPosition.copy(player.position); 
        } else if (target.mesh && target.mesh.position) { 
            targetPosition.copy(target.mesh.position);
        } else {
            console.warn("Enemy trying to shoot an invalid target type:", target);
            enemy.gun.getWorldDirection(projectileDirection); 
            projectileDirection.negate(); 
        }

        if (target === player || (target.mesh && target.mesh.position)) { 
             projectileDirection.subVectors(targetPosition, muzzleWorldPosition).normalize();
    
            const angleY = Math.atan2(projectileDirection.x, projectileDirection.z);
            enemy.gun.rotation.y = angleY;
        }

    } else {
        console.warn("handleEnemyShoot called without a target.");
        const randomGunRotationY = Math.random() * Math.PI * 2;
        enemy.gun.rotation.y = randomGunRotationY;
        projectileDirection.set(Math.sin(randomGunRotationY), 0, -Math.cos(randomGunRotationY)).normalize();
    }


    const projectileVelocity = projectileDirection.multiplyScalar(ENEMY_PROJECTILE_SPEED);

    enemyProjectiles.push({
        mesh: projectileMesh,
        velocity: projectileVelocity,
        spawnTime: clock.getElapsedTime(),
        shooterId: enemy.id // Add shooter ID for multiplayer tracking
    });
    scene.add(projectileMesh);
    
    // Broadcast projectile in multiplayer
    if (isMultiplayer && room) {
        room.send({
            type: "enemyProjectile",
            enemyId: enemy.id,
            position: muzzleWorldPosition.toArray(),
            direction: projectileDirection.toArray(),
            timestamp: clock.getElapsedTime()
        });
    }
}

function handleTeammateShoot(teammate, targetEnemy) {
    if (shootSoundBuffer && audioContext) { 
        playSound(shootSoundBuffer);
    }

    const projectileMesh = new THREE.Mesh(teammateProjectileGeometry, teammateProjectileMaterial);
    projectileMesh.castShadow = true; // Teammate projectiles can cast shadows

    const projectileOrigin = teammate.mesh.position.clone();
    
    projectileMesh.position.copy(projectileOrigin);

    const enemyCenterPos = targetEnemy.mesh.position.clone();
    
    const direction = new THREE.Vector3().subVectors(enemyCenterPos, projectileOrigin).normalize();
    const velocity = direction.multiplyScalar(TEAMMATE_PROJECTILE_SPEED);

    teammateProjectiles.push({
        mesh: projectileMesh,
        velocity: velocity,
        spawnTime: clock.getElapsedTime()
    });
    scene.add(projectileMesh);
}

function updateProjectiles(deltaTime) {
    const currentTime = clock.getElapsedTime();
    for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.mesh.position.addScaledVector(p.velocity, deltaTime);

        let projectileHitSomething = false;

        for (let j = enemies.length - 1; j >= 0; j--) {
            const enemy = enemies[j];
            if (!enemy.mesh || !enemy.mesh.parent) continue; 

            const projectileRadius = p.mesh.geometry.parameters.radius;
            const capsuleObjectRadius = ENEMY_RADIUS; // Radius of the enemy capsule
            
            const capsuleCylinderHeight = ENEMY_HEIGHT - 2 * ENEMY_RADIUS; 

            const projectileCenter = p.mesh.position;
            const enemyCapsuleWorldCenter = enemy.mesh.position;

            _projHit_segmentPointA.set(
                enemyCapsuleWorldCenter.x,
                enemyCapsuleWorldCenter.y - capsuleCylinderHeight / 2,
                enemyCapsuleWorldCenter.z
            );
            _projHit_segmentPointB.set(
                enemyCapsuleWorldCenter.x,
                enemyCapsuleWorldCenter.y + capsuleCylinderHeight / 2,
                enemyCapsuleWorldCenter.z
            );

            _projHit_lineVec.subVectors(_projHit_segmentPointB, _projHit_segmentPointA); 

            if (_projHit_lineVec.lengthSq() < 1e-9) { 
                _projHit_closestPointOnSegment.copy(_projHit_segmentPointA); 
            } else {
                _projHit_pointVec.subVectors(projectileCenter, _projHit_segmentPointA); 
                let t = _projHit_pointVec.dot(_projHit_lineVec) / _projHit_lineVec.lengthSq();
                t = Math.max(0, Math.min(1, t)); 

                _projHit_closestPointOnSegment.copy(_projHit_segmentPointA).addScaledVector(_projHit_lineVec, t);
            }
            
            const distanceToCapsuleSurface = projectileCenter.distanceTo(_projHit_closestPointOnSegment) - capsuleObjectRadius;
            const collisionThreshold = projectileRadius; 

            if (distanceToCapsuleSurface < collisionThreshold) {
                if (enemyHitSoundBuffer && audioContext) {
                    playSound(enemyHitSoundBuffer);
                }

                enemy.health -= 10; 
                updateEnemyHealthBar(enemy); 

                if (enemy.health <= 0) {
                    redTeamScore++; // Red team (player) scores
                    updateScoreDisplay();

                    enemy.health = enemy.maxHealth;
                    enemy.respawnTimer = RESPAWN_DELAY;
                    enemy.mesh.position.copy(bluePadSpawnPoint);
                    updateEnemyHealthBar(enemy); 
                    enemy.velocityY = 0;
                    enemy.onGround = true;
                    enemy.timeUntilNextJumpAttempt = NPC_MIN_JUMP_INTERVAL + Math.random() * (NPC_MAX_JUMP_INTERVAL - NPC_MIN_JUMP_INTERVAL);
                }

                scene.remove(p.mesh);
                if (p.mesh.geometry) p.mesh.geometry.dispose();
                if (p.mesh.material) p.mesh.material.dispose();
                projectiles.splice(i, 1);
                
                projectileHitSomething = true;
                break; 
            }
        }

        if (projectileHitSomething) {
            continue; 
        }

        if (currentTime - p.spawnTime > PROJECTILE_LIFESPAN || p.mesh.position.y < (platform.position.y - 10)) {
            scene.remove(p.mesh);
            if (p.mesh.geometry) p.mesh.geometry.dispose(); 
            if (p.mesh.material) p.mesh.material.dispose(); 
            projectiles.splice(i, 1);
        }
    }
}

function updateEnemyProjectiles(deltaTime) {
    const currentTime = clock.getElapsedTime();
    const playerCapsuleLength = playerHeight - 2 * playerRadius;
    const teammateCapsuleLength = TEAMMATE_HEIGHT - 2 * TEAMMATE_RADIUS;


    for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
        const p = enemyProjectiles[i];
        p.mesh.position.addScaledVector(p.velocity, deltaTime);

        let projectileHitSomething = false;

        const projectileRadius = p.mesh.geometry.parameters.radius;
        
        const playerCapsuleObjectRadius = playerRadius;
        const playerProjectileCenter = p.mesh.position;
        const playerWorldCenter = player.position;

        _projHit_segmentPointA.set(
            playerWorldCenter.x,
            playerWorldCenter.y - playerCapsuleLength / 2,
            playerWorldCenter.z
        );
        _projHit_segmentPointB.set(
            playerWorldCenter.x,
            playerWorldCenter.y + playerCapsuleLength / 2,
            playerWorldCenter.z
        );
        
        _projHit_lineVec.subVectors(_projHit_segmentPointB, _projHit_segmentPointA); 

        if (_projHit_lineVec.lengthSq() < 1e-9) {
            _projHit_closestPointOnSegment.copy(_projHit_segmentPointA);
        } else {
            _projHit_pointVec.subVectors(playerProjectileCenter, _projHit_segmentPointA); 
            let t = _projHit_pointVec.dot(_projHit_lineVec) / _projHit_lineVec.lengthSq();
            t = Math.max(0, Math.min(1, t)); 

            _projHit_closestPointOnSegment.copy(_projHit_segmentPointA).addScaledVector(_projHit_lineVec, t);
        }
        
        const distanceToPlayerCapsuleSurface = playerProjectileCenter.distanceTo(_projHit_closestPointOnSegment) - playerCapsuleObjectRadius;
        const playerCollisionThreshold = projectileRadius;

        if (distanceToPlayerCapsuleSurface < playerCollisionThreshold) {
            if (playerHitSoundBuffer && audioContext && !playerIsDead) { // Don't play hit sound if already dead
                playSound(playerHitSoundBuffer);
            }
            
            if (!playerIsDead) { // Only damage if player is not already dead
                playerCurrentHealth -= ENEMY_PROJECTILE_DAMAGE;
                updatePlayerHealthDisplay();
                if (playerCurrentHealth <= 0) {
                    // Score is incremented within handlePlayerDeath to ensure it's counted once
                    handlePlayerDeath(); // Player dies
                }
            }
            
            scene.remove(p.mesh);
            enemyProjectiles.splice(i, 1);
            projectileHitSomething = true;
        }

        if (projectileHitSomething) {
            continue;
        }

        for (let k = teammates.length - 1; k >= 0; k--) {
            const teammate = teammates[k];
            if (!teammate.mesh || !teammate.mesh.parent) continue; 

            const teammateCapsuleObjectRadius = TEAMMATE_RADIUS;
            const teammateProjectileCenter = p.mesh.position; 
            const teammateWorldCenter = teammate.mesh.position;

            _projHit_segmentPointA.set(
                teammateWorldCenter.x,
                teammateWorldCenter.y - teammateCapsuleLength / 2,
                teammateWorldCenter.z
            );
            _projHit_segmentPointB.set(
                teammateWorldCenter.x,
                teammateWorldCenter.y + teammateCapsuleLength / 2,
                teammateWorldCenter.z
            );

            _projHit_lineVec.subVectors(_projHit_segmentPointB, _projHit_segmentPointA); 

            if (_projHit_lineVec.lengthSq() < 1e-9) { 
                _projHit_closestPointOnSegment.copy(_projHit_segmentPointA); 
            } else {
                _projHit_pointVec.subVectors(teammateProjectileCenter, _projHit_segmentPointA); 
                let t = _projHit_pointVec.dot(_projHit_lineVec) / _projHit_lineVec.lengthSq();
                t = Math.max(0, Math.min(1, t)); 

                _projHit_closestPointOnSegment.copy(_projHit_segmentPointA).addScaledVector(_projHit_lineVec, t);
            }
            
            const distanceToTeammateCapsuleSurface = teammateProjectileCenter.distanceTo(_projHit_closestPointOnSegment) - teammateCapsuleObjectRadius;
            const teammateCollisionThreshold = projectileRadius;

            if (distanceToTeammateCapsuleSurface < teammateCollisionThreshold) {
                if (enemyHitSoundBuffer && audioContext) { 
                    playSound(enemyHitSoundBuffer); 
                }

                teammate.health -= ENEMY_PROJECTILE_DAMAGE;
                updateTeammateHealthBar(teammate); 

                if (teammate.health <= 0) {
                    blueTeamScore++; // Blue team (enemy) scores
                    updateScoreDisplay();

                    console.log("Teammate defeated!");
                    teammate.health = teammate.maxHealth;
                    teammate.respawnTimer = TEAMMATE_RESPAWN_DELAY;
                    teammate.mesh.position.copy(redPadSpawnPoint);
                    updateTeammateHealthBar(teammate);
                    teammate.velocityY = 0;
                    teammate.onGround = true;
                    teammate.timeUntilNextJumpAttempt = NPC_MIN_JUMP_INTERVAL + Math.random() * (NPC_MAX_JUMP_INTERVAL - NPC_MIN_JUMP_INTERVAL);
                }
                
                scene.remove(p.mesh);
                enemyProjectiles.splice(i, 1);
                projectileHitSomething = true;
                break; 
            }
        }


        if (projectileHitSomething) {
            continue;
        }
        if (currentTime - p.spawnTime > ENEMY_PROJECTILE_LIFESPAN || p.mesh.position.y < (platform.position.y - 10)) {
            scene.remove(p.mesh);
            enemyProjectiles.splice(i, 1);
        }
    }
}

function updateTeammateProjectiles(deltaTime) {
    const currentTime = clock.getElapsedTime();
    for (let i = teammateProjectiles.length - 1; i >= 0; i--) {
        const p = teammateProjectiles[i];
        p.mesh.position.addScaledVector(p.velocity, deltaTime);

        let projectileHitSomething = false;

        for (let j = enemies.length - 1; j >= 0; j--) {
            const enemy = enemies[j];
            if (!enemy.mesh || !enemy.mesh.parent) continue; 

            const projectileRadius = p.mesh.geometry.parameters.radius;
            const capsuleObjectRadius = ENEMY_RADIUS; 
            const capsuleCylinderHeight = ENEMY_HEIGHT - 2 * ENEMY_RADIUS; 
            const projectileCenter = p.mesh.position;
            const enemyCapsuleWorldCenter = enemy.mesh.position;

            _projHit_segmentPointA.set(
                enemyCapsuleWorldCenter.x,
                enemyCapsuleWorldCenter.y - capsuleCylinderHeight / 2,
                enemyCapsuleWorldCenter.z
            );
            _projHit_segmentPointB.set(
                enemyCapsuleWorldCenter.x,
                enemyCapsuleWorldCenter.y + capsuleCylinderHeight / 2,
                enemyCapsuleWorldCenter.z
            );

            _projHit_lineVec.subVectors(_projHit_segmentPointB, _projHit_segmentPointA); 

            if (_projHit_lineVec.lengthSq() < 1e-9) { 
                _projHit_closestPointOnSegment.copy(_projHit_segmentPointA); 
            } else {
                _projHit_pointVec.subVectors(projectileCenter, _projHit_segmentPointA); 
                let t = _projHit_pointVec.dot(_projHit_lineVec) / _projHit_lineVec.lengthSq();
                t = Math.max(0, Math.min(1, t)); 

                _projHit_closestPointOnSegment.copy(_projHit_segmentPointA).addScaledVector(_projHit_lineVec, t);
            }
            
            const distanceToCapsuleSurface = projectileCenter.distanceTo(_projHit_closestPointOnSegment) - capsuleObjectRadius;
            const collisionThreshold = projectileRadius;

            if (distanceToCapsuleSurface < collisionThreshold) {
                if (enemyHitSoundBuffer && audioContext) {
                    playSound(enemyHitSoundBuffer);
                }

                enemy.health -= TEAMMATE_PROJECTILE_DAMAGE;
                updateEnemyHealthBar(enemy); 

                if (enemy.health <= 0) {
                    redTeamScore++; // Red team (teammate) scores
                    updateScoreDisplay();
                    
                    enemy.health = enemy.maxHealth;
                    enemy.respawnTimer = RESPAWN_DELAY;
                    enemy.mesh.position.copy(bluePadSpawnPoint);
                    updateEnemyHealthBar(enemy); 
                    enemy.velocityY = 0;
                    enemy.onGround = true;
                    enemy.timeUntilNextJumpAttempt = NPC_MIN_JUMP_INTERVAL + Math.random() * (NPC_MAX_JUMP_INTERVAL - NPC_MIN_JUMP_INTERVAL);
                }

                scene.remove(p.mesh);
                teammateProjectiles.splice(i, 1);
                
                projectileHitSomething = true;
                break; 
            }
        }

        if (projectileHitSomething) {
            continue;
        }

        if (currentTime - p.spawnTime > TEAMMATE_PROJECTILE_LIFESPAN || p.mesh.position.y < (platform.position.y - 10)) {
            scene.remove(p.mesh);
            teammateProjectiles.splice(i, 1);
        }
    }
}

function updateEnemies(deltaTime) {
    if (isGameOver) return; // Stop enemy updates if game over
    if (!platform || !platform.geometry || !platform.geometry.parameters) return;
    const halfPlatformWidth = platform.geometry.parameters.width / 2;
    const halfPlatformDepth = platform.geometry.parameters.depth / 2;
    const minX = -halfPlatformWidth + ENEMY_RADIUS;
    const maxX = halfPlatformWidth - ENEMY_RADIUS;
    const minZ = -halfPlatformDepth + ENEMY_RADIUS;
    const maxZ = halfPlatformDepth - ENEMY_RADIUS;

    for (const enemy of enemies) {
        if (!enemy.mesh || !enemy.mesh.parent) continue; 

        if (enemy.respawnTimer > 0) {
            enemy.respawnTimer -= deltaTime;
            if (enemy.respawnTimer <= 0) {
                enemy.timeUntilDirectionChange = 0.1 + Math.random() * 0.5; 
                enemy.velocityY = 0; // Ensure reset when respawn timer finishes
                enemy.onGround = true;
                enemy.timeUntilNextJumpAttempt = NPC_MIN_JUMP_INTERVAL + Math.random() * (NPC_MAX_JUMP_INTERVAL - NPC_MIN_JUMP_INTERVAL);
            } else {
                continue; 
            }
        }

        // --- Horizontal Movement ---
        enemy.timeUntilDirectionChange -= deltaTime;
        if (enemy.timeUntilDirectionChange <= 0) {
            const angle = Math.random() * Math.PI * 2;
            enemy.moveDirection.set(Math.cos(angle), 0, Math.sin(angle));
            enemy.currentSpeed = ENEMY_MOVE_SPEED_BASE * (ENEMY_MIN_SPEED_FACTOR + Math.random() * (ENEMY_MAX_SPEED_FACTOR - ENEMY_MIN_SPEED_FACTOR));
            enemy.timeUntilDirectionChange = ENEMY_MIN_DIR_CHANGE_TIME + Math.random() * (ENEMY_MAX_DIR_CHANGE_TIME - ENEMY_MIN_DIR_CHANGE_TIME);
        }

        const prevPosition = enemy.mesh.position.clone();
        enemy.mesh.position.addScaledVector(enemy.moveDirection, enemy.currentSpeed * deltaTime);

        // Boundary checks for horizontal movement
        let clamped = false;
        if (enemy.mesh.position.x < minX) {
            enemy.mesh.position.x = minX;
            clamped = true;
        } else if (enemy.mesh.position.x > maxX) {
            enemy.mesh.position.x = maxX;
            clamped = true;
        }
        if (enemy.mesh.position.z < minZ) {
            enemy.mesh.position.z = minZ;
            clamped = true;
        } else if (enemy.mesh.position.z > maxZ) {
            enemy.mesh.position.z = maxZ;
            clamped = true;
        }

        if (clamped) {
             if (enemy.mesh.position.x === minX || enemy.mesh.position.x === maxX) {
                 enemy.moveDirection.x = -enemy.moveDirection.x; 
             }
             if (enemy.mesh.position.z === minZ || enemy.mesh.position.z === maxZ) {
                 enemy.moveDirection.z = -enemy.moveDirection.z; 
             }
             enemy.timeUntilDirectionChange = 0.1 + Math.random() * 0.5; 
        }
        
        // --- Vertical Movement (Gravity and Jumping) ---
        enemy.velocityY -= gravity * deltaTime;
        enemy.mesh.position.y += enemy.velocityY * deltaTime; // Apply vertical movement

        const groundSurfaceY = platform.position.y + 0.5; // Top of the main platform
        const enemyBottomY = enemy.mesh.position.y - (ENEMY_HEIGHT / 2);

        if (enemyBottomY <= groundSurfaceY) {
            enemy.mesh.position.y = groundSurfaceY + (ENEMY_HEIGHT / 2);
            enemy.velocityY = 0;
            enemy.onGround = true;
        } else {
            enemy.onGround = false;
        }

        // Random Jumping
        enemy.timeUntilNextJumpAttempt -= deltaTime;
        if (enemy.onGround && enemy.timeUntilNextJumpAttempt <= 0 && enemy.respawnTimer <= 0) { // Don't jump if respawning
            enemy.velocityY = NPC_JUMP_STRENGTH;
            enemy.onGround = false;
            enemy.timeUntilNextJumpAttempt = NPC_MIN_JUMP_INTERVAL + Math.random() * (NPC_MAX_JUMP_INTERVAL - NPC_MIN_JUMP_INTERVAL);
        }

        // --- Targeting and Shooting ---
        enemy.target = null; 
        let minDistanceSq = ENEMY_TARGETING_RANGE * ENEMY_TARGETING_RANGE;
        
        if (playerCurrentHealth > 0 && !playerIsDead) { // Enemy targets player only if alive
            const distanceToPlayerSq = enemy.mesh.position.distanceToSquared(player.position);
            if (distanceToPlayerSq < minDistanceSq) {
                minDistanceSq = distanceToPlayerSq;
                enemy.target = player; 
            }
        }

        if (teammates.length > 0) {
            for (const teammate of teammates) {
                if (!teammate.mesh || !teammate.mesh.parent || teammate.health <= 0 || teammate.respawnTimer > 0) continue;

                const distanceToTeammateSq = enemy.mesh.position.distanceToSquared(teammate.mesh.position);
                if (distanceToTeammateSq < minDistanceSq) {
                    minDistanceSq = distanceToTeammateSq;
                    enemy.target = teammate; 
                }
            }
        }

        enemy.shootCooldownTimer -= deltaTime;
        enemy.timeUntilNextShotAttempt -= deltaTime;

        if (enemy.target && enemy.timeUntilNextShotAttempt <= 0 && enemy.shootCooldownTimer <= 0) {
            handleEnemyShoot(enemy, enemy.target); 
            enemy.timeUntilNextShotAttempt = ENEMY_MIN_SHOOT_INTERVAL + Math.random() * (ENEMY_MAX_SHOOT_INTERVAL - ENEMY_MIN_SHOOT_INTERVAL);
            enemy.shootCooldownTimer = ENEMY_SHOOT_COOLDOWN;
        }
    }
}

function updateTeammates(deltaTime) {
    if (isGameOver) return; // Stop teammate updates if game over
    if (!platform || !platform.geometry || !platform.geometry.parameters) return;
    const halfPlatformWidth = platform.geometry.parameters.width / 2;
    const halfPlatformDepth = platform.geometry.parameters.depth / 2;
    const minX = -halfPlatformWidth + TEAMMATE_RADIUS;
    const maxX = halfPlatformWidth - TEAMMATE_RADIUS;
    const minZ = -halfPlatformDepth + TEAMMATE_RADIUS;
    const maxZ = halfPlatformDepth - TEAMMATE_RADIUS;

    for (const teammate of teammates) {
        if (!teammate.mesh || !teammate.mesh.parent) continue;

        if (teammate.respawnTimer > 0) {
            teammate.respawnTimer -= deltaTime;
            if (teammate.respawnTimer <= 0) {
                teammate.timeUntilDirectionChange = 0.1 + Math.random() * 0.5; 
                if (teammate.healthBar && teammate.healthBar.div) {
                    teammate.healthBar.div.style.display = 'flex';
                }
                teammate.velocityY = 0; // Ensure reset when respawn timer finishes
                teammate.onGround = true;
                teammate.timeUntilNextJumpAttempt = NPC_MIN_JUMP_INTERVAL + Math.random() * (NPC_MAX_JUMP_INTERVAL - NPC_MIN_JUMP_INTERVAL);

            } else {
                continue; 
            }
        }

        // --- Horizontal Movement ---
        teammate.timeUntilDirectionChange -= deltaTime;
        if (teammate.timeUntilDirectionChange <= 0) {
            const angle = Math.random() * Math.PI * 2;
            teammate.moveDirection.set(Math.cos(angle), 0, Math.sin(angle));
            teammate.currentSpeed = TEAMMATE_MOVE_SPEED_BASE * (TEAMMATE_MIN_SPEED_FACTOR + Math.random() * (TEAMMATE_MAX_SPEED_FACTOR - TEAMMATE_MIN_SPEED_FACTOR));
            teammate.timeUntilDirectionChange = TEAMMATE_MIN_DIR_CHANGE_TIME + Math.random() * (TEAMMATE_MAX_DIR_CHANGE_TIME - TEAMMATE_MIN_DIR_CHANGE_TIME);
        }

        teammate.mesh.position.addScaledVector(teammate.moveDirection, teammate.currentSpeed * deltaTime);

        // Boundary checks for horizontal movement
        let clamped = false;
        if (teammate.mesh.position.x < minX) { teammate.mesh.position.x = minX; clamped = true; }
        else if (teammate.mesh.position.x > maxX) { teammate.mesh.position.x = maxX; clamped = true; }
        if (teammate.mesh.position.z < minZ) { teammate.mesh.position.z = minZ; clamped = true; }
        else if (teammate.mesh.position.z > maxZ) { teammate.mesh.position.z = maxZ; clamped = true; }

        if (clamped) {
            if (teammate.mesh.position.x === minX || teammate.mesh.position.x === maxX) {
                teammate.moveDirection.x = -teammate.moveDirection.x; 
            }
            if (teammate.mesh.position.z === minZ || teammate.mesh.position.z === maxZ) {
                teammate.moveDirection.z = -teammate.moveDirection.z; 
            }
            teammate.timeUntilDirectionChange = 0.1 + Math.random() * 0.5; 
        }

        // --- Vertical Movement (Gravity and Jumping) ---
        teammate.velocityY -= gravity * deltaTime;
        teammate.mesh.position.y += teammate.velocityY * deltaTime;

        const groundSurfaceY = platform.position.y + 0.5; // Top of the main platform
        const teammateBottomY = teammate.mesh.position.y - (TEAMMATE_HEIGHT / 2);

        if (teammateBottomY <= groundSurfaceY) {
            teammate.mesh.position.y = groundSurfaceY + (TEAMMATE_HEIGHT / 2);
            teammate.velocityY = 0;
            teammate.onGround = true;
        } else {
            teammate.onGround = false;
        }

        // Random Jumping
        teammate.timeUntilNextJumpAttempt -= deltaTime;
        if (teammate.onGround && teammate.timeUntilNextJumpAttempt <= 0 && teammate.respawnTimer <= 0) { // Don't jump if respawning
            teammate.velocityY = NPC_JUMP_STRENGTH;
            teammate.onGround = false;
            teammate.timeUntilNextJumpAttempt = NPC_MIN_JUMP_INTERVAL + Math.random() * (NPC_MAX_JUMP_INTERVAL - NPC_MIN_JUMP_INTERVAL);
        }


        // --- Targeting and Shooting ---
        teammate.shootCooldown -= deltaTime;
        if (enemies.length === 0) {
            teammate.targetEnemy = null;
        } else {
            let closestEnemy = null;
            let minDistanceSq = TEAMMATE_SHOOT_RANGE * TEAMMATE_SHOOT_RANGE;

            for (const enemy of enemies) {
                if (!enemy.mesh || !enemy.mesh.parent) continue;
                
                const distanceSq = teammate.mesh.position.distanceToSquared(enemy.mesh.position);
                if (distanceSq < minDistanceSq) {
                    minDistanceSq = distanceSq;
                    closestEnemy = enemy;
                }
            }
            teammate.targetEnemy = closestEnemy;
        }


        if (teammate.targetEnemy && teammate.shootCooldown <= 0) {
            handleTeammateShoot(teammate, teammate.targetEnemy);
            teammate.shootCooldown = TEAMMATE_SHOOT_COOLDOWN_MIN + Math.random() * (TEAMMATE_SHOOT_COOLDOWN_MAX - TEAMMATE_SHOOT_COOLDOWN_MIN);
        }
    }
}

function updatePlayerDeathLogic(deltaTime) { // Extracted for clarity
    if (playerIsDead) {
        playerRespawnTimer -= deltaTime;
        if (playerRespawnTimer <= 0) {
            handlePlayerRespawn();
        }
        // Ensure player model stays on ground (simplified physics for fallen state)
        const groundSurfaceY = platform.position.y + 0.5;
        // When fallen, player rotation is set. Base is at player.position.y - playerRadius approx.
        // playerHeadPosition.y += playerRadius; // A bit above center mass

        const playerFallenFootY = player.position.y - playerRadius;
        if (playerFallenFootY < groundSurfaceY) {
            player.position.y = groundSurfaceY + playerRadius;
            playerVelocity.y = 0; // Stop any residual vertical velocity
        }
    }
}

function updatePlayer(deltaTime) {
    if (isGameOver || playerIsDead) { // If player is dead or game over, only handle respawn/fallen logic
        return;
    }

    const moveSpeed = playerSpeed * deltaTime;
    const turnAngle = playerTurnSpeed * deltaTime;
    const strafeSpeed = playerStrafeSpeed * deltaTime;

    // --- Handle Rotation (A/D keys or ArrowLeft/Right) ---
    if (keysPressed['KeyA'] || keysPressed['ArrowLeft']) {
        player.rotateY(turnAngle);
    }
    if (keysPressed['KeyD'] || keysPressed['ArrowRight']) {
        player.rotateY(-turnAngle);
    }

    // --- Calculate movement deltas based on current player orientation ---
    const forward = new THREE.Vector3();
    player.getWorldDirection(forward); // Forward direction in world space
    const right = new THREE.Vector3().crossVectors(player.up, forward).normalize(); // Right direction in world space

    const deltaMovement = new THREE.Vector3(0, 0, 0);

    // Determine if player is trying to move horizontally for bobbing effect
    isPlayerMovingHorizontally = false; // Reset each frame
    const tryingToMoveForward = keysPressed['KeyW'] || keysPressed['ArrowUp'];
    const tryingToMoveBackward = keysPressed['KeyS'] || keysPressed['ArrowDown'];
    const tryingToStrafeLeft = keysPressed['KeyQ'];
    const tryingToStrafeRight = keysPressed['KeyE'];

    if (tryingToMoveForward || tryingToMoveBackward || tryingToStrafeLeft || tryingToStrafeRight) {
        if (playerOnGround) {
            isPlayerMovingHorizontally = true;
        }
    }


    if (keysPressed['KeyW'] || keysPressed['ArrowUp']) {
        deltaMovement.addScaledVector(forward, -moveSpeed); // Negative because forward is -Z in local
    }
    if (keysPressed['KeyS'] || keysPressed['ArrowDown']) {
        deltaMovement.addScaledVector(forward, moveSpeed * 0.7); // Positive for backward
    }
    if (keysPressed['KeyQ']) { // Strafe Left
        deltaMovement.addScaledVector(right, -strafeSpeed); // Negative for left along right vector
    }
    if (keysPressed['KeyE']) { // Strafe Right
        deltaMovement.addScaledVector(right, strafeSpeed); // Positive for right
    }

    // --- Apply movement component by component with collision checks ---
    const originalPlayerPosition = player.position.clone();

    // Try X-axis movement (world X)
    if (Math.abs(deltaMovement.x) > 1e-9) { // Check if there's intended movement along X
        player.position.x += deltaMovement.x;
        if (checkPlayerWallCollision()) {
            player.position.x = originalPlayerPosition.x; // Revert X movement
        }
    }
    
    // Position after X-axis attempt (used to allow sliding if X was reverted but Z is clear)
    const positionAfterXAttempt = player.position.clone();

    // Try Z-axis movement (world Z)
    if (Math.abs(deltaMovement.z) > 1e-9) { // Check if there's intended movement along Z
        player.position.z += deltaMovement.z;
        if (checkPlayerWallCollision()) {
            // Revert Z movement, using the Z from *after* the X-axis attempt.
            // This means if X was allowed, Z collision reverts to the new X and old Z.
            // If X was blocked, Z collision reverts to original X and original Z.
            player.position.z = positionAfterXAttempt.z; 
        }
    }

    // --- Gravity and Jumping ---
    playerVelocity.y -= gravity * deltaTime;
    player.position.y += playerVelocity.y * deltaTime; // Apply vertical movement

    const groundSurfaceY = platform.position.y + 0.5; // Top of the main platform
    const playerBottomY = player.position.y - (playerHeight / 2); // Player's capsule bottom

    if (playerBottomY <= groundSurfaceY) {
        player.position.y = groundSurfaceY + (playerHeight / 2); // Place player on ground
        playerVelocity.y = 0; // Stop vertical velocity
        playerOnGround = true;
    } else {
        playerOnGround = false;
    }

    if (keysPressed['Space'] && playerOnGround) {
        playerVelocity.y = jumpStrength;
        playerOnGround = false;
    }

    // --- Platform Boundaries ---
    // This check should ideally be after wall collisions to prevent being pushed through walls by clamping.
    // However, it's placed here for simplicity. A more complex system could handle this more elegantly.
    const platformGeometryParams = platform.geometry.parameters;
    const halfPlatformWidth = platformGeometryParams.width / 2;
    const halfPlatformDepth = platformGeometryParams.depth / 2; // If platform is not square
    const playerCapsuleRadius = playerRadius; 

    player.position.x = Math.max(-halfPlatformWidth + playerCapsuleRadius, Math.min(halfPlatformWidth - playerCapsuleRadius, player.position.x));
    player.position.z = Math.max(-halfPlatformDepth + playerCapsuleRadius, Math.min(halfPlatformDepth - playerCapsuleRadius, player.position.z));
    
    // Final safety check: if somehow player ends up inside a wall after platform clamping.
    // This part is tricky. A simple revert might be jarring.
    // For now, rely on component-wise collision and assuming walls are not *overlapping* platform edges badly.
    // Let's assume the component-wise logic handles most cases and platform boundaries are respected.
    if (checkPlayerWallCollision()) {
        // If still colliding after platform boundary checks, it's a more complex state.
        // Reverting to `originalPlayerPosition` (before any XZ movement this frame) is a safe fallback.
        // player.position.set(originalPlayerPosition.x, player.position.y, originalPlayerPosition.z);
        // However, this might negate legitimate sliding.
        // Let's assume the component-wise logic handles most cases and platform boundaries are respected.
    }
}

function updateCamera() {
    if (playerIsDead) {
        // Third-person death camera
        // Position camera behind and slightly above the player model
        const offset = new THREE.Vector3(0, 1.5, 3); // Adjust as needed for good view
        
        // Create a temporary point representing the player's "head" area when fallen
        const playerHeadPosition = player.position.clone();
        // If player fell on face (rotated -PI/2 on X), head is player.position.y + capsule_radius
        // If player fell on back (rotated +PI/2 on X), head is player.position.y - capsule_radius
        // Let's assume they fell forward, so their 'back' is up.
        // playerHeadPosition.y += playerRadius; // A bit above center mass

        camera.position.copy(player.position).add(offset);
        camera.lookAt(playerHeadPosition); // Look at the player model's approximate center/head

    } else {
        // First-person camera
        camera.position.set(
            player.position.x,
            player.position.y + playerEyeHeightOffset,
            player.position.z
        );
        camera.quaternion.copy(player.quaternion);
    }
}

function updateClouds(deltaTime) {
    const platformWidth = platform.geometry.parameters.width; // Get current platform width
    const platformDepth = platform.geometry.parameters.depth; // Get current platform depth
    const spreadWidth = platformWidth * 2; // Match creation spread
    const spreadDepth = platformDepth * 2;

    for (const cloud of clouds) {
        cloud.mesh.position.x += cloud.speed * deltaTime; // Move clouds slowly along X

        // Wrap clouds around
        if (cloud.mesh.position.x > spreadWidth / 2) {
            cloud.mesh.position.x = -spreadWidth / 2;
            // Optionally, slightly change Y and Z to prevent exact looping patterns
            cloud.mesh.position.y = 30 + Math.random() * 20;
            cloud.mesh.position.z = (Math.random() - 0.5) * spreadDepth;
        }
    }
}

// New function to handle TF2 Scout View bobbing
function updateScoutViewBobbing(deltaTime) {
    if (!tf2ScoutViewImageElement) return;

    // Conditions under which bobbing should NOT occur OR should be reset
    if (playerIsDead || playerIsReloading || isGameOver || tf2ScoutViewImageElement.style.display === 'none') {
        if (tf2ScoutViewImageElement.style.transform !== 'translateY(0px)') {
             tf2ScoutViewImageElement.style.transform = 'translateY(0px)';
        }
        bobbingTime = 0; // Reset bobbing time
        // Crosshair visibility is handled by handlePlayerDeath, handlePlayerRespawn, and updateReload
        return;
    }

    // Conditions FOR bobbing
    if (isPlayerMovingHorizontally && playerOnGround) { // isPlayerMovingHorizontally already implies onGround from updatePlayer
        bobbingTime += deltaTime * BOBBING_FREQUENCY;
        if (bobbingTime > Math.PI * 200) { // Prevent bobbingTime from growing indefinitely
             bobbingTime -= Math.PI * 200;
        }
        const bobOffset = Math.sin(bobbingTime) * BOBBING_AMPLITUDE;
        tf2ScoutViewImageElement.style.transform = `translateY(${bobOffset}px)`;
    } else {
        // Player is alive, not reloading, game not over, view is visible,
        // BUT not moving horizontally as per isPlayerMovingHorizontally flag, or is in air. Reset bobbing.
        if (tf2ScoutViewImageElement.style.transform !== 'translateY(0px)') {
             tf2ScoutViewImageElement.style.transform = 'translateY(0px)';
        }
        bobbingTime = 0; // Reset bobbing time when movement stops or player jumps/falls
    }
}

function animate() {
    requestAnimationFrame(animate);
    const deltaTime = Math.min(clock.getDelta(), 0.1); 

    updateGameTimer(deltaTime); // Update timer: handles countdown and game over trigger

    if (isGameOver) {
        // Game is over, rendering continues but game logic mostly stops.
        // handleTimeUp might transition to menu after a delay.
        renderer.render(scene, camera);
        css2DRenderer.render(scene, camera);
        return;
    }
    
    // ---- Game is active ----

    if (playerIsDead) {
        updatePlayerDeathLogic(deltaTime); // Handles respawn timer and fallen physics
    } else { // Player is alive (and game not over)
        updatePlayer(deltaTime);
        updateReload(deltaTime); 
    }
    
    updateScoutViewBobbing(deltaTime); // Add call to update bobbing
    updateClouds(deltaTime); // Update cloud movement
    updateEnemies(deltaTime); 
    updateProjectiles(deltaTime); 
    updateEnemyProjectiles(deltaTime); 
    updateTeammates(deltaTime); 
    updateTeammateProjectiles(deltaTime); 
    updateCollectibleBox(deltaTime); // Add update for collectible box
    updateHealthBox(deltaTime); // Add update for health box

    updateCamera();

    renderer.render(scene, camera);
    css2DRenderer.render(scene, camera); 
}

function onWindowResize() {
    if (!camera || !renderer || !css2DRenderer) return; // Don't run if game not initialized
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    css2DRenderer.setSize(window.innerWidth, window.innerHeight); 
}

function handlePlayerDeath() {
    if (playerIsDead) return; // Already dead

    playerIsDead = true;
    playerRespawnTimer = PLAYER_RESPAWN_TIME;

    // Only score if the game isn't already over by time
    if (!isGameOver) {
        blueTeamScore++; // Blue team (enemy) scores when player dies
        updateScoreDisplay();
    }


    player.visible = true; // Show player model
    // Make player fall over (e.g., forward)
    player.rotation.x = -Math.PI / 2; 
    player.rotation.y = 0; // Keep Y rotation or set as needed
    player.rotation.z = 0;
    player.position.y = platform.position.y + 0.5 + playerRadius; // Ensure it's on the ground after falling (adjust if capsule length makes it float)


    if (gun) gun.visible = false;
    if (tf2ScoutViewImageElement) tf2ScoutViewImageElement.style.display = 'none';
    if (crosshairElement) crosshairElement.style.display = 'none'; // New: Hide crosshair on death

    console.log("Player died. Switching to 3rd person.");
    // Camera will be handled by updateCamera()
}

function handlePlayerRespawn() {
    playerIsDead = false;
    playerCurrentHealth = playerMaxHealth;
    updatePlayerHealthDisplay();

    playerCurrentAmmoInClip = PLAYER_MAX_AMMO_IN_CLIP; // Reset ammo
    playerIsReloading = false;                         // Cancel reload
    updateAmmoDisplay();                               // Update ammo HUD
    
    playerHealthPacksCollectedThisLife = 0;
    playerAmmoPacksCollectedThisLife = 0;
    updateInventoryDisplay();

    player.position.copy(playerRedPadSpawnPoint);
    player.velocity = new THREE.Vector3(0,0,0); // Reset velocity
    playerOnGround = true; // Assume respawned on ground
    // Make player look towards the center of the map (or a default forward direction)
    const lookAtTarget = new THREE.Vector3(0, playerRedPadSpawnPoint.y, 0); // Look at map center Y-level
    player.lookAt(lookAtTarget);
    // Player model becomes invisible again for first-person view
    player.visible = false; 

    if (gun && !playerIsReloading) gun.visible = true;
    if (tf2ScoutViewImageElement && !playerIsReloading) tf2ScoutViewImageElement.style.display = 'block';
    if (crosshairElement && !playerIsReloading) crosshairElement.style.display = 'block'; // New: Show crosshair on respawn (if not reloading)
    
    // Reset any "fallen" rotation from death
    player.rotation.x = 0; 
    // player.rotation.y is set by lookAt
    player.rotation.z = 0;


    console.log("Player respawned.");
}

function resetGameTimer() {
    gameTimeRemaining = 180; // 3 minutes
    gameTimerActive = true; 
    isGameOver = false; 
    if (gameTimerDisplayElement) {
        gameTimerDisplayElement.style.color = "white"; // Reset color from "Time's Up!"
        gameTimerDisplayElement.style.fontSize = "20px"; // Reset font size
    }
    updateGameTimerDisplay(); 
}

function updateGameTimer(deltaTime) {
    if (!gameTimerActive || !gameTimerDisplayElement || isGameOver) return;

    if (gameTimeRemaining > 0) {
        gameTimeRemaining -= deltaTime;
        if (gameTimeRemaining < 0) {
            gameTimeRemaining = 0;
        }
        updateGameTimerDisplay();

        if (gameTimeRemaining === 0) {
            handleTimeUp();
        }
    }
}

function updateGameTimerDisplay() {
    if (!gameTimerDisplayElement) return;
    const minutes = Math.floor(gameTimeRemaining / 60);
    const seconds = Math.floor(gameTimeRemaining % 60);
    gameTimerDisplayElement.textContent = `Time: ${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function handleTimeUp() {
    console.log("Time's up!");
    gameTimerActive = false; // Stop the timer logic
    isGameOver = true;       // Set game over state

    if (gameTimerDisplayElement) {
        gameTimerDisplayElement.textContent = `Time's Up! Red: ${redTeamScore} Blue: ${blueTeamScore}`;
        gameTimerDisplayElement.style.color = "yellow";
        gameTimerDisplayElement.style.fontSize = "24px"; // Make it more prominent
    }
    
    if (tf2ScoutViewImageElement) tf2ScoutViewImageElement.style.display = 'none';
    if (gun) gun.visible = false;
    if (crosshairElement) crosshairElement.style.display = 'none'; // New: Hide crosshair on game over

    // Show main menu after a delay
    setTimeout(() => {
        mainMenuElement.classList.remove('hidden');
        gameContainerElement.classList.add('hidden');
        playerHudElement.classList.add('hidden');
        gameTimerDisplayElement.classList.add('hidden'); 
        mobileControlsElement.classList.add('hidden');
        overlayElementsElement.classList.add('hidden');
        if (inventoryBarElement) inventoryBarElement.classList.add('hidden'); // New: Hide inventory bar
        if (crosshairElement) crosshairElement.classList.add('hidden'); // New: Ensure crosshair hidden when menu shows

        // Reset timer display style for next game, though resetGameTimer also does this.
        if (gameTimerDisplayElement) {
            gameTimerDisplayElement.style.color = "white";
            gameTimerDisplayElement.style.fontSize = "20px"; 
        }
    }, 5000); // Show results for 5 seconds, then back to menu
}

// Collectible Box
function createAndSpawnCollectibleBox() {
    if (collectibleBoxMesh) { // If respawning, just move and show
        spawnCollectibleBox(collectibleBoxMesh);
        return;
    }

    const boxGeometry = new THREE.BoxGeometry(COLLECTIBLE_BOX_SIZE, COLLECTIBLE_BOX_SIZE, COLLECTIBLE_BOX_SIZE);
    const materialProperties = {
        color: COLLECTIBLE_BOX_COLOR,
        emissive: COLLECTIBLE_BOX_COLOR,
        emissiveIntensity: 0.4, 
        roughness: 0.5,
        metalness: 0.3
    };

    if (ammoBoxTexture) {
        materialProperties.map = ammoBoxTexture;
        // If texture is loaded, we might not need emissive or base color as strongly,
        // or we can remove them if the texture provides all visual detail.
        // For now, let's keep them but you might want to reduce/remove color/emissive if the texture looks better on its own.
        // materialProperties.color = 0xffffff; // Use white if texture provides color
        // delete materialProperties.emissive;
        // delete materialProperties.emissiveIntensity;
    }
    
    const boxMaterial = new THREE.MeshStandardMaterial(materialProperties);

    collectibleBoxMesh = new THREE.Mesh(boxGeometry, boxMaterial);
    collectibleBoxMesh.castShadow = true;
    collectibleBoxMesh.receiveShadow = true; // Small object might still receive some shadows
    scene.add(collectibleBoxMesh);
    collectibleBoxCollected = false;
    collectibleBoxRespawnTimer = 0;

    spawnCollectibleBox(collectibleBoxMesh); // Set initial position
}

function spawnCollectibleBox(boxMesh) {
    if (!platform || !platform.geometry || !platform.geometry.parameters) {
        console.error("Platform not ready for collectible box spawn.");
        return;
    }

    const platformWidth = platform.geometry.parameters.width;
    const platformDepth = platform.geometry.parameters.depth;
    const halfSize = COLLECTIBLE_BOX_SIZE / 2;
    const groundY = platform.position.y + 0.5; // Top of platform

    let validPosition = false;
    let attempts = 0;
    const maxAttempts = 50;
    let x, z;

    const boxMinExtent = new THREE.Vector3();
    const boxMaxExtent = new THREE.Vector3();
    const testBox = new THREE.Box3();

    while (!validPosition && attempts < maxAttempts) {
        attempts++;
        // Spawn within platform boundaries, inset by box size + a small margin
        const spawnMargin = COLLECTIBLE_BOX_SIZE * 1.5;
        x = (Math.random() - 0.5) * (platformWidth - spawnMargin);
        z = (Math.random() - 0.5) * (platformDepth - spawnMargin);

        const yPos = groundY + COLLECTIBLE_BOX_HOVER_HEIGHT + halfSize;
        boxMesh.position.set(x, yPos, z);
        boxMesh.updateMatrixWorld(true); // Important for accurate BBox

        // Create a BBox for the collectible box at its candidate position
        // Make the test box slightly larger to ensure clearance
        const clearance = 0.1;
        boxMinExtent.set(x - halfSize - clearance, yPos - halfSize - clearance, z - halfSize - clearance);
        boxMaxExtent.set(x + halfSize + clearance, yPos + halfSize + clearance, z + halfSize + clearance);
        testBox.set(boxMinExtent, boxMaxExtent);

        validPosition = true; // Assume valid until an intersection is found

        // Check against all game walls (which includes pad walls, roofs, tree trunks)
        for (const wallBox of allGameWalls) {
            if (testBox.intersectsBox(wallBox)) {
                validPosition = false;
                break;
            }
        }
    }

    if (!validPosition) {
        console.warn(`Could not find a clear spawn position for collectible box after ${maxAttempts} attempts. Placing at center as fallback.`);
        boxMesh.position.set(0, groundY + COLLECTIBLE_BOX_HOVER_HEIGHT + halfSize, 0);
    }
    // If validPosition is true, boxMesh.position is already set from the loop.

    boxMesh.visible = true;
    collectibleBoxCollected = false;
    collectibleBoxRespawnTimer = 0;
    console.log("Collectible box spawned at:", boxMesh.position.x.toFixed(2), boxMesh.position.y.toFixed(2), boxMesh.position.z.toFixed(2));
}

function updateCollectibleBox(deltaTime) {
    if (!collectibleBoxMesh) return;

    if (collectibleBoxCollected) {
        if (collectibleBoxRespawnTimer > 0) {
            collectibleBoxRespawnTimer -= deltaTime;
            if (collectibleBoxRespawnTimer <= 0) {
                spawnCollectibleBox(collectibleBoxMesh); // Respawn it
            }
        }
    } else if (collectibleBoxMesh.visible) {
        // Animation: bobbing and rotating
        collectibleBoxMesh.rotation.y += 0.8 * deltaTime; // Faster rotation
        collectibleBoxMesh.rotation.x += 0.5 * deltaTime;
        collectibleBoxMesh.position.y = (platform.position.y + 0.5) + COLLECTIBLE_BOX_HOVER_HEIGHT + (COLLECTIBLE_BOX_SIZE / 2) + Math.sin(clock.getElapsedTime() * 2.5) * 0.15; // Bobbing effect


        // Check for player collision
        // Simpler distance check, good enough for a small rotating box
        if (!playerIsDead && player.visible === false) { 
             // Approximate player's feet/lower body position for collision
            const playerCheckPosition = player.position.clone();
            playerCheckPosition.y -= playerHeight / 2 - playerRadius; 

            const distanceToPlayer = playerCheckPosition.distanceTo(collectibleBoxMesh.position);
            const collisionThreshold = playerRadius + COLLECTIBLE_BOX_SIZE; // A bit generous

            if (distanceToPlayer < collisionThreshold) {
                handleCollectibleCollected(player);
            }
        }
        // TODO: Could add NPC collision here if desired
        // Enemies and Teammates could also collect it or be affected by it.
        // For now, only player interaction.
    }
}

function handleCollectibleCollected(collector) {
    if (collectibleBoxCollected || !collectibleBoxMesh || !collectibleBoxMesh.visible) return;

    console.log("Collectible box collected!"); // General log
    
    if (collectSoundBuffer && audioContext) {
        playSound(collectSoundBuffer);
    }

    collectibleBoxMesh.visible = false;
    collectibleBoxCollected = true;
    collectibleBoxRespawnTimer = COLLECTIBLE_BOX_RESPAWN_TIME;

    if (collector === player) {
        playerCurrentAmmoInClip += COLLECTIBLE_AMMO_BONUS;
        updateAmmoDisplay();
        console.log(`Player received ${COLLECTIBLE_AMMO_BONUS} bonus ammo! Current ammo: ${playerCurrentAmmoInClip}/${PLAYER_MAX_AMMO_IN_CLIP}`);
        
        playerAmmoPacksCollectedThisLife++; // New: Increment collected ammo packs count
        updateInventoryDisplay(); // New: Update inventory display
    }
    // If other collectors (NPCs) could pick it up, add their logic here.
}

// New: Health Box
function createAndSpawnHealthBox() {
    if (healthBoxMesh) { // If respawning, just move and show
        spawnHealthBox(healthBoxMesh);
        return;
    }

    const boxGeometry = new THREE.BoxGeometry(HEALTH_BOX_SIZE, HEALTH_BOX_SIZE, HEALTH_BOX_SIZE);
    const materialProperties = {
        color: HEALTH_BOX_COLOR,
        emissive: HEALTH_BOX_COLOR,
        emissiveIntensity: 0.5,
        roughness: 0.4,
        metalness: 0.2,
        transparent: true, // Make it slightly transparent
        opacity: 0.85
    };
    
    const boxMaterial = new THREE.MeshStandardMaterial(materialProperties);

    healthBoxMesh = new THREE.Mesh(boxGeometry, boxMaterial);
    healthBoxMesh.castShadow = true;
    healthBoxMesh.receiveShadow = true; 
    scene.add(healthBoxMesh);
    healthBoxCollected = false;
    healthBoxRespawnTimer = 0;

    spawnHealthBox(healthBoxMesh); // Set initial position
}

function spawnHealthBox(boxMesh) {
    if (!platform || !platform.geometry || !platform.geometry.parameters) {
        console.error("Platform not ready for health box spawn.");
        return;
    }

    const platformWidth = platform.geometry.parameters.width;
    const platformDepth = platform.geometry.parameters.depth;
    const halfSize = HEALTH_BOX_SIZE / 2;
    const groundY = platform.position.y + 0.5; // Top of platform

    let validPosition = false;
    let attempts = 0;
    const maxAttempts = 50;
    let x, z;

    const boxMinExtent = new THREE.Vector3();
    const boxMaxExtent = new THREE.Vector3();
    const testBox = new THREE.Box3();

    while (!validPosition && attempts < maxAttempts) {
        attempts++;
        const spawnMargin = HEALTH_BOX_SIZE * 1.5;
        x = (Math.random() - 0.5) * (platformWidth - spawnMargin);
        z = (Math.random() - 0.5) * (platformDepth - spawnMargin);

        const yPos = groundY + HEALTH_BOX_HOVER_HEIGHT + halfSize;
        boxMesh.position.set(x, yPos, z);
        boxMesh.updateMatrixWorld(true); // Important for accurate BBox

        const clearance = 0.1;
        boxMinExtent.set(x - halfSize - clearance, yPos - halfSize - clearance, z - halfSize - clearance);
        boxMaxExtent.set(x + halfSize + clearance, yPos + halfSize + clearance, z + halfSize + clearance);
        testBox.set(boxMinExtent, boxMaxExtent);

        validPosition = true; 

        // Check against all game walls (which includes pad walls, roofs, tree trunks)
        for (const wallBox of allGameWalls) {
            if (testBox.intersectsBox(wallBox)) {
                validPosition = false;
                break;
            }
        }
        // Optional: Check against the other collectible box if it's active and visible
        if (validPosition && collectibleBoxMesh && collectibleBoxMesh.visible) {
            const otherBoxBBox = new THREE.Box3().setFromObject(collectibleBoxMesh);
            if (testBox.intersectsBox(otherBoxBBox)) {
                validPosition = false;
            }
        }
    }

    if (!validPosition) {
        console.warn(`Could not find a clear spawn position for health box after ${maxAttempts} attempts. Placing at center offset as fallback.`);
        // Place it slightly offset from the ammo box if that one is at center
        const fallbackOffset = 2;
        if (collectibleBoxMesh && collectibleBoxMesh.position.x === 0 && collectibleBoxMesh.position.z === 0) {
             boxMesh.position.set(fallbackOffset, groundY + HEALTH_BOX_HOVER_HEIGHT + halfSize, fallbackOffset);
        } else {
             boxMesh.position.set(0, groundY + HEALTH_BOX_HOVER_HEIGHT + halfSize, 0);
        }
    }

    boxMesh.visible = true;
    healthBoxCollected = false;
    healthBoxRespawnTimer = 0;
    console.log("Health box spawned at:", boxMesh.position.x.toFixed(2), boxMesh.position.y.toFixed(2), boxMesh.position.z.toFixed(2));
}

function updateHealthBox(deltaTime) {
    if (!healthBoxMesh) return;

    if (healthBoxCollected) {
        if (healthBoxRespawnTimer > 0) {
            healthBoxRespawnTimer -= deltaTime;
            if (healthBoxRespawnTimer <= 0) {
                spawnHealthBox(healthBoxMesh); // Respawn it
            }
        }
    } else if (healthBoxMesh.visible) {
        // Animation: bobbing and rotating
        healthBoxMesh.rotation.y -= 0.7 * deltaTime; // Rotate opposite direction of ammo box
        healthBoxMesh.rotation.z += 0.4 * deltaTime; // Different axis rotation
        healthBoxMesh.position.y = (platform.position.y + 0.5) + HEALTH_BOX_HOVER_HEIGHT + (HEALTH_BOX_SIZE / 2) + Math.cos(clock.getElapsedTime() * 2.2 + Math.PI / 2) * 0.12; // Slightly different bobbing


        // Check for player collision
        if (!playerIsDead && player.visible === false) { 
            const playerCheckPosition = player.position.clone();
            playerCheckPosition.y -= playerHeight / 2 - playerRadius; 

            const distanceToPlayer = playerCheckPosition.distanceTo(healthBoxMesh.position);
            const collisionThreshold = playerRadius + HEALTH_BOX_SIZE; 

            if (distanceToPlayer < collisionThreshold) {
                handleHealthBoxCollected(player);
            }
        }
    }
}

function handleHealthBoxCollected(collector) {
    if (healthBoxCollected || !healthBoxMesh || !healthBoxMesh.visible) return;

    console.log("Health box collected!");
    
    if (collectHealthSoundBuffer && audioContext) {
        playSound(collectHealthSoundBuffer);
    }

    healthBoxMesh.visible = false;
    healthBoxCollected = true;
    healthBoxRespawnTimer = HEALTH_BOX_RESPAWN_TIME;

    if (collector === player) {
        playerCurrentHealth = Math.min(playerMaxHealth, playerCurrentHealth + HEALTH_COLLECT_BONUS);
        updatePlayerHealthDisplay();
        console.log(`Player received ${HEALTH_COLLECT_BONUS} health! Current health: ${playerCurrentHealth}/${playerMaxHealth}`);
        
        playerHealthPacksCollectedThisLife++; // New: Increment collected health packs count
        updateInventoryDisplay(); // New: Update inventory display
    }
    // If other collectors (NPCs) could pick it up, add their logic here.
}

// New: Inventory Functions
function initializeInventory() {
    healthPacksCountElement = document.getElementById('health-packs-count');
    ammoPacksCountElement = document.getElementById('ammo-packs-count');
    if (!healthPacksCountElement || !ammoPacksCountElement) {
        console.error("Inventory count DOM elements not found! Check HTML IDs.");
    }
    playerHealthPacksCollectedThisLife = 0;
    playerAmmoPacksCollectedThisLife = 0;
    updateInventoryDisplay(); // Display initial counts
}

function resetInventoryCounts() {
    playerHealthPacksCollectedThisLife = 0;
    playerAmmoPacksCollectedThisLife = 0;
}

function updateInventoryDisplay() {
    if (healthPacksCountElement) {
        healthPacksCountElement.textContent = playerHealthPacksCollectedThisLife;
    }
    if (ammoPacksCountElement) {
        ammoPacksCountElement.textContent = playerAmmoPacksCollectedThisLife;
    }
}

init(); // This will now set up the main menu