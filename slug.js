// SLUG.js

class Slug {
  constructor(scene, arena, config) {
    this.scene = scene;
    this.arena = arena;
    this.config = config;
    this.tileSize = config.tileSize;
    
    this.segments = [];
    this.segmentVisualPositions = [];
    this.baseSegments = config.baseSegments;
    this.moveSpeed = config.moveSpeed;
    this.segmentSpacing = this.tileSize * config.segmentSpacing;
    
    this.antennaDirection = { x: 1, y: 0 };
    this.antennaTime = 0;
    
    this.slugGraphics = this.scene.add.graphics();
    
    this.initialize();
  }

  initialize() {
    const numSegments = this.baseSegments * this.config.segmentMultiplier;
    
    // Find a free spawn position that can accommodate all segments
    const spawnPos = this.arena.findFreeSpawnPosition(numSegments - 1);
    const startX = spawnPos.x;
    const startY = spawnPos.y;
    
    for (let i = 0; i < numSegments; i++) {
      const worldX = startX - i * this.segmentSpacing;
      const worldY = startY;
      
      this.segments.push({
        x: worldX,
        y: worldY,
        history: [{ x: worldX, y: worldY }]
      });
      
      this.segmentVisualPositions.push({ x: worldX, y: worldY });
    }
    
    this.draw();
  }

  handleMovement(delta, cursors) {
    let dx = 0;
    let dy = 0;
    
    if (cursors.left.isDown) dx = -1;
    if (cursors.right.isDown) dx = 1;
    if (cursors.up.isDown) dy = -1;
    if (cursors.down.isDown) dy = 1;

    if (dx === 0 && dy === 0) return;
    
    const moveDistance = this.moveSpeed * (delta / 1000);
    const headRadius = this.tileSize * this.config.headRadiusMultiplier;
    let movedX = false;
    let movedY = false;
    
    if (dx !== 0) {
      const newX = this.segments[0].x + dx * moveDistance;
      if (this.arena.isPositionFree(newX, this.segments[0].y, headRadius)) {
        this.segments[0].x = newX;
        movedX = true;
      }
    }
    
    if (dy !== 0) {
      const newY = this.segments[0].y + dy * moveDistance;
      if (this.arena.isPositionFree(this.segments[0].x, newY, headRadius)) {
        this.segments[0].y = newY;
        movedY = true;
      }
    }
    
    if (movedX || movedY) {
      this.segments[0].history.push({ 
        x: this.segments[0].x, 
        y: this.segments[0].y 
      });
      
      if (this.segments[0].history.length > this.config.segmentHistoryLimit) {
        this.segments[0].history.shift();
      }
    }
  }

  updateFollowing(delta) {
    for (let i = 1; i < this.segments.length; i++) {
      const leader = this.segments[i - 1];
      const follower = this.segments[i];
      
      const spacingInPixels = this.segmentSpacing;
      
      if (leader.history.length === 0) continue;
      
      let targetPos = leader.history[0];
      let accumulatedDistance = 0;
      
      for (let j = leader.history.length - 1; j > 0; j--) {
        const dx = leader.history[j].x - leader.history[j - 1].x;
        const dy = leader.history[j].y - leader.history[j - 1].y;
        accumulatedDistance += Math.sqrt(dx * dx + dy * dy);
        
        if (accumulatedDistance >= spacingInPixels) {
          targetPos = leader.history[j];
          break;
        }
      }
      
      if (accumulatedDistance < spacingInPixels && leader.history.length > 0) {
        targetPos = leader.history[0];
      }
      
      if (targetPos) {
        const dx = targetPos.x - follower.x;
        const dy = targetPos.y - follower.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > 0.1) {
          const interpolationSpeed = 0.20;
          const moveAmount = distance * interpolationSpeed;
          const normalizedDx = dx / distance;
          const normalizedDy = dy / distance;
          
          const intendedX = follower.x + normalizedDx * moveAmount;
          const intendedY = follower.y + normalizedDy * moveAmount;
          
          const segmentRadius = this.getSegmentRadius(i);
          const adjustedPos = this.adjustMovementForWalls(
            follower.x, follower.y,
            intendedX, intendedY,
            normalizedDx, normalizedDy,
            segmentRadius
          );
          
          follower.x = adjustedPos.x;
          follower.y = adjustedPos.y;
          
          follower.history.push({ x: follower.x, y: follower.y });
          if (follower.history.length > this.config.segmentHistoryLimit) {
            follower.history.shift();
          }
        }
        
        const visualSmoothing = 0.3;
        const visualDx = follower.x - this.segmentVisualPositions[i].x;
        const visualDy = follower.y - this.segmentVisualPositions[i].y;
        this.segmentVisualPositions[i].x += visualDx * visualSmoothing;
        this.segmentVisualPositions[i].y += visualDy * visualSmoothing;
      }
    }
    
    this.segmentVisualPositions[0].x = this.segments[0].x;
    this.segmentVisualPositions[0].y = this.segments[0].y;
    
    this.updateAntennaDirection(delta);
  }

  updateAntennaDirection(delta) {
    let targetDirX = 1;
    let targetDirY = 0;
    
    if (this.segments.length > 0 && this.segments[0].history.length > 1) {
      const recent = this.segments[0].history[this.segments[0].history.length - 1];
      const previous = this.segments[0].history[this.segments[0].history.length - 2];
      const dx = recent.x - previous.x;
      const dy = recent.y - previous.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 0.01) {
        targetDirX = dx / dist;
        targetDirY = dy / dist;
      }
    }
    
    this.antennaDirection.x += (targetDirX - this.antennaDirection.x) * this.config.antennaSmoothingFactor;
    this.antennaDirection.y += (targetDirY - this.antennaDirection.y) * this.config.antennaSmoothingFactor;
    
    const len = Math.sqrt(this.antennaDirection.x ** 2 + this.antennaDirection.y ** 2);
    if (len > 0.001) {
      this.antennaDirection.x /= len;
      this.antennaDirection.y /= len;
    }
    
    this.antennaTime += delta / 1000;
  }

  adjustMovementForWalls(currentX, currentY, intendedX, intendedY, dirX, dirY, radius) {
    if (this.arena.isPositionFree(intendedX, intendedY, radius)) {
      return { x: intendedX, y: intendedY };
    }
    
    const moveDistance = Math.sqrt(
      (intendedX - currentX) ** 2 + (intendedY - currentY) ** 2
    );
    
    if (dirX !== 0) {
      const testX = currentX + dirX * moveDistance;
      const testY = currentY;
      if (this.arena.isPositionFree(testX, testY, radius)) {
        return { x: testX, y: testY };
      }
    }
    
    if (dirY !== 0) {
      const testX = currentX;
      const testY = currentY + dirY * moveDistance;
      if (this.arena.isPositionFree(testX, testY, radius)) {
        return { x: testX, y: testY };
      }
    }
    
    const slideDistance = Math.min(moveDistance, 8);
    const perp1X = -dirY;
    const perp1Y = dirX;
    const testX1 = currentX + perp1X * slideDistance;
    const testY1 = currentY + perp1Y * slideDistance;
    if (this.arena.isPositionFree(testX1, testY1, radius)) {
      return { x: testX1, y: testY1 };
    }
    
    const perp2X = dirY;
    const perp2Y = -dirX;
    const testX2 = currentX + perp2X * slideDistance;
    const testY2 = currentY + perp2Y * slideDistance;
    if (this.arena.isPositionFree(testX2, testY2, radius)) {
      return { x: testX2, y: testY2 };
    }
    
    return { x: currentX, y: currentY };
  }

  removeSegments(count) {
    const segmentsToRemove = Math.min(count, this.segments.length - 1);
    
    for (let i = 0; i < segmentsToRemove; i++) {
      if (this.segments.length > 1) {
        this.segments.pop();
        this.segmentVisualPositions.pop();
      }
    }
    
    this.baseSegments = Math.max(1, Math.floor(this.segments.length / this.config.segmentMultiplier));
  }

  getHeadPosition() {
    if (this.segments.length === 0) return null;
    return { x: this.segments[0].x, y: this.segments[0].y };
  }

  getSegmentRadius(segmentIndex) {
    const numSegments = this.segments.length;
    const baseRadius = this.tileSize * this.config.headRadiusMultiplier;
    
    if (segmentIndex === numSegments - 1) {
      return baseRadius * 0.5;
    }
    
    const taperAmount = (segmentIndex / numSegments) * 0.2;
    return baseRadius * (1 - taperAmount);
  }

  draw() {
    this.slugGraphics.clear();
    this.slugGraphics.fillStyle(this.config.slugColor, 1);
    
    if (this.segments.length < 2) return;
    
    const visualPositions = this.segmentVisualPositions;
    
    for (let i = 0; i < this.segments.length - 1; i++) {
      const current = visualPositions[i];
      const next = visualPositions[i + 1];
      const currentRadius = this.getSegmentRadius(i);
      const nextRadius = this.getSegmentRadius(i + 1);
      
      this.drawCapsule(
        this.slugGraphics,
        current.x, current.y, currentRadius,
        next.x, next.y, nextRadius
      );
    }
    
    for (let i = 0; i < visualPositions.length; i++) {
      const pos = visualPositions[i];
      const radius = this.getSegmentRadius(i);
      this.slugGraphics.fillCircle(pos.x, pos.y, radius);
    }
    
    this.drawAntennae(visualPositions[0]);
  }

  drawCapsule(graphics, x1, y1, r1, x2, y2, r2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance < 0.001) {
      graphics.fillCircle(x1, y1, Math.max(r1, r2));
      return;
    }

    const nx = dx / distance;
    const ny = dy / distance;
    const perpX = -ny;
    const perpY = nx;
    
    const p1x = x1 + perpX * r1;
    const p1y = y1 + perpY * r1;
    const p2x = x1 - perpX * r1;
    const p2y = y1 - perpY * r1;
    const p3x = x2 - perpX * r2;
    const p3y = y2 - perpY * r2;
    const p4x = x2 + perpX * r2;
    const p4y = y2 + perpY * r2;
    
    graphics.fillTriangle(p1x, p1y, p2x, p2y, p3x, p3y);
    graphics.fillTriangle(p1x, p1y, p3x, p3y, p4x, p4y);
    graphics.fillCircle(x1, y1, r1);
    graphics.fillCircle(x2, y2, r2);
  }

  drawAntennae(headPos) {
    if (!headPos) return;
    
    const headDirX = this.antennaDirection.x;
    const headDirY = this.antennaDirection.y;
    const perpX = -headDirY;
    const perpY = headDirX;
    
    const swaySpeed = this.config.antennaSwaySpeed;
    const swayAmount = this.config.antennaSwayAmount;
    const smallSway = Math.sin(this.antennaTime * swaySpeed) * swayAmount * 0.5;
    const bigSway = Math.sin(this.antennaTime * swaySpeed * 0.8) * swayAmount;
    
    const headRadius = this.getSegmentRadius(0);
    
    const smallAntennaLength = headRadius * 0.9;
    const smallAntennaWidth = headRadius * 0.12;
    const smallSpacing = headRadius * 0.25;
    const smallBaseOffset = headRadius * 0.5;
    
    const small1BaseX = headPos.x + perpX * (smallSpacing / 2) + headDirX * smallBaseOffset;
    const small1BaseY = headPos.y + perpY * (smallSpacing / 2) + headDirY * smallBaseOffset;
    const small1SwayX = perpX * smallSway;
    const small1SwayY = perpY * smallSway;
    const small1TipX = small1BaseX + headDirX * smallAntennaLength * 0.6 + small1SwayX * smallAntennaLength;
    const small1TipY = small1BaseY + headDirY * smallAntennaLength * 0.6 + small1SwayY * smallAntennaLength;
    this.drawAntenna(this.slugGraphics, small1BaseX, small1BaseY, small1TipX, small1TipY, smallAntennaWidth);
    
    const small2BaseX = headPos.x - perpX * (smallSpacing / 2) + headDirX * smallBaseOffset;
    const small2BaseY = headPos.y - perpY * (smallSpacing / 2) + headDirY * smallBaseOffset;
    const small2SwayX = -perpX * smallSway;
    const small2SwayY = -perpY * smallSway;
    const small2TipX = small2BaseX + headDirX * smallAntennaLength * 0.6 + small2SwayX * smallAntennaLength;
    const small2TipY = small2BaseY + headDirY * smallAntennaLength * 0.6 + small2SwayY * smallAntennaLength;
    this.drawAntenna(this.slugGraphics, small2BaseX, small2BaseY, small2TipX, small2TipY, smallAntennaWidth);
    
    const bigAntennaLength = headRadius * 1.4;
    const bigAntennaWidth = headRadius * 0.18;
    const bigSpacing = headRadius * 0.8;
    
    const big1BaseX = headPos.x + perpX * bigSpacing;
    const big1BaseY = headPos.y + perpY * bigSpacing;
    const big1SwayX = perpX * bigSway;
    const big1SwayY = perpY * bigSway;
    const big1TipX = big1BaseX + headDirX * bigAntennaLength * 0.7 + perpX * bigAntennaLength * 0.2 + big1SwayX * bigAntennaLength;
    const big1TipY = big1BaseY + headDirY * bigAntennaLength * 0.7 + perpY * bigAntennaLength * 0.2 + big1SwayY * bigAntennaLength;
    this.drawAntenna(this.slugGraphics, big1BaseX, big1BaseY, big1TipX, big1TipY, bigAntennaWidth);
    
    const big2BaseX = headPos.x - perpX * bigSpacing;
    const big2BaseY = headPos.y - perpY * bigSpacing;
    const big2SwayX = -perpX * bigSway;
    const big2SwayY = -perpY * bigSway;
    const big2TipX = big2BaseX + headDirX * bigAntennaLength * 0.7 - perpX * bigAntennaLength * 0.2 + big2SwayX * bigAntennaLength;
    const big2TipY = big2BaseY + headDirY * bigAntennaLength * 0.7 - perpY * bigAntennaLength * 0.2 + big2SwayY * bigAntennaLength;
    this.drawAntenna(this.slugGraphics, big2BaseX, big2BaseY, big2TipX, big2TipY, bigAntennaWidth);
  }

  drawAntenna(graphics, baseX, baseY, tipX, tipY, width) {
    const dx = tipX - baseX;
    const dy = tipY - baseY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance < 0.1) return;
    
    const nx = dx / distance;
    const ny = dy / distance;
    const perpX = -ny;
    const perpY = nx;
    
    const baseWidth = width;
    const tipWidth = width * 0.3;
    
    const p1x = baseX + perpX * baseWidth;
    const p1y = baseY + perpY * baseWidth;
    const p2x = baseX - perpX * baseWidth;
    const p2y = baseY - perpY * baseWidth;
    const p3x = tipX - perpX * tipWidth;
    const p3y = tipY - perpY * tipWidth;
    const p4x = tipX + perpX * tipWidth;
    const p4y = tipY + perpY * tipWidth;
    
    graphics.fillTriangle(p1x, p1y, p2x, p2y, p3x, p3y);
    graphics.fillTriangle(p1x, p1y, p3x, p3y, p4x, p4y);
    graphics.fillCircle(tipX, tipY, tipWidth * 1.5);
  }
}

