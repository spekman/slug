// BOMB.js

class BombSystem {
  constructor(scene, arena, slug, config) {
    this.scene = scene;
    this.arena = arena;
    this.slug = slug;
    this.config = config;
    this.tileSize = config.tileSize;
    
    this.bombs = [];
    this.explosions = [];
    this.bombPlacementCooldown = 0;
    this.playerDead = false;
    this.hitExplosions = new Set();
    
    this.bombGraphics = this.scene.add.graphics();
    this.explosionGraphics = this.scene.add.graphics();
  }

  handlePlacement(spaceKey) {
    if (spaceKey.isDown && this.bombPlacementCooldown <= 0) {
      const headPos = this.slug.getHeadPosition();
      if (!headPos) return;
      
      const gridX = Math.floor(headPos.x / this.tileSize);
      const gridY = Math.floor(headPos.y / this.tileSize);
      
      const hasBomb = this.bombs.some(bomb => bomb.gridX === gridX && bomb.gridY === gridY);
      
      if (!hasBomb && this.arena.getTile(gridX, gridY) === null) {
        this.bombs.push({
          gridX: gridX,
          gridY: gridY,
          placedTime: this.scene.time.now,
          timer: this.config.bombTimer
        });
        this.bombPlacementCooldown = this.config.bombPlacementDelay;
      }
    }
  }

  update(time, delta) {
    this.updateBombs(time, delta);
    this.updateExplosions(delta);
    
    if (this.bombPlacementCooldown > 0) {
      this.bombPlacementCooldown -= delta;
    }
  }

  updateBombs(time, delta) {
    const currentTime = time;
    
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const bomb = this.bombs[i];
      const elapsed = currentTime - bomb.placedTime;
      
      if (elapsed >= bomb.timer) {
        this.explodeBomb(bomb.gridX, bomb.gridY);
        this.bombs.splice(i, 1);
      }
    }
  }

  explodeBomb(gridX, gridY) {
    this.createExplosion(gridX, gridY);
    
    const directions = [
      { dx: 0, dy: -1 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 },
      { dx: 1, dy: 0 }
    ];
    
    for (const dir of directions) {
      for (let i = 1; i <= this.config.explosionRange; i++) {
        const checkX = gridX + dir.dx * i;
        const checkY = gridY + dir.dy * i;
        
        if (checkX < 0 || checkY < 0 || checkX >= this.config.gridWidth || checkY >= this.config.gridHeight) {
          break;
        }
        
        const tile = this.arena.getTile(checkX, checkY);
        
        if (tile && tile.type === 'indestructible') {
          break;
        }
        
        if (tile && tile.type === 'destructible') {
          this.arena.destroyTile(checkX, checkY);
          this.createExplosion(checkX, checkY);
          break;
        }
        
        this.createExplosion(checkX, checkY);
      }
    }
  }

  createExplosion(gridX, gridY) {
    const explosionId = `${gridX},${gridY}`;
    this.explosions.push({
      gridX: gridX,
      gridY: gridY,
      lifetime: this.config.explosionLifetime,
      age: 0,
      id: explosionId
    });
  }

  checkCollision(gridX, gridY, explosionId) {
    if (this.playerDead) return;
    if (this.hitExplosions.has(explosionId)) return;
    
    const explosionWorldX = gridX * this.tileSize + this.tileSize / 2;
    const explosionWorldY = gridY * this.tileSize + this.tileSize / 2;
    const explosionRadius = this.tileSize * this.config.explosionRadiusMultiplier;
    
    const headPos = this.slug.getHeadPosition();
    if (!headPos) return;
    
    const dx = headPos.x - explosionWorldX;
    const dy = headPos.y - explosionWorldY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const headRadius = this.slug.getSegmentRadius(0);
    
    if (distance < explosionRadius + headRadius) {
      this.hitExplosions.add(explosionId);
      
      this.slug.removeSegments(2);
      
      if (this.slug.segments.length <= 2) {
        this.playerDead = true;
        this.scene.restart();
        return;
      }
    }
  }

  updateExplosions(delta) {
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const explosion = this.explosions[i];
      explosion.age += delta;
      
      this.checkCollision(explosion.gridX, explosion.gridY, explosion.id);
      
      if (explosion.age >= explosion.lifetime) {
        this.hitExplosions.delete(explosion.id);
        this.explosions.splice(i, 1);
      }
    }
  }

  draw() {
    this.drawBombs();
    this.drawExplosions();
  }

  drawBombs() {
    this.bombGraphics.clear();
    
    for (const bomb of this.bombs) {
      const worldX = bomb.gridX * this.tileSize + this.tileSize / 2;
      const worldY = bomb.gridY * this.tileSize + this.tileSize / 2;
      const radius = this.tileSize * this.config.bombRadiusMultiplier;
      
      this.bombGraphics.fillStyle(this.config.bombColor, 1);
      this.bombGraphics.fillCircle(worldX, worldY, radius);
      
      const elapsed = this.scene.time.now - bomb.placedTime;
      const progress = elapsed / bomb.timer;
      const fuseY = worldY - radius * 0.7;
      this.bombGraphics.fillStyle(this.config.bombFuseColor, 1);
      this.bombGraphics.fillCircle(worldX, fuseY, radius * 0.2);
      
      if (progress > 0.7) {
        const pulse = Math.sin(progress * Math.PI * 10) * 0.2 + 1;
        this.bombGraphics.fillStyle(this.config.bombFuseColor, 0.5);
        this.bombGraphics.fillCircle(worldX, worldY, radius * pulse);
      }
    }
  }

  drawExplosions() {
    this.explosionGraphics.clear();
    
    for (const explosion of this.explosions) {
      const worldX = explosion.gridX * this.tileSize + this.tileSize / 2;
      const worldY = explosion.gridY * this.tileSize + this.tileSize / 2;
      const progress = explosion.age / explosion.lifetime;
      
      const alpha = 1 - progress;
      const size = this.tileSize * 0.8 * (1 - progress * 0.3);
      
      this.explosionGraphics.fillStyle(this.config.explosionColor, alpha);
      this.explosionGraphics.fillCircle(worldX, worldY, size);
      
      this.explosionGraphics.fillStyle(this.config.explosionCoreColor, alpha * 0.5);
      this.explosionGraphics.fillCircle(worldX, worldY, size * 0.5);
    }
  }
}

