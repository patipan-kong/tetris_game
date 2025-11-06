const { Room } = require("colyseus");
const { TetrisState, Player } = require("./TetrisState");
const gameData = require("./game_data.json");

class TetrisRoom extends Room {
  onCreate(options) {
    this.setState(new TetrisState());
    this.maxClients = 2;
    this.autoDispose = true;

    this.state.waitingTime = gameData.lobbyWaitingTime;
    this.state.remainingTime = gameData.gamePlayTime;
    
    this.gridWidth = gameData.gridWidth;
    this.gridHeight = gameData.gridHeight;
    this.pieceTypes = Object.keys(gameData.tetrominoes);
    this.tetrominoes = gameData.tetrominoes;
    
    this.waitingInterval = null;
    this.gameInterval = null;
    this.dropInterval = null;
    this.aiInterval = null;

    this.onMessage("move", (client, message) => {
      this.handleMove(client, message);
    });

    this.onMessage("rotate", (client) => {
      this.handleRotate(client);
    });

    this.onMessage("drop", (client) => {
      this.handleDrop(client);
    });

    // Start waiting timer
    this.startWaitingTimer();
  }

  onJoin(client, options) {
    console.log(client.sessionId, "joined!");
    
    const player = new Player();
    player.id = client.sessionId;
    player.name = options.name || `Player ${this.state.players.size + 1}`;
    player.score = 0;
    player.isAlive = true;
    player.isAI = false;
    player.linesCleared = 0;
    
    // Initialize empty grid
    player.grid = new Array(this.gridWidth * this.gridHeight).fill(0);
    
    // Spawn first piece
    this.spawnNewPiece(player);
    
    this.state.players.set(client.sessionId, player);

    // If we have 2 players, start the game
    if (this.state.players.size === 2 && !this.state.gameStarted) {
      this.clearWaitingTimer();
      this.startGame();
    }
  }

  onLeave(client, consented) {
    console.log(client.sessionId, "left!");
    
    // Remove player from state
    const player = this.state.players.get(client.sessionId);
    this.state.players.delete(client.sessionId);
    
    // If game is in progress, handle player leaving
    if (this.state.gameStarted && !this.state.gameEnded) {
      if (player) {
        player.isAlive = false;
      }
      this.checkGameEnd();
    }
    
    // If waiting and all players left, reset room
    if (!this.state.gameStarted && this.state.players.size === 0) {
      this.clearWaitingTimer();
      this.state.waitingTime = gameData.lobbyWaitingTime;
    }
    
    // If only AI player left during game, end the game
    if (this.state.gameStarted && this.state.players.size === 1) {
      const remainingPlayer = Array.from(this.state.players.values())[0];
      if (remainingPlayer && remainingPlayer.isAI) {
        this.endGame(null); // End with no winner
      }
    }
  }

  onDispose() {
    console.log("room", this.roomId, "disposing...");
    
    // Clear all intervals
    this.clearWaitingTimer();
    this.clearGameTimer();
    this.clearAITimer();
    
    // Clear all player data
    if (this.state && this.state.players) {
      this.state.players.clear();
    }
    
    console.log("room", this.roomId, "disposed and cleaned up");
  }

  startWaitingTimer() {
    this.waitingInterval = this.clock.setInterval(() => {
      this.state.waitingTime--;
      
      if (this.state.waitingTime <= 0) {
        this.clearWaitingTimer();
        
        // If only 1 player, add AI
        if (this.state.players.size === 1) {
          this.addAIPlayer();
        }
        
        this.startGame();
      }
    }, 1000);
  }

  clearWaitingTimer() {
    if (this.waitingInterval) {
      this.waitingInterval.clear();
      this.waitingInterval = null;
    }
  }

  addAIPlayer() {
    const aiPlayer = new Player();
    aiPlayer.id = "AI";
    aiPlayer.name = "AI Player";
    aiPlayer.score = 0;
    aiPlayer.isAlive = true;
    aiPlayer.isAI = true;
    aiPlayer.linesCleared = 0;
    aiPlayer.grid = new Array(this.gridWidth * this.gridHeight).fill(0);
    
    this.spawnNewPiece(aiPlayer);
    this.state.players.set("AI", aiPlayer);
    
    // Start AI logic
    this.startAI();
  }

  startAI() {
    this.aiInterval = this.clock.setInterval(() => {
      const aiPlayer = this.state.players.get("AI");
      if (!aiPlayer || !aiPlayer.isAlive || this.state.gameEnded) {
        return;
      }

      // Simple AI: random moves
      const action = Math.random();
      if (action < 0.3) {
        this.movePiece(aiPlayer, -1, 0);
      } else if (action < 0.6) {
        this.movePiece(aiPlayer, 1, 0);
      } else if (action < 0.8) {
        this.rotatePiece(aiPlayer);
      } else {
        this.dropPiece(aiPlayer);
      }
    }, 500);
  }

  clearAITimer() {
    if (this.aiInterval) {
      this.aiInterval.clear();
      this.aiInterval = null;
    }
  }

  startGame() {
    this.state.gameStarted = true;
    this.state.remainingTime = gameData.gamePlayTime;
    
    // Initial drop speed (milliseconds)
    this.dropSpeed = 1000; // Start at 1 second
    this.minDropSpeed = 200; // Minimum speed (5 blocks per second)
    
    this.gameInterval = this.clock.setInterval(() => {
      this.state.remainingTime--;
      
      // Increase speed every 30 seconds
      const elapsedTime = gameData.gamePlayTime - this.state.remainingTime;
      if (elapsedTime > 0 && elapsedTime % 30 === 0) {
        // Decrease drop interval by 100ms (increase speed)
        this.dropSpeed = Math.max(this.minDropSpeed, this.dropSpeed - 100);
        console.log(`Speed increased! New drop speed: ${this.dropSpeed}ms`);
        
        // Clear and restart with new speed
        if (this.dropInterval) {
          this.dropInterval.clear();
        }
        this.startDropInterval();
      }
      
      if (this.state.remainingTime <= 0) {
        this.endGameByTime();
      }
    }, 1000);
    
    // Start the drop interval
    this.startDropInterval();
  }

  startDropInterval() {
    this.dropInterval = this.clock.setInterval(() => {
      // Move pieces down automatically
      this.state.players.forEach((player) => {
        if (player.isAlive) {
          this.movePiece(player, 0, 1);
        }
      });
    }, this.dropSpeed);
  }

  clearGameTimer() {
    if (this.gameInterval) {
      this.gameInterval.clear();
      this.gameInterval = null;
    }
    if (this.dropInterval) {
      this.dropInterval.clear();
      this.dropInterval = null;
    }
  }

  handleMove(client, message) {
    const player = this.state.players.get(client.sessionId);
    if (!player || !player.isAlive || !this.state.gameStarted || this.state.gameEnded) {
      return;
    }

    const dx = message.direction === "left" ? -1 : message.direction === "right" ? 1 : 0;
    const dy = message.direction === "down" ? 1 : 0;
    
    this.movePiece(player, dx, dy);
    
    // Award small points for soft drop
    if (dy > 0) {
      player.score += 1;
    }
  }

  handleRotate(client) {
    const player = this.state.players.get(client.sessionId);
    if (!player || !player.isAlive || !this.state.gameStarted || this.state.gameEnded) {
      return;
    }

    this.rotatePiece(player);
  }

  handleDrop(client) {
    const player = this.state.players.get(client.sessionId);
    if (!player || !player.isAlive || !this.state.gameStarted || this.state.gameEnded) {
      return;
    }

    this.dropPiece(player);
  }

  spawnNewPiece(player) {
    player.currentPiece = player.nextPiece || this.getRandomPiece();
    player.nextPiece = this.getRandomPiece();
    player.currentPieceX = Math.floor(this.gridWidth / 2) - 1;
    player.currentPieceY = 0;
    player.currentRotation = 0;

    // Check if game over
    if (this.checkCollision(player, player.currentPieceX, player.currentPieceY)) {
      player.isAlive = false;
      this.checkGameEnd();
    }
  }

  getRandomPiece() {
    return this.pieceTypes[Math.floor(Math.random() * this.pieceTypes.length)];
  }

  movePiece(player, dx, dy) {
    const newX = player.currentPieceX + dx;
    const newY = player.currentPieceY + dy;

    if (!this.checkCollision(player, newX, newY)) {
      player.currentPieceX = newX;
      player.currentPieceY = newY;
    } else if (dy > 0) {
      // Piece landed
      this.lockPiece(player);
      this.clearLines(player);
      this.spawnNewPiece(player);
    }
  }

  rotatePiece(player) {
    const newRotation = (player.currentRotation + 1) % 4;
    
    // Try rotating, check for collision
    const oldRotation = player.currentRotation;
    player.currentRotation = newRotation;
    
    // Check if rotation is valid
    if (this.checkCollision(player, player.currentPieceX, player.currentPieceY)) {
      // Try wall kicks (move piece if rotation would collide)
      const wallKicks = [
        { dx: -1, dy: 0 },  // Try moving left
        { dx: 1, dy: 0 },   // Try moving right
        { dx: -2, dy: 0 },  // Try moving left 2
        { dx: 2, dy: 0 },   // Try moving right 2
        { dx: 0, dy: -1 }   // Try moving up
      ];
      
      let rotationSuccessful = false;
      for (const kick of wallKicks) {
        if (!this.checkCollision(player, player.currentPieceX + kick.dx, player.currentPieceY + kick.dy)) {
          player.currentPieceX += kick.dx;
          player.currentPieceY += kick.dy;
          rotationSuccessful = true;
          break;
        }
      }
      
      if (!rotationSuccessful) {
        // Revert rotation if no valid position found
        player.currentRotation = oldRotation;
      }
    }
  }

  getRotatedPiece(pieceName, rotation) {
    const basePiece = this.tetrominoes[pieceName];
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

  dropPiece(player) {
    while (!this.checkCollision(player, player.currentPieceX, player.currentPieceY + 1)) {
      player.currentPieceY++;
    }
    this.lockPiece(player);
    this.clearLines(player);
    this.spawnNewPiece(player);
  }

  checkCollision(player, x, y) {
    const piece = this.getRotatedPiece(player.currentPiece, player.currentRotation);
    if (!piece) return false;

    for (let row = 0; row < piece.length; row++) {
      for (let col = 0; col < piece[row].length; col++) {
        if (piece[row][col]) {
          const newX = x + col;
          const newY = y + row;

          if (newX < 0 || newX >= this.gridWidth || newY >= this.gridHeight) {
            return true;
          }

          if (newY >= 0) {
            const gridIndex = newY * this.gridWidth + newX;
            if (player.grid[gridIndex] !== 0) {
              return true;
            }
          }
        }
      }
    }

    return false;
  }

  lockPiece(player) {
    const piece = this.getRotatedPiece(player.currentPiece, player.currentRotation);
    if (!piece) return;

    const pieceIndex = this.pieceTypes.indexOf(player.currentPiece) + 1;

    for (let row = 0; row < piece.length; row++) {
      for (let col = 0; col < piece[row].length; col++) {
        if (piece[row][col]) {
          const x = player.currentPieceX + col;
          const y = player.currentPieceY + row;

          if (y >= 0 && y < this.gridHeight && x >= 0 && x < this.gridWidth) {
            const gridIndex = y * this.gridWidth + x;
            player.grid[gridIndex] = pieceIndex;
          }
        }
      }
    }
  }

  clearLines(player) {
    let linesCleared = 0;

    for (let y = this.gridHeight - 1; y >= 0; y--) {
      let lineFull = true;

      for (let x = 0; x < this.gridWidth; x++) {
        const gridIndex = y * this.gridWidth + x;
        if (player.grid[gridIndex] === 0) {
          lineFull = false;
          break;
        }
      }

      if (lineFull) {
        linesCleared++;
        
        // Remove the line and shift down
        for (let removeY = y; removeY > 0; removeY--) {
          for (let x = 0; x < this.gridWidth; x++) {
            const currentIndex = removeY * this.gridWidth + x;
            const aboveIndex = (removeY - 1) * this.gridWidth + x;
            player.grid[currentIndex] = player.grid[aboveIndex];
          }
        }

        // Clear top line
        for (let x = 0; x < this.gridWidth; x++) {
          player.grid[x] = 0;
        }

        y++; // Check this line again
      }
    }

    if (linesCleared > 0) {
      player.linesCleared += linesCleared;
      player.score += linesCleared * 100 * linesCleared; // More lines = more points
    }
  }

  checkGameEnd() {
    const alivePlayers = Array.from(this.state.players.values()).filter(p => p.isAlive);
    
    if (alivePlayers.length <= 1) {
      this.endGame(alivePlayers[0]);
    }
  }

  endGameByTime() {
    let winner = null;
    let maxScore = -1;

    this.state.players.forEach((player) => {
      if (player.score > maxScore) {
        maxScore = player.score;
        winner = player;
      }
    });

    this.endGame(winner);
  }

  endGame(winner) {
    this.state.gameEnded = true;
    this.state.winner = winner ? winner.name : "Draw";
    this.clearGameTimer();
    this.clearAITimer();
    
    console.log("Game ended. Winner:", this.state.winner);
  }
}

module.exports = TetrisRoom;
