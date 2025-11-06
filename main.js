// MAIN.js

class ArenaScene extends Phaser.Scene {
  constructor() {
    super('Arena');
  }

 preload() {
    // No assets needed 
  }

  create() {
    this.arena = new Arena(this, CONFIG);
    this.arena.build();
    
    this.slug = new Slug(this, this.arena, CONFIG);
    
    this.bombSystem = new BombSystem(this, this.arena, this.slug, CONFIG);

    // Controls
    this.cursors = this.input.keyboard.createCursorKeys();
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  }

  update(time, delta) {
    // Update bomb system
    this.bombSystem.update(time, delta);
    this.bombSystem.handlePlacement(this.spaceKey);
    
    // Update slug
    this.slug.handleMovement(delta, this.cursors);
    this.slug.updateFollowing(delta);
    this.slug.draw();
    
    // Draw bombs and explosions
    this.bombSystem.draw();
  }
}

// Game config
new Phaser.Game({
  type: Phaser.WEBGL,
  width: CONFIG.gameWidth,
  height: CONFIG.gameHeight,
  backgroundColor: CONFIG.backgroundColor,
  pixelArt: true,
  scene: [ArenaScene]
});
