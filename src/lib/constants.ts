// Game constants
export const LANE_WIDTH = 4;
export const LANE_POSITIONS = [-LANE_WIDTH, 0, LANE_WIDTH];
export const NUM_LANES = 3;
export const PLAYER_SPEED_INITIAL = 15;
export const PLAYER_SPEED_MAX = 40;
export const SPEED_INCREMENT = 0.002;
export const JUMP_FORCE = 12;
export const GRAVITY = -30;
export const SLIDE_DURATION = 800;
export const LANE_SWITCH_SPEED = 10;
export const GROUND_Y = 0;

// Track generation
export const SEGMENT_LENGTH = 60;
export const VISIBLE_SEGMENTS = 8;
export const RECYCLE_DISTANCE = -30;
export const SPAWN_AHEAD_DISTANCE = SEGMENT_LENGTH * VISIBLE_SEGMENTS;

// Obstacle dimensions
export const TRAIN_WIDTH = 3.2;
export const TRAIN_HEIGHT = 4.5;
export const TRAIN_LENGTH = 12;
export const BARRIER_LOW_HEIGHT = 1.2;
export const BARRIER_HIGH_HEIGHT = 3.5;

// Collectibles
export const COIN_VALUE = 1;
export const COIN_RADIUS = 0.4;
export const COIN_SPACING = 2;
export const POWERUP_DURATION = 8000;

// Camera
export const CAMERA_OFFSET = { x: 0, y: 8, z: 12 };
export const CAMERA_LOOK_AHEAD = 8;

// Player character
export const PLAYER_HEIGHT = 1.8;
export const PLAYER_WIDTH = 0.8;
export const PLAYER_DEPTH = 0.5;

// Colors
export const COLORS = {
  gold: '#FFD700',
  coinGlow: '#FFA500',
  trainRed: '#CC2222',
  trainBlue: '#2244AA',
  trainGreen: '#22AA44',
  trainYellow: '#CCAA22',
  rail: '#666666',
  railTie: '#8B4513',
  ground: '#3a3a3a',
  building: '#445566',
  sky: '#87CEEB',
  grass: '#228B22',
  concrete: '#999999',
  signalRed: '#FF0000',
  signalGreen: '#00FF00',
  barrier: '#FF4444',
  platform: '#BBBBBB',
} as const;

// Power-up types
export enum PowerUpType {
  MAGNET = 'magnet',
  JETPACK = 'jetpack',
  SUPER_SNEAKERS = 'superSneakers',
  MULTIPLIER = 'multiplier',
  HOVERBOARD = 'hoverboard',
}

// Game states
export enum GameState {
  MENU = 'menu',
  PLAYING = 'playing',
  PAUSED = 'paused',
  GAME_OVER = 'gameOver',
  CHARACTER = 'character',
  MISSIONS = 'missions',
  SETTINGS = 'settings',
}

// Animation states
export enum AnimState {
  IDLE = 'idle',
  RUNNING = 'running',
  JUMPING = 'jumping',
  FALLING = 'falling',
  LANDING = 'landing',
  SLIDING = 'sliding',
  LANE_LEFT = 'laneLeft',
  LANE_RIGHT = 'laneRight',
  HIT = 'hit',
  DEATH = 'death',
}

// Missions
export interface Mission {
  id: string;
  description: string;
  target: number;
  progress: number;
  completed: boolean;
  reward: number;
}

export const DAILY_MISSIONS: Omit<Mission, 'progress' | 'completed'>[] = [
  { id: 'collect_500', description: 'Collect 500 coins', target: 500, reward: 200 },
  { id: 'run_1000', description: 'Run 1000 meters', target: 1000, reward: 150 },
  { id: 'jump_50', description: 'Jump 50 times', target: 50, reward: 100 },
  { id: 'powerup_5', description: 'Use 5 power-ups', target: 5, reward: 250 },
  { id: 'score_10000', description: 'Score 10,000 points', target: 10000, reward: 300 },
  { id: 'no_hit', description: 'Run 500m without hitting anything', target: 500, reward: 500 },
];

// Outfits
export interface Outfit {
  id: string;
  name: string;
  cost: number;
  unlocked: boolean;
  shirtColor: string;
  pantsColor: string;
  description: string;
}

export const OUTFITS: Outfit[] = [
  { id: 'default', name: 'Leaf Pattern', cost: 0, unlocked: true, shirtColor: '#4a6670', pantsColor: '#f5f5dc', description: 'The classic look' },
  { id: 'sporty', name: 'Sporty Red', cost: 500, unlocked: false, shirtColor: '#CC2222', pantsColor: '#222222', description: 'Ready to run!' },
  { id: 'cool_blue', name: 'Cool Blue', cost: 750, unlocked: false, shirtColor: '#2244AA', pantsColor: '#1a1a3e', description: 'Stay cool under pressure' },
  { id: 'neon', name: 'Neon Runner', cost: 1000, unlocked: false, shirtColor: '#00FF88', pantsColor: '#FF00FF', description: 'Light up the tracks' },
  { id: 'golden', name: 'Gold Rush', cost: 2000, unlocked: false, shirtColor: '#FFD700', pantsColor: '#8B6914', description: 'Worth its weight in gold' },
  { id: 'shadow', name: 'Shadow Runner', cost: 1500, unlocked: false, shirtColor: '#1a1a1a', pantsColor: '#0a0a0a', description: 'One with the darkness' },
];
