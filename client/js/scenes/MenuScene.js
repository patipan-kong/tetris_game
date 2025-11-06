class MenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MenuScene' });
    }

    create() {
        const { width, height } = this.cameras.main;

        // Title
        this.add.text(width / 2, 150, 'TETRIS MULTIPLAYER', {
            fontSize: '64px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5);

        // Subtitle
        this.add.text(width / 2, 230, 'Battle Against Players or AI!', {
            fontSize: '24px',
            color: '#ffff00'
        }).setOrigin(0.5);

        // Play button
        const playButton = this.add.text(width / 2, 350, 'PLAY GAME', {
            fontSize: '32px',
            color: '#ffffff',
            backgroundColor: '#4a90e2',
            padding: { x: 40, y: 15 },
            borderRadius: 8
        }).setOrigin(0.5)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
            this.scene.start('GameScene');
        })
        .on('pointerover', () => {
            playButton.setScale(1.1);
        })
        .on('pointerout', () => {
            playButton.setScale(1);
        });

        // Tutorial button
        const tutorialButton = this.add.text(width / 2, 450, 'HOW TO PLAY', {
            fontSize: '32px',
            color: '#ffffff',
            backgroundColor: '#50c878',
            padding: { x: 40, y: 15 }
        }).setOrigin(0.5)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
            this.scene.start('TutorialScene');
        })
        .on('pointerover', () => {
            tutorialButton.setScale(1.1);
        })
        .on('pointerout', () => {
            tutorialButton.setScale(1);
        });

        // Info text
        this.add.text(width / 2, 600, 'Auto-join room and wait for opponent\nIf no one joins in 30 seconds, AI player will join!', {
            fontSize: '18px',
            color: '#cccccc',
            align: 'center'
        }).setOrigin(0.5);

        // Footer
        this.add.text(width / 2, height - 30, 'Built with Colyseus & PhaserJS', {
            fontSize: '16px',
            color: '#888888'
        }).setOrigin(0.5);
    }
}
