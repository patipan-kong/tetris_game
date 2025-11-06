class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    create() {
        const { width, height } = this.cameras.main;

        // Initialize Colyseus client
        this.client = new Colyseus.Client(window.serverUrl);
        
        this.room = null;
        this.myPlayerId = null;
        this.players = new Map();

        // Game constants
        this.GRID_WIDTH = 10;
        this.GRID_HEIGHT = 20;
        this.BLOCK_SIZE = 25;
        this.COLORS = ['#000000', '#00f0f0', '#f0f000', '#a000f0', '#00f000', '#f00000', '#0000f0', '#f0a000'];

        // Tetromino shapes
        this.TETROMINOES = {
            'I': [[1,1,1,1]],
            'O': [[1,1],[1,1]],
            'T': [[0,1,0],[1,1,1]],
            'S': [[0,1,1],[1,1,0]],
            'Z': [[1,1,0],[0,1,1]],
            'J': [[1,0,0],[1,1,1]],
            'L': [[0,0,1],[1,1,1]]
        };

        // UI Elements
        this.statusText = this.add.text(width / 2, 30, 'Connecting...', {
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.timerText = this.add.text(width / 2, 70, '', {
            fontSize: '20px',
            color: '#ffff00'
        }).setOrigin(0.5);

        // Player boards
        this.player1Board = {
            x: 150,
            y: 150,
            graphics: this.add.graphics(),
            nameText: null,
            scoreText: null,
            nextPieceGraphics: this.add.graphics()
        };

        this.player2Board = {
            x: width - 400,
            y: 150,
            graphics: this.add.graphics(),
            nameText: null,
            scoreText: null,
            nextPieceGraphics: this.add.graphics()
        };

        // Back button
        this.add.text(width / 2, height - 40, 'ESC - Return to Menu', {
            fontSize: '16px',
            color: '#888888'
        }).setOrigin(0.5);

        // Input
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
        
        // Movement cooldown
        this.lastMoveTime = 0;
        this.moveDelay = 150;
        this.softDropDelay = 50; // Faster delay for soft drop (down arrow)
        this.lastRotateTime = 0;
        this.rotateDelay = 200;

        // Connect to room
        this.connectToRoom();
    }

    async connectToRoom() {
        try {
            this.room = await this.client.joinOrCreate('tetris', {
                name: 'Player ' + Math.floor(Math.random() * 1000)
            });

            this.myPlayerId = this.room.sessionId;
            this.statusText.setText('Connected! Waiting for players...');

            // Listen to state changes (Colyseus 0.14 API)
            this.room.onStateChange((state) => {
                // Update players map
                this.players.clear();
                if (state.players) {
                    state.players.forEach((player, sessionId) => {
                        this.players.set(sessionId, player);
                    });
                }
                this.updateBoards();
                this.updateGameState();
            });

            this.room.onError((code, message) => {
                console.error('Room error:', code, message);
                this.statusText.setText('Connection error!');
            });

            this.room.onLeave((code) => {
                console.log('Left room:', code);
            });

        } catch (e) {
            console.error('Join error:', e);
            this.statusText.setText('Failed to connect to server!');
        }
    }

    updateGameState() {
        if (!this.room || !this.room.state) return;

        const state = this.room.state;

        // Update timer
        if (state.gameStarted && !state.gameEnded) {
            const minutes = Math.floor(state.remainingTime / 60);
            const seconds = state.remainingTime % 60;
            this.timerText.setText(`Time: ${minutes}:${seconds.toString().padStart(2, '0')}`);
            this.statusText.setText('GAME ON!');
        } else if (!state.gameStarted) {
            this.statusText.setText(`Waiting for players... ${state.waitingTime}s`);
            this.timerText.setText('');
        } else if (state.gameEnded) {
            this.statusText.setText(`Game Over! Winner: ${state.winner}`);
            this.timerText.setText('Press ESC to return to menu');
        }

        // Render boards
        this.renderBoards();
    }

    updateBoards() {
        const playerArray = Array.from(this.players.values());
        
        if (playerArray.length > 0) {
            const player1 = playerArray[0];
            this.player1Board.nameText?.destroy();
            this.player1Board.scoreText?.destroy();
            
            this.player1Board.nameText = this.add.text(this.player1Board.x, this.player1Board.y - 40, 
                player1.name + (player1.isAI ? ' (AI)' : ''), {
                fontSize: '18px',
                color: '#ffffff',
                fontStyle: 'bold'
            });
            
            this.player1Board.scoreText = this.add.text(this.player1Board.x, this.player1Board.y - 20,
                `Score: ${player1.score}`, {
                fontSize: '16px',
                color: '#00ff00'
            });
        }

        if (playerArray.length > 1) {
            const player2 = playerArray[1];
            this.player2Board.nameText?.destroy();
            this.player2Board.scoreText?.destroy();
            
            this.player2Board.nameText = this.add.text(this.player2Board.x, this.player2Board.y - 40,
                player2.name + (player2.isAI ? ' (AI)' : ''), {
                fontSize: '18px',
                color: '#ffffff',
                fontStyle: 'bold'
            });
            
            this.player2Board.scoreText = this.add.text(this.player2Board.x, this.player2Board.y - 20,
                `Score: ${player2.score}`, {
                fontSize: '16px',
                color: '#00ff00'
            });
        }
    }

    renderBoards() {
        const playerArray = Array.from(this.players.values());
        
        if (playerArray.length > 0) {
            this.renderPlayerBoard(playerArray[0], this.player1Board);
        }

        if (playerArray.length > 1) {
            this.renderPlayerBoard(playerArray[1], this.player2Board);
        }
    }

    renderPlayerBoard(player, board) {
        board.graphics.clear();

        // Draw grid background
        board.graphics.fillStyle(0x1a1a1a);
        board.graphics.fillRect(board.x, board.y, 
            this.GRID_WIDTH * this.BLOCK_SIZE, 
            this.GRID_HEIGHT * this.BLOCK_SIZE);

        // Draw grid lines
        board.graphics.lineStyle(1, 0x333333);
        for (let x = 0; x <= this.GRID_WIDTH; x++) {
            board.graphics.beginPath();
            board.graphics.moveTo(board.x + x * this.BLOCK_SIZE, board.y);
            board.graphics.lineTo(board.x + x * this.BLOCK_SIZE, board.y + this.GRID_HEIGHT * this.BLOCK_SIZE);
            board.graphics.strokePath();
        }
        for (let y = 0; y <= this.GRID_HEIGHT; y++) {
            board.graphics.beginPath();
            board.graphics.moveTo(board.x, board.y + y * this.BLOCK_SIZE);
            board.graphics.lineTo(board.x + this.GRID_WIDTH * this.BLOCK_SIZE, board.y + y * this.BLOCK_SIZE);
            board.graphics.strokePath();
        }

        // Draw placed blocks
        if (player.grid) {
            for (let y = 0; y < this.GRID_HEIGHT; y++) {
                for (let x = 0; x < this.GRID_WIDTH; x++) {
                    const index = y * this.GRID_WIDTH + x;
                    const blockType = player.grid[index];
                    
                    if (blockType > 0) {
                        const color = this.COLORS[blockType] || '#ffffff';
                        board.graphics.fillStyle(parseInt(color.replace('#', '0x')));
                        board.graphics.fillRect(
                            board.x + x * this.BLOCK_SIZE + 1,
                            board.y + y * this.BLOCK_SIZE + 1,
                            this.BLOCK_SIZE - 2,
                            this.BLOCK_SIZE - 2
                        );
                    }
                }
            }
        }

        // Draw current piece (simplified - just a colored block for demo)
        if (player.currentPiece && player.isAlive) {
            const pieceShape = this.getRotatedPiece(player.currentPiece, player.currentRotation || 0);
            if (pieceShape) {
                const pieceIndex = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'].indexOf(player.currentPiece) + 1;
                const color = this.COLORS[pieceIndex] || '#ffffff';
                board.graphics.fillStyle(parseInt(color.replace('#', '0x')), 0.7);
                
                // Draw each block of the tetromino
                for (let row = 0; row < pieceShape.length; row++) {
                    for (let col = 0; col < pieceShape[row].length; col++) {
                        if (pieceShape[row][col]) {
                            const drawX = player.currentPieceX + col;
                            const drawY = player.currentPieceY + row;
                            
                            // Only draw if within bounds
                            if (drawX >= 0 && drawX < this.GRID_WIDTH && drawY >= 0 && drawY < this.GRID_HEIGHT) {
                                board.graphics.fillRect(
                                    board.x + drawX * this.BLOCK_SIZE + 1,
                                    board.y + drawY * this.BLOCK_SIZE + 1,
                                    this.BLOCK_SIZE - 2,
                                    this.BLOCK_SIZE - 2
                                );
                            }
                        }
                    }
                }
            }
        }

        // Update score
        if (board.scoreText) {
            board.scoreText.setText(`Score: ${player.score} | Lines: ${player.linesCleared}`);
        }

        // Show if player is dead
        if (!player.isAlive) {
            board.graphics.fillStyle(0x000000, 0.5);
            board.graphics.fillRect(board.x, board.y,
                this.GRID_WIDTH * this.BLOCK_SIZE,
                this.GRID_HEIGHT * this.BLOCK_SIZE);
            
            const text = this.add.text(
                board.x + (this.GRID_WIDTH * this.BLOCK_SIZE) / 2,
                board.y + (this.GRID_HEIGHT * this.BLOCK_SIZE) / 2,
                'GAME OVER', {
                fontSize: '24px',
                color: '#ff0000',
                fontStyle: 'bold'
            }).setOrigin(0.5);
            
            this.time.delayedCall(100, () => text.destroy());
        }
    }

    update(time) {
        // ESC to return to menu (works anytime)
        if (Phaser.Input.Keyboard.JustDown(this.escKey)) {
            if (this.room) {
                this.room.leave();
            }
            this.scene.start('MenuScene');
            return;
        }

        if (!this.room || !this.room.state || !this.room.state.gameStarted || this.room.state.gameEnded) {
            return;
        }

        // Controls for the current player
        if (time - this.lastMoveTime > this.moveDelay) {
            if (this.cursors.left.isDown) {
                this.room.send('move', { direction: 'left' });
                this.lastMoveTime = time;
            } else if (this.cursors.right.isDown) {
                this.room.send('move', { direction: 'right' });
                this.lastMoveTime = time;
            }
        }

        // Soft drop (down arrow) - faster repeat rate
        if (this.cursors.down.isDown && time - this.lastMoveTime > this.softDropDelay) {
            this.room.send('move', { direction: 'down' });
            this.lastMoveTime = time;
        }

        if (time - this.lastRotateTime > this.rotateDelay) {
            if (this.cursors.up.isDown) {
                this.room.send('rotate');
                this.lastRotateTime = time;
            }
        }

        if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
            this.room.send('drop');
        }
    }

    getRotatedPiece(pieceName, rotation) {
        const basePiece = this.TETROMINOES[pieceName];
        if (!basePiece) return null;
        
        let piece = JSON.parse(JSON.stringify(basePiece)); // Deep copy
        
        // Rotate the piece matrix (rotation % 4) times
        for (let i = 0; i < rotation; i++) {
            piece = this.rotateMatrix(piece);
        }
        
        return piece;
    }

    rotateMatrix(matrix) {
        const rows = matrix.length;
        const cols = matrix[0].length;
        const rotated = [];
        
        // Rotate 90 degrees clockwise
        for (let col = 0; col < cols; col++) {
            rotated[col] = [];
            for (let row = rows - 1; row >= 0; row--) {
                rotated[col].push(matrix[row][col]);
            }
        }
        
        return rotated;
    }

    shutdown() {
        // Clean up room connection
        if (this.room) {
            this.room.leave();
            this.room = null;
        }
        
        // Clear graphics
        if (this.player1Board && this.player1Board.graphics) {
            this.player1Board.graphics.clear();
        }
        if (this.player2Board && this.player2Board.graphics) {
            this.player2Board.graphics.clear();
        }
        if (this.player1Board && this.player1Board.nextPieceGraphics) {
            this.player1Board.nextPieceGraphics.clear();
        }
        if (this.player2Board && this.player2Board.nextPieceGraphics) {
            this.player2Board.nextPieceGraphics.clear();
        }
        
        // Clear player data
        if (this.players) {
            this.players.clear();
        }
    }
}
