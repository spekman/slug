class Arena {
  constructor(scene, config) {
    this.scene = scene;
    this.config = config;
    this.arena = [];
    this.tileSize = config.tileSize;
    this.gridWidth = config.gridWidth;
    this.gridHeight = config.gridHeight;
  }

  build() {
    this.arena = [];
    
    for (let y = 0; y < this.gridHeight; y++) {
      this.arena[y] = [];
      for (let x = 0; x < this.gridWidth; x++) {
        const isBorder = (x === 0 || y === 0 || x === this.gridWidth - 1 || y === this.gridHeight - 1);
        const isIndestructibleWall = isBorder || (Math.random() < this.config.indestructibleWallChance);
        const isDestructible = !isIndestructibleWall && (Math.random() < this.config.destructibleTileChance);
        
        if (isIndestructibleWall) {
          const wall = this.scene.add.rectangle(
            x * this.tileSize, y * this.tileSize,
            this.tileSize, this.tileSize,
            this.config.indestructibleWallColor
          ).setOrigin(0);
          this.arena[y][x] = { type: 'indestructible', obj: wall };
        } else if (isDestructible) {
          const destructible = this.scene.add.rectangle(
            x * this.tileSize, y * this.tileSize,
            this.tileSize, this.tileSize,
            this.config.destructibleTileColor
          ).setOrigin(0);
          this.arena[y][x] = { type: 'destructible', obj: destructible };
        } else {
          this.arena[y][x] = null;
        }
      }
    }
  }

  getTile(gridX, gridY) {
    if (gridX < 0 || gridY < 0 || gridX >= this.gridWidth || gridY >= this.gridHeight) {
      return null;
    }
    return this.arena[gridY][gridX];
  }

  destroyTile(gridX, gridY) {
    const tile = this.getTile(gridX, gridY);
    if (tile && tile.type === 'destructible') {
      tile.obj.destroy();
      this.arena[gridY][gridX] = null;
      return true;
    }
    return false;
  }

  isPositionFree(worldX, worldY, radius = null) {
    if (radius === null) {
      radius = this.tileSize * this.config.headRadiusMultiplier;
    }
    
    const checkPoints = [
      { x: worldX, y: worldY },
      { x: worldX + radius * 0.7, y: worldY },
      { x: worldX - radius * 0.7, y: worldY },
      { x: worldX, y: worldY + radius * 0.7 },
      { x: worldX, y: worldY - radius * 0.7 },
      { x: worldX + radius * 0.5, y: worldY + radius * 0.5 },
      { x: worldX - radius * 0.5, y: worldY - radius * 0.5 },
      { x: worldX + radius * 0.5, y: worldY - radius * 0.5 },
      { x: worldX - radius * 0.5, y: worldY + radius * 0.5 }
    ];
    
    for (const point of checkPoints) {
      const gridX = Math.floor(point.x / this.tileSize);
      const gridY = Math.floor(point.y / this.tileSize);
      
      if (gridX < 0 || gridY < 0 || gridX >= this.gridWidth || gridY >= this.gridHeight) {
        return false;
      }

      const tile = this.arena[gridY][gridX];
      if (tile !== null) {
        return false;
      }
    }
    
    return true;
  }

  findFreeSpawnPosition(requiredLength = 0) {
    // Try to find a free position, starting from center and spiraling outward
    const centerX = Math.floor(this.gridWidth / 2);
    const centerY = Math.floor(this.gridHeight / 2);
    
    // Check center first
    const centerWorldX = centerX * this.tileSize + this.tileSize / 2;
    const centerWorldY = centerY * this.tileSize + this.tileSize / 2;
    
    if (this.isSpawnAreaFree(centerWorldX, centerWorldY, requiredLength)) {
      return { x: centerWorldX, y: centerWorldY };
    }
    
    // Spiral outward from center
    const maxRadius = Math.max(this.gridWidth, this.gridHeight);
    for (let radius = 1; radius < maxRadius; radius++) {
      for (let dx = -radius; dx <= radius; dx++) {
        for (let dy = -radius; dy <= radius; dy++) {
          // Only check points on the edge of the current radius
          if (Math.abs(dx) !== radius && Math.abs(dy) !== radius) continue;
          
          const gridX = centerX + dx;
          const gridY = centerY + dy;
          
          if (gridX < 1 || gridY < 1 || gridX >= this.gridWidth - 1 || gridY >= this.gridHeight - 1) {
            continue; // Skip borders
          }
          
          const worldX = gridX * this.tileSize + this.tileSize / 2;
          const worldY = gridY * this.tileSize + this.tileSize / 2;
          
          if (this.isSpawnAreaFree(worldX, worldY, requiredLength)) {
            return { x: worldX, y: worldY };
          }
        }
      }
    }
    
    // Fallback: return center position (shouldn't happen if arena is properly generated)
    return { x: centerWorldX, y: centerWorldY };
  }

  isSpawnAreaFree(worldX, worldY, requiredLength) {
    const headRadius = this.tileSize * this.config.headRadiusMultiplier;
    const segmentSpacing = this.tileSize * this.config.segmentSpacing;
    
    // Check if the head position is free
    if (!this.isPositionFree(worldX, worldY, headRadius)) {
      return false;
    }
    
    // Check if there's enough space for all segments (they spawn in a line)
    // Segments spawn behind the head, so check positions going backwards
    for (let i = 1; i <= requiredLength; i++) {
      const segmentX = worldX - i * segmentSpacing;
      const segmentY = worldY;
      const segmentRadius = headRadius * 0.8; // Slightly smaller for tail segments
      
      if (!this.isPositionFree(segmentX, segmentY, segmentRadius)) {
        return false;
      }
    }
    
    return true;
  }
}

