const express = require("express");
const { createServer } = require("http");
const { Server } = require("colyseus");
const { monitor } = require("@colyseus/monitor");
const cors = require("cors");
const TetrisRoom = require("./TetrisRoom");

const port = process.env.PORT || 2567;
const app = express();

app.use(cors());
app.use(express.json());

const server = createServer(app);
const gameServer = new Server({
  server,
});

// Register Tetris room
gameServer.define("tetris", TetrisRoom);

// Register monitor AFTER registering your room handlers
app.use("/colyseus", monitor());

gameServer.listen(port);
console.log(`Listening on ws://localhost:${port}`);
