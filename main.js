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
    
    // Remove team selection event listeners since we don't use them anymore
    
    // Add multiplayer join button
    const multiplayerButton = document.createElement('button');
    multiplayerButton.textContent = 'Join Live Game';
    multiplayerButton.addEventListener('click', initializeMultiplayer);
    startGameButtonElement.parentNode.insertBefore(multiplayerButton, startGameButtonElement.nextSibling);
}

async function initializeMultiplayer() {
    try {
        room = new WebsimSocket();
        await room.initialize();
        
        room.subscribePresence((presence) => {
            updatePlayerBalance();
            console.log("Player presence updated:", presence);
        });
        
        room.subscribeRoomState((roomState) => {
            // Sync game state if needed
        });
        
        room.onmessage = (event) => {
            handleMultiplayerMessage(event.data);
        };
        
        // Auto-assign to weakest team and start game immediately
        isMultiplayer = true;
        const weakestTeam = determineWeakestTeam();
        currentPlayerTeam = weakestTeam;
        
        room.updatePresence({
            team: weakestTeam,
            ready: true
        });
        
        // Start the game immediately (no lobby)
        startGame();
        
    } catch (error) {
        console.error('Failed to initialize multiplayer:', error);
        alert('Failed to connect to multiplayer. Try again.');
    }
}

function determineWeakestTeam() {
    const redCount = Object.values(room.presence || {}).filter(p => p.team === 'red').length;
    const blueCount = Object.values(room.presence || {}).filter(p => p.team === 'blue').length;
    
    // Assign to team with fewer players, default to red if equal
    return redCount <= blueCount ? 'red' : 'blue';
}

function updatePlayerBalance() {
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

function startSinglePlayerGame() {
    isMultiplayer = false;
    currentPlayerTeam = 'red'; // Single player is always red team
    startGame();
}

// ... rest of the code remains the same ...