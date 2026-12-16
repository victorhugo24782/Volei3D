const overlay = document.getElementById('overlay');
const btnPlay = document.getElementById('btn-play');
const scorePlayerEl = document.getElementById('score-player');
const scoreCpuEl = document.getElementById('score-cpu');
const statusMsgEl = document.getElementById('status-msg');
const slowmoBadge = document.getElementById('slowmo-badge');
const crosshair = document.getElementById('crosshair');

// 1. CONFIGURAÇÃO DA CENA 3D
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x60a5fa); // Céu azul
scene.fog = new THREE.Fog(0x60a5fa, 28, 95);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// Iluminação
const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffffff, 0.95);
sunLight.position.set(16, 32, 22);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048;
sunLight.shadow.mapSize.height = 2048;
scene.add(sunLight);

// 2. QUADRA E REDE 3D
const COURT_WIDTH = 12;
const COURT_LENGTH = 24;
const NET_HEIGHT = 2.6;

// Areia ao redor
const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({ color: 0xead096 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Piso da quadra
const court = new THREE.Mesh(
    new THREE.PlaneGeometry(COURT_WIDTH, COURT_LENGTH),
    new THREE.MeshStandardMaterial({ color: 0xe07a38 })
);
court.rotation.x = -Math.PI / 2;
court.position.y = 0.02;
court.receiveShadow = true;
scene.add(court);

// Linhas brancas
function addLine(w, l, x, z) {
    const line = new THREE.Mesh(
        new THREE.PlaneGeometry(w, l),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    line.rotation.x = -Math.PI / 2;
    line.position.set(x, 0.03, z);
    scene.add(line);
}
addLine(COURT_WIDTH, 0.16, 0, -COURT_LENGTH / 2);
addLine(COURT_WIDTH, 0.16, 0, COURT_LENGTH / 2);
addLine(0.16, COURT_LENGTH, -COURT_WIDTH / 2, 0);
addLine(0.16, COURT_LENGTH, COURT_WIDTH / 2, 0);
addLine(COURT_WIDTH, 0.12, 0, 0);

// Rede e postes
const netMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(COURT_WIDTH, 1.15),
    new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide
    })
);
netMesh.position.set(0, NET_HEIGHT - 0.575, 0);
scene.add(netMesh);

const topTape = new THREE.Mesh(
    new THREE.BoxGeometry(COURT_WIDTH + 0.4, 0.12, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xef4444 })
);
topTape.position.set(0, NET_HEIGHT, 0);
scene.add(topTape);

const postGeo = new THREE.CylinderGeometry(0.14, 0.14, NET_HEIGHT + 0.35, 16);
const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
const postL = new THREE.Mesh(postGeo, postMat);
postL.position.set(-COURT_WIDTH / 2 - 0.2, (NET_HEIGHT + 0.35) / 2, 0);
postL.castShadow = true;
const postR = new THREE.Mesh(postGeo, postMat);
postR.position.set(COURT_WIDTH / 2 + 0.2, (NET_HEIGHT + 0.35) / 2, 0);
postR.castShadow = true;
scene.add(postL, postR);

// 3. BOLA DE VÔLEI 3D E SOMBRA
const ballRadius = 0.36;
const ballGroup = new THREE.Group();

const ballSphere = new THREE.Mesh(
    new THREE.SphereGeometry(ballRadius, 24, 24),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.35 })
);
ballSphere.castShadow = true;
ballGroup.add(ballSphere);

const ballBand = new THREE.Mesh(
    new THREE.TorusGeometry(ballRadius * 0.99, 0.03, 10, 28),
    new THREE.MeshStandardMaterial({ color: 0x2563eb })
);
ballBand.rotation.x = Math.PI / 2;
ballGroup.add(ballBand);

scene.add(ballGroup);

// Sombra no chão para noção de profundidade em 3D
const ballShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.48, 24),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.45 })
);
ballShadow.rotation.x = -Math.PI / 2;
ballShadow.position.y = 0.04;
scene.add(ballShadow);

// 4. JOGADOR E ADVERSÁRIO (CPU)
const player = {
    pos: new THREE.Vector3(0, 0, 7.5),
    vel: new THREE.Vector3(0, 0, 0),
    height: 1.8,
    speed: 9.5,
    jumpForce: 8.8,
    onGround: true,
    yaw: 0,
    pitch: -0.1,
    score: 0
};

const cpuGroup = new THREE.Group();
const cpuBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 1.4, 16),
    new THREE.MeshStandardMaterial({ color: 0xef4444 })
);
cpuBody.position.y = 0.7;
cpuBody.castShadow = true;

const cpuHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xfca5a5 })
);
cpuHead.position.y = 1.65;
cpuHead.castShadow = true;

cpuGroup.add(cpuBody, cpuHead);
scene.add(cpuGroup);

const cpu = {
    pos: new THREE.Vector3(0, 0, -7.5),
    score: 0
};

// Estado da bola
const ball = {
    pos: new THREE.Vector3(0, 2, 6),
    vel: new THREE.Vector3(0, 0, 0),
    gravity: -15.5,
    isServing: true,
    server: 'player',
    pointCooldown: false
};

// 5. CONTROLES (WASD + MOUSE POINTER LOCK)
const keys = {};
let isLocked = false;

window.addEventListener('keydown', (e) => { keys[e.code] = true; });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

btnPlay.addEventListener('click', () => {
    document.body.requestPointerLock();
});

document.addEventListener('pointerlockchange', () => {
    isLocked = document.pointerLockElement === document.body;
    overlay.style.display = isLocked ? 'none' : 'flex';
});

document.addEventListener('mousemove', (e) => {
    if (!isLocked) return;
    const sens = 0.0022;
    player.yaw -= e.movementX * sens;
    player.pitch -= e.movementY * sens;
    player.pitch = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, player.pitch));
});

function getPlayerReachCenter() {
    return new THREE.Vector3(player.pos.x, player.pos.y + 1.35, player.pos.z);
}

function canManualHit() {
    return ball.pos.distanceTo(getPlayerReachCenter()) < 2.8;
}

window.addEventListener('mousedown', (e) => {
    if (!isLocked || e.button !== 0 || ball.pointCooldown) return;

    if (ball.isServing && ball.server === 'player') {
        executeHit(14.0, 8.8);
        ball.isServing = false;
        statusMsgEl.textContent = "Em jogo!";
    } else if (canManualHit()) {
        const isSpike = !player.onGround;
        const forwardPower = isSpike ? 15.5 : 11.5;
        const upPower = isSpike ? 3.2 : 8.8;
        executeHit(forwardPower, upPower);
    }
});

function executeHit(forwardPower, upPower) {
    const dir = new THREE.Vector3(
        -Math.sin(player.yaw),
        0,
        -Math.cos(player.yaw)
    ).normalize();

    ball.vel.x = dir.x * forwardPower;
    ball.vel.z = dir.z * forwardPower;
    ball.vel.y = upPower + player.pitch * 4.5;
}

function resetRally(nextServer) {
    ball.isServing = true;
    ball.server = nextServer;
    ball.pointCooldown = false;
    ball.vel.set(0, 0, 0);

    player.pos.set(0, 0, 7.5);
    player.vel.set(0, 0, 0);
    player.yaw = 0;
    player.pitch = -0.1;

    cpu.pos.set(0, 0, -7.5);

    if (nextServer === 'player') {
        statusMsgEl.textContent = "Seu Saque! Mire e clique";
    } else {
        statusMsgEl.textContent = "Saque da CPU...";
        setTimeout(() => {
            if (ball.isServing && ball.server === 'cpu') {
                ball.isServing = false;
                ball.vel.set((Math.random() - 0.5) * 4.5, 9.2, 12.2);
                statusMsgEl.textContent = "Em jogo!";
            }
        }, 1400);
    }
}

function scorePoint(winner) {
    if (ball.pointCooldown) return;
    ball.pointCooldown = true;

    if (winner === 'player') {
        player.score++;
        scorePlayerEl.textContent = player.score;
        statusMsgEl.textContent = "Ponto seu!";
    } else {
        cpu.score++;
        scoreCpuEl.textContent = cpu.score;
        statusMsgEl.textContent = "Ponto da CPU!";
    }

    setTimeout(() => resetRally(winner), 1700);
}

// 6. LOOP PRINCIPAL E CÂMERA LENTA
let lastTime = performance.now();

function animate(now) {
    requestAnimationFrame(animate);

    let rawDt = (now - lastTime) / 1000;
    lastTime = now;
    if (rawDt > 0.05) rawDt = 0.05;

    if (!isLocked) {
        camera.position.set(player.pos.x, player.pos.y + player.height, player.pos.z);
        camera.quaternion.setFromEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ'));
        renderer.render(scene, camera);
        return;
    }

    // Ativa câmera lenta no saque ou quando a bola se aproxima para recepção/cortada
    const distToBall = ball.pos.distanceTo(getPlayerReachCenter());
    const shouldSlowMo =
        (ball.isServing && ball.server === 'player') ||
        (!ball.pointCooldown && ball.pos.z > -1.0 && distToBall < 5.2);

    const timeScale = shouldSlowMo ? 0.32 : 1.0;
    const dt = rawDt * timeScale;

    slowmoBadge.classList.toggle('active', shouldSlowMo);
    crosshair.classList.toggle('can-hit', !ball.isServing && canManualHit());

    // Movimento WASD
    const playerDt = rawDt * (shouldSlowMo ? 0.65 : 1.0);
    const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    const moveDir = new THREE.Vector3();

    if (keys['KeyW']) moveDir.add(forward);
    if (keys['KeyS']) moveDir.sub(forward);
    if (keys['KeyD']) moveDir.add(right);
    if (keys['KeyA']) moveDir.sub(right);
    if (moveDir.length() > 0) moveDir.normalize();

    player.pos.x += moveDir.x * player.speed * playerDt;
    player.pos.z += moveDir.z * player.speed * playerDt;

    if (keys['Space'] && player.onGround) {
        player.vel.y = player.jumpForce;
        player.onGround = false;
    }

    player.vel.y += -22 * playerDt;
    player.pos.y += player.vel.y * playerDt;

    if (player.pos.y <= 0) {
        player.pos.y = 0;
        player.vel.y = 0;
        player.onGround = true;
    }

    player.pos.x = Math.max(-COURT_WIDTH / 2 - 2.5, Math.min(COURT_WIDTH / 2 + 2.5, player.pos.x));
    player.pos.z = Math.max(0.7, Math.min(COURT_LENGTH / 2 + 3.5, player.pos.z));

    camera.position.set(player.pos.x, player.pos.y + player.height, player.pos.z);
    camera.quaternion.setFromEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ'));

    // IA da CPU
    if (!ball.isServing) {
        const targetX = ball.pos.z < 0 ? ball.pos.x : 0;
        const targetZ = ball.pos.z < 0 ? Math.min(-1.2, ball.pos.z - 0.5) : -7.0;

        cpu.pos.x += (targetX - cpu.pos.x) * 4.5 * dt;
        cpu.pos.z += (targetZ - cpu.pos.z) * 4.5 * dt;

        const cpuDist = ball.pos.distanceTo(new THREE.Vector3(cpu.pos.x, 1.4, cpu.pos.z));
        if (cpuDist < 1.45 && ball.vel.z < 0) {
            const aimX = (Math.random() - 0.5) * (COURT_WIDTH - 2);
            const aimZ = 4.5 + Math.random() * 6;
            const flightTime = 1.25;

            ball.vel.x = (aimX - ball.pos.x) / flightTime;
            ball.vel.z = (aimZ - ball.pos.z) / flightTime;
            ball.vel.y = 9.0;
        }
    }
    cpuGroup.position.copy(cpu.pos);

    // Física da bola
    if (ball.isServing) {
        if (ball.server === 'player') {
            ball.pos.set(
                player.pos.x + forward.x * 1.35,
                player.pos.y + 1.5 + Math.sin(now * 0.005) * 0.1,
                player.pos.z + forward.z * 1.35
            );
        } else {
            ball.pos.set(cpu.pos.x, 2.0, cpu.pos.z + 0.9);
        }
    } else {
        ball.vel.y += ball.gravity * dt;
        ball.pos.addScaledVector(ball.vel, dt);

        // Manchete automática se encostar no corpo durante a recepção
        if (ball.pos.distanceTo(getPlayerReachCenter()) < 1.15 && ball.vel.z > 0) {
            executeHit(9.5, 9.6);
        }

        // Colisão com a rede
        if (Math.abs(ball.pos.z) < ballRadius + 0.08 && ball.pos.y < NET_HEIGHT + ballRadius) {
            if (ball.pos.y > NET_HEIGHT - 0.12) {
                ball.vel.y = Math.abs(ball.vel.y) * 0.6;
                ball.vel.z *= 0.5;
            } else {
                ball.vel.z *= -0.4;
                ball.pos.z = ball.pos.z > 0 ? ballRadius + 0.12 : -(ballRadius + 0.12);
            }
        }

        // Chão e pontuação
        if (ball.pos.y <= ballRadius) {
            ball.pos.y = ballRadius;
            ball.vel.y *= -0.5;
            ball.vel.x *= 0.7;
            ball.vel.z *= 0.7;

            if (!ball.pointCooldown) {
                const inX = Math.abs(ball.pos.x) <= COURT_WIDTH / 2 + ballRadius;
                const inZ = Math.abs(ball.pos.z) <= COURT_LENGTH / 2 + ballRadius;

                if (ball.pos.z > 0) {
                    scorePoint(inX && inZ ? 'cpu' : 'player');
                } else {
                    scorePoint(inX && inZ ? 'player' : 'cpu');
                }
            }
        }
    }

    ballGroup.position.copy(ball.pos);
    ballGroup.rotation.x += ball.vel.z * dt * 2.2;
    ballGroup.rotation.z -= ball.vel.x * dt * 2.2;

    ballShadow.position.x = ball.pos.x;
    ballShadow.position.z = ball.pos.z;
    const shadowScale = Math.max(0.3, 1 - ball.pos.y / 12);
    ballShadow.scale.set(shadowScale, shadowScale, 1);

    renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

resetRally('player');
animate(performance.now());