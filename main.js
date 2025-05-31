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
let crosshairElement; 
let inventoryBarElement; 
let cookieTexture = null; 

// Scoring system
let redTeamScore = 0;
let blueTeamScore = 0;
const MAX_TEAM_SCORE = 15; 
let redScoreBarTextElement, redScoreBarValueElement;
let blueScoreBarTextElement, blueScoreBarValueElement;
let healthPacksCountElement, ammoPacksCountElement;

// Enemy projectile variables
const enemyProjectiles = [];
const ENEMY_PROJECTILE_SPEED = 15.0;
const ENEMY_PROJECTILE_LIFESPAN = 2.5; 
const ENEMY_PROJECTILE_DAMAGE = 5;
const ENEMY_PROJECTILE_RADIUS = 0.1;
let enemyProjectileGeometry, enemyProjectileMaterial; 
const RESPAWN_DELAY = 3.0; 

// Enemy shooting behavior
const ENEMY_MIN_SHOOT_INTERVAL = 2.5; 
const ENEMY_MAX_SHOOT_INTERVAL = 5.0; 
const ENEMY_SHOOT_COOLDOWN = 1.0;    
const ENEMY_TARGETING_RANGE = 20.0; 

// Teammate variables
const teammates = [];
let teammateGeometry, teammateMaterial; 
const TEAMMATE_COUNT = 4;
const TEAMMATE_MAX_HEALTH = 80; 
const TEAMMATE_HEIGHT = 1.8 * 0.9; 
const TEAMMATE_RADIUS = 0.4 * 0.9; 
const TEAMMATE_HEALTH_BAR_OFFSET_Y = 0.4; 
const TEAMMATE_SPAWN_OFFSET = 2.5; 
const TEAMMATE_SHOOT_RANGE = 35.0; 
const TEAMMATE_SHOOT_COOLDOWN_MIN = 1.8; 
const TEAMMATE_SHOOT_COOLDOWN_MAX = 3.2; 
const TEAMMATE_PROJECTILE_SPEED = 28.0;
const TEAMMATE_PROJECTILE_LIFESPAN = 2.2; 
const TEAMMATE_PROJECTILE_DAMAGE = 12;
const TEAMMATE_PROJECTILE_RADIUS = 0.09;
const teammateProjectiles = [];
let teammateProjectileGeometry, teammateProjectileMaterial;
const TEAMMATE_RESPAWN_DELAY = 5.0; 

// Teammate movement constants
const TEAMMATE_MOVE_SPEED_BASE = 1.1;
const TEAMMATE_MIN_SPEED_FACTOR = 0.7;
const TEAMMATE_MAX_SPEED_FACTOR = 1.2;
const TEAMMATE_MIN_DIR_CHANGE_TIME = 2.0;
const TEAMMATE_MAX_DIR_CHANGE_TIME = 4.5;

// Audio variables
let audioContext;
let shootSoundBuffer, enemyHitSoundBuffer, playerHitSoundBuffer, reloadSoundBuffer, collectSoundBuffer, collectHealthSoundBuffer; 

// Player health variables
let playerMaxHealth = 100;
let playerCurrentHealth = 100;
let playerHealthBarTextElement, playerHealthBarValueElement;
let playerIsDead = false; 
let playerRespawnTimer = 0; 
const PLAYER_RESPAWN_TIME = 3.0; 

// Global array for wall bounding boxes
let allGameWalls = []; 

const playerSpeed = 5.0;         
const playerStrafeSpeed = 4.0;   
const playerTurnSpeed = Math.PI; 
const playerHeight = 1.8;        
const playerRadius = 0.4;        
const jumpStrength = 8.0;
const gravity = 20.0;

// NPC Jump constants
const NPC_JUMP_STRENGTH = 6.0; 
const NPC_MIN_JUMP_INTERVAL = 3.0; 
const NPC_MAX_JUMP_INTERVAL = 7.0; 

// Wall constants
const WALL_HEIGHT = 5;
const WALL_THICKNESS = 0.5;
const DOOR_WIDTH = 3; 
const ROOF_THICKNESS = 0.5; 

const keysPressed = {};
const clock = new THREE.Clock();

// Helper vectors for projectile-capsule collision detection
const _projHit_segmentPointA = new THREE.Vector3();
const _projHit_segmentPointB = new THREE.Vector3();
const _projHit_lineVec = new THREE.Vector3();
const _projHit_pointVec = new THREE.Vector3();
const _projHit_closestPointOnSegment = new THREE.Vector3();

const playerEyeHeightOffset = playerHeight * 0.35; 

// Enemy variables
const enemies = [];
const ENEMY_COUNT = 5;
const ENEMY_HEIGHT = playerHeight; 
const ENEMY_RADIUS = playerRadius;
const ENEMY_MAX_HEALTH = 100;
let enemyGeometry, enemyMaterial;

// Enemy movement constants
const ENEMY_MOVE_SPEED_BASE = 1.0; 
const ENEMY_MIN_SPEED_FACTOR = 0.7; 
const ENEMY_MAX_SPEED_FACTOR = 1.3; 
const ENEMY_MIN_DIR_CHANGE_TIME = 2.0; 
const ENEMY_MAX_DIR_CHANGE_TIME = 5.0; 

// CSS2D Renderer for health bars
let css2DRenderer;

// Respawn point
let bluePadSpawnPoint = new THREE.Vector3();
let redPadSpawnPoint = new THREE.Vector3(); 
let playerRedPadSpawnPoint = new THREE.Vector3(); 
let playerBluePadSpawnPoint = new THREE.Vector3(); 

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
const TREE_CANOPY_HEIGHT_OFFSET = TREE_TRUNK_HEIGHT - 0.5; 

// Cloud variables
const CLOUD_COUNT = 25;
const clouds = [];
let cloudTexture;
let skyboxTexture = null; 
let ammoBoxTexture = null; 

// Menu and Game State
let mainMenuElement, startGameButtonElement;
let gameContainerElement, playerHudElement, mobileControlsElement, overlayElementsElement;
let gameInitialized = false;

// Game Timer
let gameTimerDisplayElement;
const GAME_DURATION_SECONDS = 180; 
let gameTimeRemaining = GAME_DURATION_SECONDS;
let gameTimerActive = false;
let isGameOver = false; 

// Multiplayer variables
let room = null;
let currentPlayerTeam = null; 
let isMultiplayer = false;
const PRESENCE_UPDATE_INTERVAL = 100; 
let lastPresenceUpdateTime = 0;
const otherPlayers = {}; 
let localRoundId = null; 

// Bobbing animation variables
let isPlayerMovingHorizontally = false;
let bobbingTime = 0;
const BOBBING_AMPLITUDE = 4; 
const BOBBING_FREQUENCY = 12; 

// Collectible Box
const AMMO_BOX_ID = 'ammoBox_1';
let collectibleBoxMesh = null;
let collectibleBoxCollected = false;
let collectibleBoxRespawnTimer = 0;
const COLLECTIBLE_BOX_SIZE = 0.6; 
const COLLECTIBLE_BOX_RESPAWN_TIME = 7.0; 
const COLLECTIBLE_BOX_COLOR = 0xffcc00; 
const COLLECTIBLE_BOX_HOVER_HEIGHT = 0.4; 
const COLLECTIBLE_AMMO_BONUS = 15; 

// Health Box
const HEALTH_BOX_ID = 'healthBox_1';
let healthBoxMesh = null;
let healthBoxCollected = false;
let healthBoxRespawnTimer = 0;
const HEALTH_BOX_SIZE = 0.6;
const HEALTH_BOX_COLOR = 0xadd8e6; 
const HEALTH_BOX_HOVER_HEIGHT = 0.4;
const HEALTH_BOX_RESPAWN_TIME = 10.0; 
const HEALTH_COLLECT_BONUS = 20; 

// Inventory State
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

function loadCubeTextureAsync(urls) {
    return new Promise((resolve, reject) => {
        new THREE.CubeTextureLoader().load(urls, resolve, undefined, reject);
    });
}

function init() {
    mainMenuElement = document.getElementById('main-menu');
    startGameButtonElement = document.getElementById('start-game-button');
    
    gameContainerElement = document.getElementById('container');
    playerHudElement = document.getElementById('player-hud');
    mobileControlsElement = document.getElementById('mobile-controls');
    overlayElementsElement = document.getElementById('overlay-elements');
    inventoryBarElement = document.getElementById('inventory-bar'); 
    tf2ScoutViewImageElement = document.getElementById('tf2-scout-view'); 
    gameTimerDisplayElement = document.getElementById('game-timer-display'); 
    crosshairElement = document.getElementById('crosshair'); 

    mainMenuElement.classList.remove('hidden');
    gameContainerElement.classList.add('hidden');
    playerHudElement.classList.add('hidden');
    gameTimerDisplayElement.classList.add('hidden'); 
    mobileControlsElement.classList.add('hidden');
    overlayElementsElement.classList.add('hidden');
    if (inventoryBarElement) inventoryBarElement.classList.add('hidden'); 
    if (crosshairElement) crosshairElement.classList.add('hidden'); 
    
    startGameButtonElement.textContent = 'Play Game'; 
    startGameButtonElement.removeEventListener('click', startSinglePlayerGame); 
    startGameButtonElement.addEventListener('click', joinGameInstance); 
}

async function joinGameInstance() {
    mainMenuElement.classList.add('hidden'); 
    // Optionally show a "Connecting..." message
    
    try {
        room = new WebsimSocket();
        await room.initialize();
        isMultiplayer = true;
        console.log("Multiplayer initialized successfully. Client ID:", room.clientId);

        room.subscribePresence(handlePresenceUpdate);
        room.subscribeRoomState(handleRoomStateUpdate);
        room.subscribePresenceUpdateRequests(handlePresenceUpdateRequest);
        room.onmessage = handleMultiplayerMessage;

        const presences = room.presence;
        let redCount = 0;
        let blueCount = 0;
        Object.values(presences).forEach(p => {
            if (p.team === 'red') redCount++;
            else if (p.team === 'blue') blueCount++;
        });
        currentPlayerTeam = (redCount <= blueCount) ? 'red' : 'blue';
        console.log(`Auto-assigned to team: ${currentPlayerTeam}`);

        room.updatePresence({
            team: currentPlayerTeam,
            health: playerMaxHealth,
            isDead: false,
            position: playerRedPadSpawnPoint.toArray(), 
            quaternion: new THREE.Quaternion().toArray(), 
        });
        
        if (!room.roomState || !room.roomState.roundId) {
            console.log("No active round or new round needed. Initializing room state.");
            room.updateRoomState({
                roundId: THREE.MathUtils.generateUUID(),
                gameStartTime: Date.now(),
                scores: { red: 0, blue: 0 },
                collectibles: getInitialCollectibleStates()
            });
             // The first handleRoomStateUpdate will pick this up and trigger startGame if needed.
        } else {
            console.log("Joining existing round:", room.roomState.roundId);
            // If game is already initialized from a previous session, and roundId matches,
            // we might already be in a good state. Otherwise, handleRoomStateUpdate will reset.
            // If not gameInitialized, startGame will be called by first roomState update.
            if (!gameInitialized) {
                 // If this is the very first time, and roomState is already there,
                 // handleRoomStateUpdate might not fire immediately to call startGame.
                 // So, if not initialized, and we have a room state, start.
                 if (room.roomState && room.roomState.roundId) {
                     localRoundId = room.roomState.roundId; 
                     startGame();
                 }
            }
        }
        // startGame will be called by the first handleRoomStateUpdate if gameInitialized is false,
        // or if a new round starts.
        if (!gameInitialized) {
             // If this is the very first time, and roomState is already there,
             // handleRoomStateUpdate might not fire immediately to call startGame.
             // So, if not initialized, and we have a room state, start.
             if (room.roomState && room.roomState.roundId) {
                 localRoundId = room.roomState.roundId; 
                 startGame();
             }
        }
    } catch (error) {
        console.error('Failed to initialize multiplayer, falling back to single player:', error);
        alert('Failed to connect to multiplayer. Starting a single-player game.');
        isMultiplayer = false;
        room = null; 
        currentPlayerTeam = 'red'; 
        startGame(); 
    }
}

function getInitialCollectibleStates() {
    return {
        [AMMO_BOX_ID]: {
            visible: true,
            position: { x: 15, y: COLLECTIBLE_BOX_HOVER_HEIGHT + COLLECTIBLE_BOX_SIZE / 2 + 0.5, z: 15 },
            respawnAt: 0
        },
        [HEALTH_BOX_ID]: {
            visible: true,
            position: { x: -15, y: HEALTH_BOX_HOVER_HEIGHT + HEALTH_BOX_SIZE / 2 + 0.5, z: -15 },
            respawnAt: 0
        }
    };
}

// Rest of your code remains the same