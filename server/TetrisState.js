const { Schema, type, MapSchema, ArraySchema } = require('@colyseus/schema');

class Player extends Schema {
  constructor() {
    super();
    this.id = "";
    this.name = "";
    this.score = 0;
    this.grid = new ArraySchema();
    this.currentPiece = null;
    this.currentPieceX = 0;
    this.currentPieceY = 0;
    this.currentRotation = 0;
    this.nextPiece = null;
    this.isAlive = true;
    this.isAI = false;
    this.linesCleared = 0;
  }
}

type("string")(Player.prototype, "id");
type("string")(Player.prototype, "name");
type("number")(Player.prototype, "score");
type(["number"])(Player.prototype, "grid");
type("string")(Player.prototype, "currentPiece");
type("number")(Player.prototype, "currentPieceX");
type("number")(Player.prototype, "currentPieceY");
type("number")(Player.prototype, "currentRotation");
type("string")(Player.prototype, "nextPiece");
type("boolean")(Player.prototype, "isAlive");
type("boolean")(Player.prototype, "isAI");
type("number")(Player.prototype, "linesCleared");

class TetrisState extends Schema {
  constructor() {
    super();
    this.players = new MapSchema();
    this.gameStarted = false;
    this.gameEnded = false;
    this.winner = "";
    this.remainingTime = 0;
    this.waitingTime = 0;
  }
}

type({ map: Player })(TetrisState.prototype, "players");
type("boolean")(TetrisState.prototype, "gameStarted");
type("boolean")(TetrisState.prototype, "gameEnded");
type("string")(TetrisState.prototype, "winner");
type("number")(TetrisState.prototype, "remainingTime");
type("number")(TetrisState.prototype, "waitingTime");

module.exports = { TetrisState, Player };
