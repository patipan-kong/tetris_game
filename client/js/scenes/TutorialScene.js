class TutorialScene extends Phaser.Scene {
    constructor() {
        super({ key: 'TutorialScene' });
    }

    create() {
        const { width, height } = this.cameras.main;

        // Title
        this.add.text(width / 2, 80, 'HOW TO PLAY', {
            fontSize: '48px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        // Instructions
        const instructions = [
            'GAME SETUP:',
            '• Auto-join room and wait up to 30 seconds for another player',
            '• If no one joins, an AI player will be added',
            '',
            'CONTROLS:',
            '• LEFT/RIGHT Arrow Keys - Move piece horizontally',
            '• UP Arrow Key - Rotate piece clockwise (4 rotations)',
            '• DOWN Arrow Key - Soft drop (move down faster + bonus points)',
            '• SPACE - Hard drop (instant drop)',
            '',
            'OBJECTIVE:',
            '• Clear lines by filling rows completely',
            '• Survive longer than your opponent',
            '• If opponent\'s board fills up, you win!',
            '• If time runs out, highest score wins',
            '• Game speed increases every 30 seconds!',
            '',
            'SCORING:',
            '• 1 line = 100 points',
            '• 2 lines = 400 points',
            '• 3 lines = 900 points',
            '• 4 lines (Tetris) = 1600 points',
            '• Soft drop = +1 point per cell'
        ];

        let yPos = 150;
        instructions.forEach(line => {
            const fontSize = line.includes(':') ? '20px' : '16px';
            const color = line.includes(':') ? '#ffff00' : '#ffffff';
            const fontStyle = line.includes(':') ? 'bold' : 'normal';
            
            this.add.text(width / 2, yPos, line, {
                fontSize: fontSize,
                fontStyle: fontStyle,
                color: color,
                align: 'left'
            }).setOrigin(0.5);
            
            yPos += line === '' ? 10 : 25;
        });

        // Back button
        const backButton = this.add.text(width / 2, height - 80, 'BACK TO MENU', {
            fontSize: '28px',
            color: '#ffffff',
            backgroundColor: '#e74c3c',
            padding: { x: 30, y: 12 }
        }).setOrigin(0.5)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => {
            this.scene.start('MenuScene');
        })
        .on('pointerover', () => {
            backButton.setScale(1.1);
        })
        .on('pointerout', () => {
            backButton.setScale(1);
        });
    }
}
