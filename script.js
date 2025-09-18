class SoccerGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.keys = {};
        this.gameRunning = true;
        this.gamePaused = false;
        
        // Game objects
        this.player1 = {
            x: 100,
            y: 300,
            vx: 0,
            vy: 0,
            radius: 25,
            color: '#ff4444',
            number: '1'
        };
        
        this.player2 = {
            x: 700,
            y: 300,
            vx: 0,
            vy: 0,
            radius: 25,
            color: '#ffffff',
            number: '2'
        };
        
        this.ball = {
            x: 400,
            y: 300,
            vx: 0,
            vy: 0,
            radius: 12,
            color: '#ffdd44'
        };
        
        this.scores = { player1: 0, player2: 0 };
        this.gameSpeed = 0.98; // Friction
        this.kickPower = 15;
        this.playerSpeed = 8;
        
        // Timer system
        this.gameTime = 30; // 30 seconds
        this.maxGameTime = 30;
        this.gameStarted = false;
        this.gameEnded = false;
        this.timerInterval = null;
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.loadLeaderboard();
        this.gameLoop();
    }
    
    setupEventListeners() {
        document.addEventListener('keydown', (e) => {
            // Prevent default behavior for arrow keys to stop page scrolling
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
                e.preventDefault();
            }
            this.keys[e.key.toLowerCase()] = true;
            
            // Start game on first key press
            if (!this.gameStarted && !this.gameEnded) {
                this.startGame();
            }
        });
        
        document.addEventListener('keyup', (e) => {
            // Prevent default behavior for arrow keys
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
                e.preventDefault();
            }
            this.keys[e.key.toLowerCase()] = false;
        });
        
        document.getElementById('restart-game').addEventListener('click', () => {
            this.resetGame();
        });
        
        document.getElementById('pause-game').addEventListener('click', () => {
            if (!this.gameEnded) {
                this.gamePaused = !this.gamePaused;
                if (this.gamePaused) {
                    this.pauseTimer();
                } else {
                    this.resumeTimer();
                }
            }
        });
        
        document.getElementById('reset-leaderboard').addEventListener('click', () => {
            this.resetLeaderboard();
        });
    }
    
    startGame() {
        this.gameStarted = true;
        this.gameEnded = false;
        this.startTimer();
    }
    
    startTimer() {
        this.updateTimerDisplay();
        this.timerInterval = setInterval(() => {
            if (!this.gamePaused && !this.gameEnded) {
                this.gameTime--;
                this.updateTimerDisplay();
                
                if (this.gameTime <= 0) {
                    this.endGame();
                }
            }
        }, 1000);
    }
    
    pauseTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }
    
    resumeTimer() {
        if (!this.timerInterval && !this.gameEnded) {
            this.startTimer();
        }
    }
    
    updateTimerDisplay() {
        const timerElement = document.getElementById('game-timer');
        const timerContainer = document.querySelector('.timer');
        
        timerElement.textContent = this.gameTime;
        
        // Add warning effect when time is running low
        if (this.gameTime <= 10) {
            timerContainer.classList.add('timer-warning');
        } else {
            timerContainer.classList.remove('timer-warning');
        }
    }
    
    endGame() {
        this.gameEnded = true;
        this.pauseTimer();
        
        let winner;
        if (this.scores.player1 > this.scores.player2) {
            winner = 'Player 1';
        } else if (this.scores.player2 > this.scores.player1) {
            winner = 'Player 2';
        } else {
            winner = 'Draw';
        }
        
        const maxScore = Math.max(this.scores.player1, this.scores.player2);
        if (winner !== 'Draw') {
            this.saveToLeaderboard(winner, maxScore);
        }
        
        this.showGameEndAnnouncement(winner);
        
        // Auto restart after 5 seconds
        setTimeout(() => {
            this.resetGame();
        }, 5000);
    }
    
    showGameEndAnnouncement(result) {
        const announcement = document.createElement('div');
        announcement.className = 'winner-announcement';
        
        if (result === 'Draw') {
            announcement.innerHTML = `⚽ Waktu Habis! Seri! ⚽<br><small>Game akan restart dalam 5 detik</small>`;
        } else {
            announcement.innerHTML = `🏆 Waktu Habis! ${result} Menang! 🏆<br><small>Game akan restart dalam 5 detik</small>`;
        }
        
        document.body.appendChild(announcement);
        
        setTimeout(() => {
            if (document.body.contains(announcement)) {
                document.body.removeChild(announcement);
            }
        }, 5000);
    }
    
    handleInput() {
        if (this.gamePaused || this.gameEnded) return;
        
        // Player 1 controls (WASD)
        if (this.keys['w']) this.player1.vy = -this.playerSpeed;
        if (this.keys['s']) this.player1.vy = this.playerSpeed;
        if (this.keys['a']) this.player1.vx = -this.playerSpeed;
        if (this.keys['d']) this.player1.vx = this.playerSpeed;
        
        // Player 2 controls (Arrow keys)
        if (this.keys['arrowup']) this.player2.vy = -this.playerSpeed;
        if (this.keys['arrowdown']) this.player2.vy = this.playerSpeed;
        if (this.keys['arrowleft']) this.player2.vx = -this.playerSpeed;
        if (this.keys['arrowright']) this.player2.vx = this.playerSpeed;
        
        // Kick ball (Space for Player 1, Shift for Player 2)
        if (this.keys[' ']) {
            this.kickBall(this.player1);
        }
        if (this.keys['shift']) {
            this.kickBall(this.player2);
        }
        
        // Apply friction to players
        this.player1.vx *= 0.8;
        this.player1.vy *= 0.8;
        this.player2.vx *= 0.8;
        this.player2.vy *= 0.8;
    }
    
    kickBall(player) {
        const dx = this.ball.x - player.x;
        const dy = this.ball.y - player.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < player.radius + this.ball.radius + 10) {
            const angle = Math.atan2(dy, dx);
            this.ball.vx += Math.cos(angle) * this.kickPower;
            this.ball.vy += Math.sin(angle) * this.kickPower;
        }
    }
    
    updatePositions() {
        if (this.gamePaused || this.gameEnded) return;
        
        // Update player positions
        this.player1.x += this.player1.vx;
        this.player1.y += this.player1.vy;
        this.player2.x += this.player2.vx;
        this.player2.y += this.player2.vy;
        
        // Update ball position
        this.ball.x += this.ball.vx;
        this.ball.y += this.ball.vy;
        
        // Apply friction to ball
        this.ball.vx *= this.gameSpeed;
        this.ball.vy *= this.gameSpeed;
        
        // Boundary collisions for players
        this.handlePlayerBoundaries();
        
        // Ball collisions
        this.handleBallCollisions();
        
        // Player-ball collisions
        this.handlePlayerBallCollisions();
        
        // Check for goals
        this.checkGoals();
    }
    
    handlePlayerBoundaries() {
        // Player 1 boundaries
        if (this.player1.x < this.player1.radius) {
            this.player1.x = this.player1.radius;
            this.player1.vx = 0;
        }
        if (this.player1.x > this.canvas.width - this.player1.radius) {
            this.player1.x = this.canvas.width - this.player1.radius;
            this.player1.vx = 0;
        }
        if (this.player1.y < this.player1.radius) {
            this.player1.y = this.player1.radius;
            this.player1.vy = 0;
        }
        if (this.player1.y > this.canvas.height - this.player1.radius) {
            this.player1.y = this.canvas.height - this.player1.radius;
            this.player1.vy = 0;
        }
        
        // Player 2 boundaries
        if (this.player2.x < this.player2.radius) {
            this.player2.x = this.player2.radius;
            this.player2.vx = 0;
        }
        if (this.player2.x > this.canvas.width - this.player2.radius) {
            this.player2.x = this.canvas.width - this.player2.radius;
            this.player2.vx = 0;
        }
        if (this.player2.y < this.player2.radius) {
            this.player2.y = this.player2.radius;
            this.player2.vy = 0;
        }
        if (this.player2.y > this.canvas.height - this.player2.radius) {
            this.player2.y = this.canvas.height - this.player2.radius;
            this.player2.vy = 0;
        }
    }
    
    handleBallCollisions() {
        // Ball boundary collisions
        if (this.ball.x < this.ball.radius || this.ball.x > this.canvas.width - this.ball.radius) {
            this.ball.vx *= -0.8;
            this.ball.x = this.ball.x < this.ball.radius ? this.ball.radius : this.canvas.width - this.ball.radius;
        }
        if (this.ball.y < this.ball.radius || this.ball.y > this.canvas.height - this.ball.radius) {
            this.ball.vy *= -0.8;
            this.ball.y = this.ball.y < this.ball.radius ? this.ball.radius : this.canvas.height - this.ball.radius;
        }
    }
    
    handlePlayerBallCollisions() {
        // Player 1 - Ball collision
        const dx1 = this.ball.x - this.player1.x;
        const dy1 = this.ball.y - this.player1.y;
        const distance1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);
        
        if (distance1 < this.player1.radius + this.ball.radius) {
            const angle = Math.atan2(dy1, dx1);
            const targetX = this.player1.x + Math.cos(angle) * (this.player1.radius + this.ball.radius);
            const targetY = this.player1.y + Math.sin(angle) * (this.player1.radius + this.ball.radius);
            
            this.ball.x = targetX;
            this.ball.y = targetY;
            
            this.ball.vx += Math.cos(angle) * 3;
            this.ball.vy += Math.sin(angle) * 3;
        }
        
        // Player 2 - Ball collision
        const dx2 = this.ball.x - this.player2.x;
        const dy2 = this.ball.y - this.player2.y;
        const distance2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
        
        if (distance2 < this.player2.radius + this.ball.radius) {
            const angle = Math.atan2(dy2, dx2);
            const targetX = this.player2.x + Math.cos(angle) * (this.player2.radius + this.ball.radius);
            const targetY = this.player2.y + Math.sin(angle) * (this.player2.radius + this.ball.radius);
            
            this.ball.x = targetX;
            this.ball.y = targetY;
            
            this.ball.vx += Math.cos(angle) * 3;
            this.ball.vy += Math.sin(angle) * 3;
        }
    }
    
    checkGoals() {
        if (this.gameEnded) return;
        
        const goalWidth = 100;
        const goalY = this.canvas.height / 2;
        
        // Left goal (Player 2 scores)
        if (this.ball.x < 30 && Math.abs(this.ball.y - goalY) < goalWidth) {
            this.scores.player2++;
            this.updateScore();
            this.resetBallPosition();
            this.showGoalMessage('Player 2');
        }
        
        // Right goal (Player 1 scores)
        if (this.ball.x > this.canvas.width - 30 && Math.abs(this.ball.y - goalY) < goalWidth) {
            this.scores.player1++;
            this.updateScore();
            this.resetBallPosition();
            this.showGoalMessage('Player 1');
        }
    }
    
    showGoalMessage(scorer) {
        const message = document.createElement('div');
        message.className = 'winner-announcement';
        message.style.fontSize = '1.5em';
        message.innerHTML = `⚽ GOL! ${scorer}! ⚽`;
        document.body.appendChild(message);
        
        setTimeout(() => {
            if (document.body.contains(message)) {
                document.body.removeChild(message);
            }
        }, 2000);
    }
    
    checkWinner() {
        // Removed automatic winner checking by score
        // Game now only ends when time runs out
    }
    
    showWinnerAnnouncement(winner) {
        const announcement = document.createElement('div');
        announcement.className = 'winner-announcement';
        announcement.innerHTML = `🏆 ${winner} Menang! 🏆`;
        document.body.appendChild(announcement);
        
        setTimeout(() => {
            document.body.removeChild(announcement);
        }, 3000);
    }
    
    resetBallPosition() {
        this.ball.x = this.canvas.width / 2;
        this.ball.y = this.canvas.height / 2;
        this.ball.vx = 0;
        this.ball.vy = 0;
    }
    
    resetGame() {
        // Stop timer
        this.pauseTimer();
        
        // Reset game state
        this.scores = { player1: 0, player2: 0 };
        this.gameTime = this.maxGameTime;
        this.gameStarted = false;
        this.gameEnded = false;
        this.gamePaused = false;
        
        // Update displays
        this.updateScore();
        this.updateTimerDisplay();
        
        // Reset positions
        this.resetBallPosition();
        
        this.player1.x = 100;
        this.player1.y = 300;
        this.player1.vx = 0;
        this.player1.vy = 0;
        
        this.player2.x = 700;
        this.player2.y = 300;
        this.player2.vx = 0;
        this.player2.vy = 0;
        
        // Remove timer warning class
        document.querySelector('.timer').classList.remove('timer-warning');
    }
    
    updateScore() {
        document.getElementById('player1-score').textContent = this.scores.player1;
        document.getElementById('player2-score').textContent = this.scores.player2;
    }
    
    saveToLeaderboard(winner, score) {
        let leaderboard = JSON.parse(localStorage.getItem('soccerLeaderboard')) || [];
        const entry = {
            winner: winner,
            score: score,
            date: new Date().toLocaleDateString('id-ID')
        };
        
        leaderboard.push(entry);
        leaderboard.sort((a, b) => b.score - a.score);
        leaderboard = leaderboard.slice(0, 10); // Keep top 10
        
        localStorage.setItem('soccerLeaderboard', JSON.stringify(leaderboard));
        this.displayLeaderboard();
    }
    
    loadLeaderboard() {
        this.displayLeaderboard();
    }
    
    displayLeaderboard() {
        const leaderboard = JSON.parse(localStorage.getItem('soccerLeaderboard')) || [];
        const listElement = document.getElementById('leaderboard-list');
        
        if (leaderboard.length === 0) {
            listElement.innerHTML = '<div>Belum ada data</div>';
            return;
        }
        
        listElement.innerHTML = leaderboard.map((entry, index) => `
            <div class="leaderboard-entry">
                <span>#${index + 1} ${entry.winner}</span>
                <span>Score: ${entry.score} - ${entry.date}</span>
            </div>
        `).join('');
    }
    
    resetLeaderboard() {
        localStorage.removeItem('soccerLeaderboard');
        this.displayLeaderboard();
    }
    
    drawField() {
        // Field background
        this.ctx.fillStyle = '#2d5a3d';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Field lines
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 3;
        
        // Center line
        this.ctx.beginPath();
        this.ctx.moveTo(this.canvas.width / 2, 0);
        this.ctx.lineTo(this.canvas.width / 2, this.canvas.height);
        this.ctx.stroke();
        
        // Center circle
        this.ctx.beginPath();
        this.ctx.arc(this.canvas.width / 2, this.canvas.height / 2, 80, 0, Math.PI * 2);
        this.ctx.stroke();
        
        // Goals
        const goalWidth = 100;
        const goalHeight = 20;
        const goalY = this.canvas.height / 2 - goalWidth / 2;
        
        // Left goal
        this.ctx.fillStyle = '#444';
        this.ctx.fillRect(0, goalY, goalHeight, goalWidth);
        this.ctx.strokeRect(0, goalY, goalHeight, goalWidth);
        
        // Right goal
        this.ctx.fillRect(this.canvas.width - goalHeight, goalY, goalHeight, goalWidth);
        this.ctx.strokeRect(this.canvas.width - goalHeight, goalY, goalHeight, goalWidth);
        
        // Draw Indonesian flags in corners
        this.drawIndonesianFlag(20, 20, 60, 40);
        this.drawIndonesianFlag(this.canvas.width - 80, 20, 60, 40);
        this.drawIndonesianFlag(20, this.canvas.height - 60, 60, 40);
        this.drawIndonesianFlag(this.canvas.width - 80, this.canvas.height - 60, 60, 40);
    }
    
    drawIndonesianFlag(x, y, width, height) {
        // Red part
        this.ctx.fillStyle = '#ff0000';
        this.ctx.fillRect(x, y, width, height / 2);
        
        // White part
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(x, y + height / 2, width, height / 2);
        
        // Border
        this.ctx.strokeStyle = '#000';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(x, y, width, height);
    }
    
    drawPlayers() {
        // Player 1
        this.ctx.fillStyle = this.player1.color;
        this.ctx.beginPath();
        this.ctx.arc(this.player1.x, this.player1.y, this.player1.radius, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Player 1 number
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 20px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(this.player1.number, this.player1.x, this.player1.y + 7);
        
        // Player 2
        this.ctx.fillStyle = this.player2.color;
        this.ctx.beginPath();
        this.ctx.arc(this.player2.x, this.player2.y, this.player2.radius, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Player 2 number
        this.ctx.fillStyle = '#000000';
        this.ctx.font = 'bold 20px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(this.player2.number, this.player2.x, this.player2.y + 7);
        
        // Player borders
        this.ctx.strokeStyle = '#000';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.arc(this.player1.x, this.player1.y, this.player1.radius, 0, Math.PI * 2);
        this.ctx.stroke();
        
        this.ctx.beginPath();
        this.ctx.arc(this.player2.x, this.player2.y, this.player2.radius, 0, Math.PI * 2);
        this.ctx.stroke();
    }
    
    drawBall() {
        this.ctx.fillStyle = this.ball.color;
        this.ctx.beginPath();
        this.ctx.arc(this.ball.x, this.ball.y, this.ball.radius, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Ball border
        this.ctx.strokeStyle = '#000';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        
        // Ball pattern
        this.ctx.strokeStyle = '#000';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.moveTo(this.ball.x - this.ball.radius, this.ball.y);
        this.ctx.lineTo(this.ball.x + this.ball.radius, this.ball.y);
        this.ctx.moveTo(this.ball.x, this.ball.y - this.ball.radius);
        this.ctx.lineTo(this.ball.x, this.ball.y + this.ball.radius);
        this.ctx.stroke();
    }
    
    render() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.drawField();
        this.drawPlayers();
        this.drawBall();
        
        if (this.gamePaused) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = 'bold 48px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('PAUSED', this.canvas.width / 2, this.canvas.height / 2);
        }
        
        if (!this.gameStarted && !this.gameEnded) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            this.ctx.fillStyle = '#ffffff';
            this.ctx.font = 'bold 32px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('Tekan tombol apapun untuk mulai!', this.canvas.width / 2, this.canvas.height / 2);
            this.ctx.font = '16px Arial';
            this.ctx.fillText('Game akan berlangsung selama 30 detik', this.canvas.width / 2, this.canvas.height / 2 + 40);
        }
    }
    
    gameLoop() {
        if (this.gameRunning) {
            this.handleInput();
            this.updatePositions();
            this.render();
            requestAnimationFrame(() => this.gameLoop());
        }
    }
}

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new SoccerGame();
});
const audio = document.getElementById('bg');
    audio.volume = 0.5;

    // Coba autoplay segera
    audio.play().then(() => {
      console.log('Autoplay berhasil');
    }).catch(err => {
      console.log('Autoplay diblokir, akan menunggu interaksi:', err);

      // Fungsi untuk memulai audio setelah interaksi user
      const startOnFirstInteraction = () => {
        audio.play().then(() => {
          console.log('Dimulai setelah interaksi pengguna');
        }).catch(err2 => {
          console.log('Masih gagal play:', err2);
        });
        window.removeEventListener('click', startOnFirstInteraction);
        window.removeEventListener('keydown', startOnFirstInteraction);
        window.removeEventListener('touchstart', startOnFirstInteraction);
      };

      // Dengarkan beberapa event interaksi umum
      window.addEventListener('click', startOnFirstInteraction, { once: true });
      window.addEventListener('keydown', startOnFirstInteraction, { once: true });
      window.addEventListener('touchstart', startOnFirstInteraction, { once: true });
    });