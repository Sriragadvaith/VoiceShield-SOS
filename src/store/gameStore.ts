import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { GameState, PowerUpType, AnimState, DAILY_MISSIONS, OUTFITS, PLAYER_SPEED_INITIAL, SPEED_INCREMENT, PLAYER_SPEED_MAX } from '@/lib/constants';
import type { Mission, Outfit } from '@/lib/constants';

interface ActivePowerUp {
  type: PowerUpType;
  endTime: number;
}

interface GameStore {
  // Game state
  gameState: GameState;
  setGameState: (state: GameState) => void;
  
  // Player
  currentLane: number; // -1, 0, 1
  playerY: number;
  playerVelocityY: number;
  isJumping: boolean;
  isSliding: boolean;
  isGrounded: boolean;
  animState: AnimState;
  
  // Movement
  moveLeft: () => void;
  moveRight: () => void;
  jump: () => void;
  slide: () => void;
  setPlayerY: (y: number) => void;
  setPlayerVelocityY: (vy: number) => void;
  setIsJumping: (v: boolean) => void;
  setIsSliding: (v: boolean) => void;
  setIsGrounded: (v: boolean) => void;
  setAnimState: (state: AnimState) => void;
  
  // Score & distance
  score: number;
  distance: number;
  coins: number;
  totalCoins: number;
  bestScore: number;
  addScore: (pts: number) => void;
  addDistance: (d: number) => void;
  collectCoin: () => void;
  
  // Speed
  speed: number;
  updateSpeed: () => void;
  
  // Power-ups
  activePowerUps: ActivePowerUp[];
  addPowerUp: (type: PowerUpType) => void;
  removePowerUp: (type: PowerUpType) => void;
  hasPowerUp: (type: PowerUpType) => boolean;
  
  // Multiplier
  scoreMultiplier: number;
  
  // Stats
  jumpCount: number;
  powerUpCount: number;
  noHitDistance: number;
  incrementJumps: () => void;
  incrementPowerUps: () => void;
  resetNoHitDistance: () => void;
  
  // Missions
  missions: Mission[];
  refreshMissions: () => void;
  updateMissionProgress: (id: string, progress: number) => void;
  
  // Outfits
  outfits: Outfit[];
  currentOutfit: string;
  purchaseOutfit: (id: string) => boolean;
  equipOutfit: (id: string) => void;
  
  // Settings
  musicVolume: number;
  sfxVolume: number;
  setMusicVolume: (v: number) => void;
  setSfxVolume: (v: number) => void;
  
  // Game flow
  startGame: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
  gameOver: () => void;
  restartGame: () => void;
  goToMenu: () => void;
  
  // Persistence
  loadSavedData: () => void;
  saveData: () => void;
}

const loadFromStorage = (key: string, defaultVal: any) => {
  try {
    const val = localStorage.getItem(key);
    return val !== null ? JSON.parse(val) : defaultVal;
  } catch {
    return defaultVal;
  }
};

export const useGameStore = create<GameStore>()(
  subscribeWithSelector((set, get) => ({
    // Game state
    gameState: GameState.MENU,
    setGameState: (state) => set({ gameState: state }),
    
    // Player
    currentLane: 0,
    playerY: 0,
    playerVelocityY: 0,
    isJumping: false,
    isSliding: false,
    isGrounded: true,
    animState: AnimState.IDLE,
    
    moveLeft: () => set((s) => ({ currentLane: Math.max(s.currentLane - 1, -1) })),
    moveRight: () => set((s) => ({ currentLane: Math.min(s.currentLane + 1, 1) })),
    jump: () => {
      const s = get();
      if (s.isGrounded && !s.isJumping) {
        set({ isJumping: true, isGrounded: false, playerVelocityY: 12, isSliding: false, animState: AnimState.JUMPING });
        get().incrementJumps();
      }
    },
    slide: () => {
      const s = get();
      if (s.isGrounded && !s.isSliding) {
        set({ isSliding: true, isJumping: false, animState: AnimState.SLIDING });
        setTimeout(() => {
          if (get().isSliding) {
            set({ isSliding: false, animState: AnimState.RUNNING });
          }
        }, 800);
      }
    },
    setPlayerY: (y) => set({ playerY: y }),
    setPlayerVelocityY: (vy) => set({ playerVelocityY: vy }),
    setIsJumping: (v) => set({ isJumping: v }),
    setIsSliding: (v) => set({ isSliding: v }),
    setIsGrounded: (v) => set({ isGrounded: v }),
    setAnimState: (state) => set({ animState: state }),
    
    // Score
    score: 0,
    distance: 0,
    coins: 0,
    totalCoins: loadFromStorage('fs_totalCoins', 0),
    bestScore: loadFromStorage('fs_bestScore', 0),
    
    addScore: (pts) => {
      const m = get().scoreMultiplier;
      set((s) => ({ score: s.score + pts * m }));
    },
    addDistance: (d) => {
      set((s) => ({
        distance: s.distance + d,
        score: s.score + Math.floor(d),
        noHitDistance: s.noHitDistance + d,
      }));
    },
    collectCoin: () => {
      const m = get().scoreMultiplier;
      set((s) => ({
        coins: s.coins + 1 * m,
        score: s.score + 10 * m,
      }));
    },
    
    // Speed
    speed: PLAYER_SPEED_INITIAL,
    updateSpeed: () => set((s) => ({
      speed: Math.min(s.speed + SPEED_INCREMENT, PLAYER_SPEED_MAX),
    })),
    
    // Power-ups
    activePowerUps: [],
    addPowerUp: (type) => {
      const endTime = Date.now() + 8000;
      set((s) => ({
        activePowerUps: [...s.activePowerUps.filter(p => p.type !== type), { type, endTime }],
        scoreMultiplier: type === PowerUpType.MULTIPLIER ? 2 : s.scoreMultiplier,
      }));
      get().incrementPowerUps();
      setTimeout(() => get().removePowerUp(type), 8000);
    },
    removePowerUp: (type) => set((s) => ({
      activePowerUps: s.activePowerUps.filter(p => p.type !== type),
      scoreMultiplier: type === PowerUpType.MULTIPLIER ? 1 : s.scoreMultiplier,
    })),
    hasPowerUp: (type) => get().activePowerUps.some(p => p.type === type),
    
    scoreMultiplier: 1,
    
    // Stats
    jumpCount: 0,
    powerUpCount: 0,
    noHitDistance: 0,
    incrementJumps: () => set((s) => ({ jumpCount: s.jumpCount + 1 })),
    incrementPowerUps: () => set((s) => ({ powerUpCount: s.powerUpCount + 1 })),
    resetNoHitDistance: () => set({ noHitDistance: 0 }),
    
    // Missions
    missions: [],
    refreshMissions: () => {
      const saved = loadFromStorage('fs_missions', null);
      const today = new Date().toDateString();
      const savedDate = loadFromStorage('fs_missionsDate', '');
      
      if (saved && savedDate === today) {
        set({ missions: saved });
      } else {
        const shuffled = [...DAILY_MISSIONS].sort(() => Math.random() - 0.5).slice(0, 3);
        const missions: Mission[] = shuffled.map(m => ({ ...m, progress: 0, completed: false }));
        set({ missions });
        try {
          localStorage.setItem('fs_missions', JSON.stringify(missions));
          localStorage.setItem('fs_missionsDate', today);
        } catch {}
      }
    },
    updateMissionProgress: (id, progress) => set((s) => ({
      missions: s.missions.map(m => 
        m.id === id ? {
          ...m,
          progress: Math.min(progress, m.target),
          completed: progress >= m.target,
        } : m
      ),
    })),
    
    // Outfits
    outfits: (() => {
      const saved = loadFromStorage('fs_outfits', null);
      if (saved) return saved;
      return OUTFITS;
    })(),
    currentOutfit: loadFromStorage('fs_currentOutfit', 'default'),
    purchaseOutfit: (id) => {
      const s = get();
      const outfit = s.outfits.find(o => o.id === id);
      if (!outfit || outfit.unlocked || s.totalCoins < outfit.cost) return false;
      set((state) => ({
        totalCoins: state.totalCoins - outfit.cost,
        outfits: state.outfits.map(o => o.id === id ? { ...o, unlocked: true } : o),
      }));
      get().saveData();
      return true;
    },
    equipOutfit: (id) => {
      const outfit = get().outfits.find(o => o.id === id);
      if (outfit?.unlocked) {
        set({ currentOutfit: id });
        get().saveData();
      }
    },
    
    // Settings
    musicVolume: loadFromStorage('fs_musicVol', 0.5),
    sfxVolume: loadFromStorage('fs_sfxVol', 0.7),
    setMusicVolume: (v) => { set({ musicVolume: v }); try { localStorage.setItem('fs_musicVol', JSON.stringify(v)); } catch {} },
    setSfxVolume: (v) => { set({ sfxVolume: v }); try { localStorage.setItem('fs_sfxVol', JSON.stringify(v)); } catch {} },
    
    // Game flow
    startGame: () => set({
      gameState: GameState.PLAYING,
      score: 0,
      distance: 0,
      coins: 0,
      currentLane: 0,
      playerY: 0,
      playerVelocityY: 0,
      isJumping: false,
      isSliding: false,
      isGrounded: true,
      speed: PLAYER_SPEED_INITIAL,
      activePowerUps: [],
      scoreMultiplier: 1,
      jumpCount: 0,
      powerUpCount: 0,
      noHitDistance: 0,
      animState: AnimState.RUNNING,
    }),
    
    pauseGame: () => set({ gameState: GameState.PAUSED }),
    resumeGame: () => set({ gameState: GameState.PLAYING }),
    
    gameOver: () => {
      const s = get();
      const newBest = Math.max(s.bestScore, s.score);
      const newTotal = s.totalCoins + s.coins;
      set({
        gameState: GameState.GAME_OVER,
        bestScore: newBest,
        totalCoins: newTotal,
        animState: AnimState.DEATH,
      });
      // Update missions
      const missions = get().missions;
      missions.forEach(m => {
        switch (m.id) {
          case 'collect_500':
            get().updateMissionProgress(m.id, m.progress + s.coins);
            break;
          case 'run_1000':
            get().updateMissionProgress(m.id, m.progress + Math.floor(s.distance));
            break;
          case 'jump_50':
            get().updateMissionProgress(m.id, m.progress + s.jumpCount);
            break;
          case 'powerup_5':
            get().updateMissionProgress(m.id, m.progress + s.powerUpCount);
            break;
          case 'score_10000':
            get().updateMissionProgress(m.id, m.progress + s.score);
            break;
          case 'no_hit':
            get().updateMissionProgress(m.id, Math.max(m.progress, Math.floor(s.noHitDistance)));
            break;
        }
      });
      // Claim rewards for completed missions
      const updated = get().missions;
      let bonusCoins = 0;
      updated.forEach(m => {
        if (m.completed) bonusCoins += m.reward;
      });
      if (bonusCoins > 0) {
        set(st => ({ totalCoins: st.totalCoins + bonusCoins }));
      }
      get().saveData();
    },
    
    restartGame: () => get().startGame(),
    goToMenu: () => set({ gameState: GameState.MENU, animState: AnimState.IDLE }),
    
    // Persistence
    loadSavedData: () => {
      set({
        bestScore: loadFromStorage('fs_bestScore', 0),
        totalCoins: loadFromStorage('fs_totalCoins', 0),
        outfits: loadFromStorage('fs_outfits', OUTFITS),
        currentOutfit: loadFromStorage('fs_currentOutfit', 'default'),
      });
      get().refreshMissions();
    },
    saveData: () => {
      const s = get();
      try {
        localStorage.setItem('fs_bestScore', JSON.stringify(s.bestScore));
        localStorage.setItem('fs_totalCoins', JSON.stringify(s.totalCoins));
        localStorage.setItem('fs_outfits', JSON.stringify(s.outfits));
        localStorage.setItem('fs_currentOutfit', JSON.stringify(s.currentOutfit));
        localStorage.setItem('fs_missions', JSON.stringify(s.missions));
      } catch {}
    },
  }))
);
