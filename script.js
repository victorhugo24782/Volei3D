
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Elementos da interface
const scoreLeftEl = document.getElementById('score-left');
const scoreRightEl = document.getElementById('score-right');
const statusTextEl = document.getElementById('status-text');
const btnMode = document.getElementById('btn-mode');
const btnReset = document.getElementById('btn-reset');
const rightNameEl = document.getElementById('right-name');
const p2KeysEl = document.getElementById('p2-keys');

// Configurações da quadra
const GROUND_Y = canvas.height * 0.82;
const GRAVITY = 0.45;
const WINNING_SCORE = 15;

let isTwoPlayer = false;
let gameOver = false;
let pointPause = false;
let touchesLeft = 0;
let touchesRight = 0;

// Estado das teclas
const keys = {};
window.addEventListener('keydown', (e) => keys[e.code] = true);
window.addEventListener('keyup', (e) => keys[e.code] = false);

// Rede
const net = {
    x: canvas.width / 2 - 5,
    y: GROUND_Y - 110,
    width: 10,
    height: 110
};

// Jogadores
class Player {
    constructor(x, color, isLeft) {
        this.startX = x;
        this.x = x;
        this.y = GROUND_Y;
        this.radius = 32;
        this.vx = 0;
        this.vy = 0;
        this.speed = 6;
        this.jumpForce = -11.5;
        this.color = color;
        this.isLeft = isLeft;
        this.score = 0;
    }

    resetPosition() {
        this.x = this.startX;
        this.y = GROUND_Y;
        this.vx = 0;
        this.vy = 0;
    }

    update() {
        if (this.isLeft) {
            // Controles Jogador 1 (WASD)
            this.vx = 0;
            if (keys['KeyA']) this.vx = -this.speed;
            if (keys['KeyD']) this.vx = this.speed;
            if (keys['KeyW'] && this.y >= GROUND_Y) {
                this.vy = this.jumpForce;
            }
        } else {
            if (isTwoPlayer) {
                // Controles Jogador 2 (Setas)
                this.vx = 0;
                if (keys['ArrowLeft']) this.vx = -this.speed;
                if (keys['ArrowRight']) this.vx = this.speed;
                if (keys['ArrowUp'] && this.y >= GROUND_Y) {
                    this.vy = this.jumpForce;
                }
            } else {
                // Inteligência Artificial simples
                this.updateAI();
            }
        }

        // Aplicar movimento e gravidade
        this.x += this.vx;
        this.y += this.vy;
        this.vy += GRAVITY;

        // Colisão com o chão
        if (this.y > GROUND_Y) {
            this.y = GROUND_Y;
            this.vy = 0;
        }

        // Limites da quadra e da rede
        if (this.isLeft) {
            if (this.x - this.radius < 0) this.x = this.radius;
            if (this.x + this.radius > net.x) this.x = net.x - this.radius;
        } else {
            if (this.x - this.radius < net.x + net.width) this.x = net.x + net.width + this.radius;
            if (this.x + this.radius > canvas.width) this.x = canvas.width - this.radius;
        }
    }

    updateAI() {
        const targetX = ball.x > canvas.width / 2 - 30 ? ball.x + 15 : this.startX;
        const diff = targetX - this.x;

        if (Math.abs(diff) > 8) {
            this.vx = diff > 0 ? this.speed * 0.85 : -this.speed * 0.85;
        } else {
            this.vx = 0;
        }

        // Pular se a bola estiver próxima e baixa
        const distToBall = Math.hypot(ball.x - this.x, ball.y - this.y);
        if (ball.x > canvas.width / 2 && distToBall < 130 && ball.y < this.y && this.y >= GROUND_Y) {
            this.vy = this.jumpForce;
        }
    }

    draw() {
        // Desenha semicírculo (estilo Slime Volley)
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, Math.PI, 0, false);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.closePath();

        // Olho do jogador
        const eyeOffsetX = this.isLeft ? 12 : -12;
        ctx.beginPath();
        ctx.arc(this.x + eyeOffsetX, this.y - 14, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.closePath();

        ctx.beginPath();
        ctx.arc(this.x + eyeOffsetX + (this.isLeft ? 2 : -2), this.y - 14, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#000000';
        ctx.fill();
        ctx.closePath();
    }
}

// Bola
const ball = {
    x: 200,
    y: 150,
    radius: 16,
    vx: 0,
    vy: 0,
    gravity: 0.28,
    maxSpeed: 13,

    reset(serveLeft) {
        this.x = serveLeft ? 200 : canvas.width - 200;
        this.y = 160;
        this.vx = 0;
        this.vy = 0;
        touchesLeft = 0;
        touchesRight = 0;
    },

    update() {
        if (pointPause || gameOver) return;

        this.vy += this.gravity;
        this.x += this.vx;
        this.y += this.vy;

        // Limitar velocidade máxima
        const speed = Math.hypot(this.vx, this.vy);
        if (speed > this.maxSpeed) {
            this.vx = (this.vx / speed) * this.maxSpeed;
            this.vy = (this.vy / speed) * this.maxSpeed;
        }

        // Paredes laterais
        if (this.x - this.radius < 0) {
            this.x = this.radius;
            this.vx *= -0.85;
        } else if (this.x + this.radius > canvas.width) {
            this.x = canvas.width - this.radius;
            this.vx *= -0.85;
        }

        // Teto
        if (this.y - this.radius < 0) {
            this.y = this.radius;
            this.vy *= -0.8;
        }

        // Colisão com a rede
        if (
            this.x + this.radius > net.x &&
            this.x - this.radius < net.x + net.width &&
            this.y + this.radius > net.y
        ) {
            // Topo da rede
            if (this.y - this.vy < net.y) {
                this.y = net.y - this.radius;
                this.vy = -Math.abs(this.vy) * 0.8;
            } else {
                // Laterais da rede
                if (this.x < net.x + net.width / 2) {
                    this.x = net.x - this.radius;
                } else {
                    this.x = net.x + net.width + this.radius;
                }
                this.vx *= -0.8;
            }
        }

        // Colisão com jogadores
        checkPlayerCollision(player1, true);
        checkPlayerCollision(player2, false);

        // Bola caiu no chão (Ponto!)
        if (this.y + this.radius >= GROUND_Y) {
            this.y = GROUND_Y - this.radius;
            handlePoint(this.x > canvas.width / 2);
        }
    },

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#2f3542';
        ctx.stroke();
        ctx.closePath();

        // Listras da bola de vôlei
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius - 4, 0.2, Math.PI - 0.2);
        ctx.strokeStyle = '#fbc531';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.closePath();
    }
};

const player1 = new Player(200, '#00a8ff', true);
const player2 = new Player(canvas.width - 200, '#ff4757', false);

function checkPlayerCollision(player, isLeft) {
    const dx = ball.x - player.x;
    const dy = ball.y - player.y;
    const dist = Math.hypot(dx, dy);

    if (dist < ball.radius + player.radius && ball.y <= player.y + 10) {
        const angle = Math.atan2(dy, dx);
        const hitPower = 10.5;

        ball.vx = Math.cos(angle) * hitPower + player.vx * 0.4;
        ball.vy = Math.sin(angle) * hitPower - 2;

        // Empurrar bola para fora do jogador para evitar travamento
        const overlap = ball.radius + player.radius - dist;
        ball.x += Math.cos(angle) * overlap;
        ball.y += Math.sin(angle) * overlap;

        // Contagem de toques (regra dos 3 toques)
        if (isLeft) {
            touchesRight = 0;
            touchesLeft++;
            if (touchesLeft > 3) {
                statusTextEl.textContent = "4 toques do Time Azul!";
                handlePoint(false);
            }
        } else {
            touchesLeft = 0;
            touchesRight++;
            if (touchesRight > 3) {
                statusTextEl.textContent = "4 toques do Time Vermelho!";
                handlePoint(true);
            }
        }
    }
}

function handlePoint(leftScored) {
    if (pointPause || gameOver) return;
    pointPause = true;

    if (leftScored) {
        player1.score++;
        scoreLeftEl.textContent = player1.score;
        if (!statusTextEl.textContent.includes("4 toques")) {
            statusTextEl.textContent = "Ponto do Time Azul!";
        }
    } else {
        player2.score++;
        scoreRightEl.textContent = player2.score;
        if (!statusTextEl.textContent.includes("4 toques")) {
            statusTextEl.textContent = "Ponto do Time Vermelho!";
        }
    }

    // Verificar vitória
    if (player1.score >= WINNING_SCORE || player2.score >= WINNING_SCORE) {
        gameOver = true;
        const winner = player1.score >= WINNING_SCORE ? "Time Azul Venceu!" : "Time Vermelho Venceu!";
        statusTextEl.textContent = `FIM DE JOGO: ${winner}`;
        return;
    }

    setTimeout(() => {
        player1.resetPosition();
        player2.resetPosition();
        ball.reset(leftScored);
        statusTextEl.textContent = "Em jogo...";
        pointPause = false;
    }, 1500);
}

function drawCourt() {
    // Linha da quadra
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(canvas.width, GROUND_Y);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Rede
    ctx.fillStyle = '#f5f6fa';
    ctx.fillRect(net.x, net.y, net.width, net.height);
    
    // Detalhe superior da rede
    ctx.fillStyle = '#e84118';
    ctx.fillRect(net.x - 2, net.y, net.width + 4, 12);
}

function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawCourt();

    if (!gameOver) {
        player1.update();
        player2.update();
        ball.update();
    }

    player1.draw();
    player2.draw();
    ball.draw();

    requestAnimationFrame(gameLoop);
}

// Botões de controle
btnMode.addEventListener('click', () => {
    isTwoPlayer = !isTwoPlayer;
    if (isTwoPlayer) {
        btnMode.textContent = "Modo: 2 Jogadores";
        rightNameEl.textContent = "Vermelho";
        p2KeysEl.innerHTML = '<strong>Jogador 2 (Vermelho):</strong> <kbd>↑</kbd> Pular | <kbd>←</kbd> <kbd>→</kbd> Mover';
    } else {
        btnMode.textContent = "Modo: 1 Jogador (vs IA)";
        rightNameEl.textContent = "CPU";
        p2KeysEl.innerHTML = '<strong>Jogador 2 (Vermelho):</strong> Automático (IA)';
    }
    resetMatch();
});

btnReset.addEventListener('click', resetMatch);

function resetMatch() {
    player1.score = 0;
    player2.score = 0;
    scoreLeftEl.textContent = '0';
    scoreRightEl.textContent = '0';
    gameOver = false;
    pointPause = false;
    statusTextEl.textContent = "Primeiro a 15 pontos!";
    player1.resetPosition();
    player2.resetPosition();
    ball.reset(true);
}

// Iniciar jogo
ball.reset(true);
gameLoop();