# Tetris Game
Tetris game play online built with Colyseus and HTML5

## Play Demo 
- https://tetris-game.onrender.com

## 🌟 Features
- **Game Modes**: 
  - Auto Join existing games and wait for other player to join in 30 seconds, if no one join , game will be start and play will ai player
- **Interactive Tutorial**: Built-in "How to Play" guide
- **Real-time Gameplay**: 
  - Like normal tetris compete with another player or ai
  - Player will win, when other player died (puzzle reach top frame)
- **Responsive Design**: Works on desktop and mobile devices

## 🌟 Technology Stack

### Frontend
- **✅ PhaserJS**: Interactive gameplay with graphics and animations
- **Colyseus.js**: Real-time multiplayer client for seamless networking
- **HTML5/CSS3**: Responsive design with modern UI/UX
- **JavaScript (ES6+)**: Modern vanilla JavaScript with async/await

### Backend  
- **Colyseus**: Authoritative multiplayer game server
- **Node.js**: Server runtime environment
- **Express**: Web server framework
- **@colyseus/schema**: State synchronization

### Data Management
- **JSON Configuration**: Character data and game settings
- **Real-time State**: Synchronized game state across all clients

## 🚀 Quick Start

### Prerequisites
- Node.js (v14+ recommended)
- npm or yarn

### Installation

1. **Clone or download the repository**
2. **Run the installation script:**
   ```bash
   # On Windows
   install.bat
   
   # On Mac/Linux
   chmod +x install.sh && ./install.sh
   ```

### Running the Game

1. **Start the server:**
   ```bash
   # On Windows
   start-server.bat
   
   # On Mac/Linux  
   cd server && npm start
   ```

2. **Start the client (in a new terminal):**
   ```bash
   # On Windows
   start-client.bat
   
   # On Mac/Linux
   cd client && npm start
   ```

3. **Open your browser and go to:**
   ```
   http://localhost:3000
   ```
4. **Change server url, If want to use your own server**
   ```
   from
   // const currentHostname = location.hostname;
   // const url = `ws://${currentHostname}:2567`;        
   const url = `https://tetris-serv.onrender.com`;
   to
   const currentHostname = location.hostname;
   const url = `ws://${currentHostname}:2567`;        
   // const url = `https://tetris-serv.onrender.com`;
   ```
## 🎮 How to Play

### Game Setup
1. Auto join room and wating other player for 30 seconds. If no anyone join room, game will be start with ai player

### Gameplay
- Player will win, when other player died (puzzle reach top frame).
- If nobody died, and time is up, player who has higher score will win
- Game settings are configurable via `server/game_data.json`:
  - `lobbyWaitingTime`: Time to wait for players (default: 30 seconds)
  - `gamePlayTime`: Game duration (default: 180 seconds / 3 minutes)

### Multiplayer Features
- auto join room within 30 seconds
- Real-time synchronization of all game actions

## 🎯 Game Rules
1. **Objective**: Player must survive until time up for win, Giant (Chaser) must cacth all player before time up for win.
2. **Action**: move using direction button
3. **Turn Order**: Players alternate turns automatically  
4. **Winning**: Player must survive until time up for win, Giant (Chaser) must cacth all player before time up for win.

## 📝 License

MIT License - Feel free to modify and distribute!
