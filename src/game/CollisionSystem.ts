// Collision system helper - integrated into Obstacles component
// This file provides utility functions for collision detection

export interface BoundingBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export function createBoundingBox(
  x: number, y: number, z: number,
  width: number, height: number, depth: number
): BoundingBox {
  return {
    minX: x - width / 2,
    maxX: x + width / 2,
    minY: y,
    maxY: y + height,
    minZ: z - depth / 2,
    maxZ: z + depth / 2,
  };
}

export function checkAABBCollision(a: BoundingBox, b: BoundingBox): boolean {
  return (
    a.minX < b.maxX && a.maxX > b.minX &&
    a.minY < b.maxY && a.maxY > b.minY &&
    a.minZ < b.maxZ && a.maxZ > b.minZ
  );
}

export function getPlayerBoundingBox(
  laneX: number, 
  playerY: number, 
  isSliding: boolean
): BoundingBox {
  const width = 0.8;
  const height = isSliding ? 0.5 : 1.8;
  const depth = 0.5;
  
  return createBoundingBox(laneX, playerY, 0, width, height, depth);
}
