export type GameMode =
  | 'INTRO_FADE'
  | 'CINEMATIC_APPROACH'
  | 'TITLE_REVEAL'
  | 'PLAYING'
  | 'IN_VEHICLE'
  | 'TALKING_NPC';

export interface Mission {
  id: string;
  title: string;
  giver: string;
  description: string;
  targetPos: [number, number, number];
  targetRadius: number;
  completed: boolean;
  rewardText: string;
}

export interface NPCData {
  id: string;
  name: string;
  role: string;
  position: [number, number, number];
  rotation: number;
  dialogue: string[];
  missionId?: string;
  color: string;
}

export interface VehicleData {
  id: string;
  name: string;
  position: [number, number, number];
  rotation: number;
  speed: number;
  maxSpeed: number;
  acceleration: number;
  turnSpeed: number;
  color: string;
}
