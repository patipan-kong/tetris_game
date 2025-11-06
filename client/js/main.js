// Import scenes as regular scripts (not ES6 modules)
// MenuScene, TutorialScene, and GameScene are loaded separately

const config = {
    type: Phaser.AUTO,
    width: 1200,
    height: 800,
    parent: 'game-container',
    backgroundColor: '#2d2d2d',
    scene: [MenuScene, TutorialScene, GameScene],
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    }
};

const game = new Phaser.Game(config);
