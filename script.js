// Brick Breaker Game - Version 1.0 (Base)
// Par Nilay112

// ==================== CONSTANTES ====================
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;

// Couleurs
const COLORS = {
    background: '#0f0f1a',
    paddle: '#48dbfb',
    ball: '#feca57',
    brick: {
        normal: '#ff6b6b',
        row1: '#ff6b6b',
        row2: '#ff9ff3',
        row3: '#48dbfb',
        row4: '#feca57',
        row5: '#00d2d3'
    },
    text: '#ffffff',
    border: '#48dbfb'
};

// ==================== VARIABLES GLOBALES ====================
let canvas, ctx;
let gameRunning = false;
let gameOver = false;
let levelComplete = false;

// Objets du jeu
let paddle;
let ball;
let bricks = [];

// État du jeu
let score = 0;
let lives = 3;
let currentLevel = 1;

// Contrôles
let rightPressed = false;
let leftPressed = false;
let mouseX = 0;

// ==================== CLASSES ====================

class Paddle {
    constructor(width = 100, height = 15) {
        this.width = width;
        this.height = height;
        this.x = (CANVAS_WIDTH - this.width) / 2;
        this.y = CANVAS_HEIGHT - this.height - 20;
        this.speed = 8;
        this.color = COLORS.paddle;
    }
    
    draw() {
        ctx.beginPath();
        ctx.rect(this.x, this.y, this.width, this.height);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.closePath();
        
        // Ajouter une bordure
        ctx.strokeStyle = COLORS.border;
        ctx.lineWidth = 2;
        ctx.strokeRect(this.x, this.y, this.width, this.height);
    }
    
    move(direction) {
        if (direction === 'left' && this.x > 0) {
            this.x -= this.speed;
        } else if (direction === 'right' && this.x < CANVAS_WIDTH - this.width) {
            this.x += this.speed;
        }
    }
    
    moveTo(x) {
        // Limiter la position de la raquette
        this.x = Math.max(0, Math.min(x - this.width / 2, CANVAS_WIDTH - this.width));
    }
}

class Ball {
    constructor(radius = 10) {
        this.radius = radius;
        this.reset();
        this.color = COLORS.ball;
        this.speed = 5;
    }
    
    reset() {
        this.x = CANVAS_WIDTH / 2;
        this.y = CANVAS_HEIGHT - 30;
        this.dx = this.speed;
        this.dy = -this.speed;
    }
    
    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.closePath();
        
        // Ajouter un effet de lueur
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius * 1.5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(254, 202, 87, 0.3)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.closePath();
    }
    
    move() {
        this.x += this.dx;
        this.y += this.dy;
    }
    
    checkWallCollision() {
        // Collision avec les murs gauche et droit
        if (this.x + this.radius > CANVAS_WIDTH || this.x - this.radius < 0) {
            this.dx = -this.dx;
        }
        
        // Collision avec le plafond
        if (this.y - this.radius < 0) {
            this.dy = -this.dy;
        }
        
        // Collision avec le sol (perte de vie)
        if (this.y + this.radius > CANVAS_HEIGHT) {
            return true; // La balle est sortie
        }
        
        return false;
    }
    
    checkPaddleCollision(paddle) {
        if (
            this.x > paddle.x &&
            this.x < paddle.x + paddle.width &&
            this.y + this.radius > paddle.y &&
            this.y - this.radius < paddle.y + paddle.height
        ) {
            // Calculer l'angle de rebond en fonction de l'endroit où la balle touche la raquette
            const hitPosition = (this.x - paddle.x) / paddle.width;
            const angle = hitPosition * Math.PI * 0.8 - Math.PI * 0.4;
            
            // Changer la direction de la balle
            this.dx = Math.cos(angle) * this.speed;
            this.dy = -Math.abs(Math.sin(angle) * this.speed);
            
            return true;
        }
        return false;
    }
    
    checkBrickCollision(brick) {
        if (
            this.x + this.radius > brick.x &&
            this.x - this.radius < brick.x + brick.width &&
            this.y + this.radius > brick.y &&
            this.y - this.radius < brick.y + brick.height
        ) {
            // Déterminer de quel côté la collision a lieu
            const dx = Math.min(
                Math.abs(this.x - brick.x),
                Math.abs(this.x - (brick.x + brick.width))
            );
            const dy = Math.min(
                Math.abs(this.y - brick.y),
                Math.abs(this.y - (brick.y + brick.height))
            );
            
            if (dx < dy) {
                // Collision horizontale
                this.dx = -this.dx;
            } else {
                // Collision verticale
                this.dy = -this.dy;
            }
            
            return true;
        }
        return false;
    }
}

class Brick {
    constructor(x, y, width = 75, height = 20, color = COLORS.brick.normal) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.color = color;
        this.active = true;
    }
    
    draw() {
        if (!this.active) return;
        
        ctx.beginPath();
        ctx.rect(this.x, this.y, this.width, this.height);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.closePath();
        
        // Ajouter une bordure
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(this.x, this.y, this.width, this.height);
    }
}

// ==================== INITIALISATION ====================

function initCanvas() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    
    // S'assurer que le canvas a les bonnes dimensions
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;
}

function initGameObjects() {
    paddle = new Paddle();
    ball = new Ball();
    createBricks();
}

function createBricks() {
    bricks = [];
    
    const brickWidth = 75;
    const brickHeight = 20;
    const rows = 5;
    const cols = Math.floor(CANVAS_WIDTH / brickWidth);
    
    const brickColors = [
        COLORS.brick.row1,
        COLORS.brick.row2,
        COLORS.brick.row3,
        COLORS.brick.row4,
        COLORS.brick.row5
    ];
    
    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
            const x = col * brickWidth;
            const y = row * brickHeight + 50;
            const color = brickColors[row % brickColors.length];
            
            bricks.push(new Brick(x, y, brickWidth, brickHeight, color));
        }
    }
}

function initEventListeners() {
    // Clavier
    document.addEventListener('keydown', keyDownHandler);
    document.addEventListener('keyup', keyUpHandler);
    
    // Souris
    canvas.addEventListener('mousemove', mouseMoveHandler);
    
    // Boutons
    document.getElementById('startButton').addEventListener('click', startGame);
    document.getElementById('resetButton').addEventListener('click', resetGame);
    document.getElementById('restartButton').addEventListener('click', resetGame);
    document.getElementById('nextLevelButton').addEventListener('click', nextLevel);
}

function keyDownHandler(e) {
    if (e.key === 'Right' || e.key === 'ArrowRight') {
        rightPressed = true;
    } else if (e.key === 'Left' || e.key === 'ArrowLeft') {
        leftPressed = true;
    }
}

function keyUpHandler(e) {
    if (e.key === 'Right' || e.key === 'ArrowRight') {
        rightPressed = false;
    } else if (e.key === 'Left' || e.key === 'ArrowLeft') {
        leftPressed = false;
    }
}

function mouseMoveHandler(e) {
    const rect = canvas.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
}

// ==================== LOGIQUE DU JEU ====================

function startGame() {
    if (gameRunning) return;
    
    gameRunning = true;
    gameOver = false;
    levelComplete = false;
    
    // Masquer les écrans de fin
    document.getElementById('gameOver').classList.add('hidden');
    document.getElementById('levelComplete').classList.add('hidden');
    
    // Réinitialiser la balle
    ball.reset();
    
    // Lancer la boucle de jeu
    gameLoop();
}

function resetGame() {
    gameRunning = false;
    gameOver = false;
    levelComplete = false;
    
    score = 0;
    lives = 3;
    currentLevel = 1;
    
    updateScoreDisplay();
    updateLivesDisplay();
    
    // Masquer les écrans de fin
    document.getElementById('gameOver').classList.add('hidden');
    document.getElementById('levelComplete').classList.add('hidden');
    
    // Réinitialiser les objets
    initGameObjects();
    drawGame();
}

function nextLevel() {
    currentLevel++;
    gameRunning = false;
    levelComplete = false;
    
    document.getElementById('levelComplete').classList.add('hidden');
    
    // Créer de nouvelles briques pour le niveau suivant
    createBricks();
    ball.reset();
    
    // Augmenter légèrement la vitesse de la balle
    ball.speed += 0.5;
    
    drawGame();
}

function checkLevelComplete() {
    return bricks.every(brick => !brick.active);
}

function checkGameOver() {
    return lives <= 0;
}

function updateScoreDisplay() {
    document.getElementById('score').textContent = score;
    document.getElementById('finalScore').textContent = score;
    document.getElementById('levelScore').textContent = score;
}

function updateLivesDisplay() {
    document.getElementById('lives').textContent = lives;
}

function handleBallOut() {
    lives--;
    updateLivesDisplay();
    
    if (checkGameOver()) {
        gameOver = true;
        gameRunning = false;
        document.getElementById('gameOver').classList.remove('hidden');
    } else {
        // Réinitialiser la balle
        ball.reset();
    }
}

function handleBrickHit(brickIndex) {
    bricks[brickIndex].active = false;
    score += 10 * currentLevel; // Plus de points pour les niveaux supérieurs
    updateScoreDisplay();
    
    // Vérifier si le niveau est terminé
    if (checkLevelComplete()) {
        levelComplete = true;
        gameRunning = false;
        document.getElementById('levelComplete').classList.remove('hidden');
    }
}

// ==================== BOUCLE DE JEU ====================

function gameLoop() {
    if (!gameRunning) return;
    
    // Effacer le canvas
    clearCanvas();
    
    // Déplacer la raquette
    if (rightPressed) {
        paddle.move('right');
    } else if (leftPressed) {
        paddle.move('left');
    } else if (mouseX > 0) {
        paddle.moveTo(mouseX);
    }
    
    // Déplacer la balle
    ball.move();
    
    // Vérifier les collisions
    if (ball.checkWallCollision()) {
        handleBallOut();
        return;
    }
    
    ball.checkPaddleCollision(paddle);
    
    // Vérifier les collisions avec les briques
    for (let i = 0; i < bricks.length; i++) {
        if (bricks[i].active && ball.checkBrickCollision(bricks[i])) {
            handleBrickHit(i);
        }
    }
    
    // Dessiner tout
    drawGame();
    
    // Continuer la boucle
    requestAnimationFrame(gameLoop);
}

function clearCanvas() {
    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

function drawGame() {
    clearCanvas();
    
    // Dessiner les briques
    bricks.forEach(brick => brick.draw());
    
    // Dessiner la raquette
    paddle.draw();
    
    // Dessiner la balle
    ball.draw();
    
    // Dessiner le niveau
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.font = '20px Arial';
    ctx.textAlign = 'right';
    ctx.fillText(`Niveau: ${currentLevel}`, CANVAS_WIDTH - 20, 30);
}

// ==================== INITIALISATION DU JEU ====================

function init() {
    initCanvas();
    initGameObjects();
    initEventListeners();
    
    updateScoreDisplay();
    updateLivesDisplay();
    
    // Dessiner l'écran initial
    drawGame();
}

// Démarrer le jeu quand la page est chargée
window.addEventListener('load', init);
