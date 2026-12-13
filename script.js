const app = document.getElementById('app');
const menu = document.getElementById('menu');
const hud = document.getElementById('hud');
const arena = document.getElementById('arena');
const gameover = document.getElementById('gameover');

const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const menuBtn = document.getElementById('menu-btn');
const modeBtns = document.querySelectorAll('.mode-btn');

const hudScore = document.getElementById('hud-score');
const hudTime = document.getElementById('hud-time');
const hudAccuracy = document.getElementById('hud-accuracy');

const finalScore = document.getElementById('final-score');
const finalAccuracy = document.getElementById('final-accuracy');
const finalSpeed = document.getElementById('final-speed');

let currentMode = 'gridshot';
let gameInterval = null;
let targetSpawnInterval = null;
let timeLeft = 30;
let score = 0;
let shotsFired = 0;
let shotsHit = 0;
let hitTimes = [];
let isPlaying = false;

// Tracking mode specific variables
let trackingTarget = null;
let trackingPos = { x: 0, y: 0 };
let trackingVel = { x: 0, y: 0 };
let trackingTimeOnTarget = 0;
let trackingTotalTime = 0;
let isMouseOverTarget = false;

// Mode selection
modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        modeBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentMode = btn.dataset.mode;
    });
});

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);
menuBtn.addEventListener('click', showMenu);

arena.addEventListener('click', (e) => {
    if (!isPlaying) return;
    if (currentMode === 'tracking') return; // Tracking uses mouse move/enter
    
    shotsFired++;
    updateAccuracy();
});

function showMenu() {
    gameover.classList.add('hidden');
    menu.classList.remove('hidden');
    hud.classList.add('hidden');
}

function startGame() {
    menu.classList.add('hidden');
    gameover.classList.add('hidden');
    hud.classList.remove('hidden');
    arena.innerHTML = '';
    
    score = 0;
    shotsFired = 0;
    shotsHit = 0;
    hitTimes = [];
    timeLeft = 30;
    isPlaying = true;
    
    hudScore.textContent = score;
    hudTime.textContent = timeLeft;
    hudAccuracy.textContent = '100%';

    gameInterval = setInterval(() => {
        timeLeft--;
        hudTime.textContent = timeLeft;
        if (timeLeft <= 0) {
            endGame();
        }
    }, 1000);

    if (currentMode === 'gridshot') {
        for (let i = 0; i < 3; i++) spawnGridshotTarget();
    } else if (currentMode === 'microslot') {
        spawnMicroTarget();
    } else if (currentMode === 'tracking') {
        setupTrackingMode();
    }
}

function updateAccuracy() {
    const acc = shotsFired === 0 ? 100 : Math.round((shotsHit / shotsFired) * 100);
    hudAccuracy.textContent = acc + '%';
}

// Mode 1: Gridshot
function spawnGridshotTarget() {
    if (!isPlaying || currentMode !== 'gridshot') return;
    
    const size = 60;
    const padding = 100;
    const x = padding + Math.random() * (window.innerWidth - padding * 2);
    const y = padding + Math.random() * (window.innerHeight - padding * 2 - 50);

    const target = document.createElement('div');
    target.className = 'target';
    target.style.width = size + 'px';
    target.style.height = size + 'px';
    target.style.left = x + 'px';
    target.style.top = y + 'px';

    const spawnTime = performance.now();

    target.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        if (!isPlaying) return;
        
        const hitTime = performance.now() - spawnTime;
        hitTimes.push(hitTime);
        
        score++;
        shotsHit++;
        hudScore.textContent = score;
        updateAccuracy();
        
        target.remove();
        spawnGridshotTarget();
    });

    arena.appendChild(target);
}

// Mode 2: Micro Shot
function spawnMicroTarget() {
    if (!isPlaying || currentMode !== 'microslot') return;

    const size = 35;
    const padding = 100;
    const x = padding + Math.random() * (window.innerWidth - padding * 2);
    const y = padding + Math.random() * (window.innerHeight - padding * 2 - 50);

    const target = document.createElement('div');
    target.className = 'target';
    target.style.width = size + 'px';
    target.style.height = size + 'px';
    target.style.left = x + 'px';
    target.style.top = y + 'px';

    const spawnTime = performance.now();

    target.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        if (!isPlaying) return;

        const hitTime = performance.now() - spawnTime;
        hitTimes.push(hitTime);

        score++;
        shotsHit++;
        hudScore.textContent = score;
        updateAccuracy();

        target.remove();
        setTimeout(spawnMicroTarget, 100); // Small delay between spawns
    });

    arena.appendChild(target);

    // Despawn if not clicked quickly
    setTimeout(() => {
        if (target.parentElement) {
            target.remove();
            if (isPlaying && currentMode === 'microslot') {
                shotsFired++; // Missed due to timeout
                updateAccuracy();
                spawnMicroTarget();
            }
        }
    }, 900);
}

// Mode 3: Tracking
function setupTrackingMode() {
    trackingTimeOnTarget = 0;
    trackingTotalTime = 0;
    isMouseOverTarget = false;

    const size = 70;
    trackingPos = {
        x: window.innerWidth / 2,
        y: window.innerHeight / 2
    };
    trackingVel = {
        x: (Math.random() - 0.5) * 8,
        y: (Math.random() - 0.5) * 8
    };

    trackingTarget = document.createElement('div');
    trackingTarget.className = 'target tracking-target';
    trackingTarget.style.width = size + 'px';
    trackingTarget.style.height = size + 'px';
    arena.appendChild(trackingTarget);

    let lastTime = performance.now();

    function updateTracking(currentTime) {
        if (!isPlaying || currentMode !== 'tracking') return;

        const dt = (currentTime - lastTime) / 1000;
        lastTime = currentTime;

        trackingTotalTime += dt;

        // Move target
        trackingPos.x += trackingVel.x;
        trackingPos.y += trackingVel.y;

        // Bounce off walls
        const radius = size / 2;
        if (trackingPos.x - radius < 0 || trackingPos.x + radius > window.innerWidth) {
            trackingVel.x *= -1;
            trackingPos.x = Math.max(radius, Math.min(window.innerWidth - radius, trackingPos.x));
        }
        if (trackingPos.y - radius < 0 || trackingPos.y + radius > window.innerHeight - 50) {
            trackingVel.y *= -1;
            trackingPos.y = Math.max(radius, Math.min(window.innerHeight - 50 - radius, trackingPos.y));
        }

        // Randomly change velocity slightly
        if (Math.random() < 0.03) {
            trackingVel.x = (Math.random() - 0.5) * 10;
            trackingVel.y = (Math.random() - 0.5) * 10;
        }

        trackingTarget.style.left = trackingPos.x + 'px';
        trackingTarget.style.top = trackingPos.y + 'px';

        if (isMouseOverTarget) {
            trackingTimeOnTarget += dt;
            score = Math.round(trackingTimeOnTarget * 100);
            hudScore.textContent = score;
        }

        const trackingAcc = trackingTotalTime === 0 ? 100 : Math.round((trackingTimeOnTarget / trackingTotalTime) * 100);
        hudAccuracy.textContent = trackingAcc + '%';

        requestAnimationFrame(updateTracking);
    }

    window.addEventListener('mousemove', mouseMoveHandler);
    requestAnimationFrame(updateTracking);
}

function mouseMoveHandler(e) {
    if (!isPlaying || currentMode !== 'tracking' || !trackingTarget) return;

    const rect = trackingTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    const distance = Math.hypot(e.clientX - centerX, e.clientY - centerY);
    isMouseOverTarget = distance <= rect.width / 2;
}

function endGame() {
    isPlaying = false;
    clearInterval(gameInterval);
    if (trackingTarget) {
        trackingTarget.remove();
        trackingTarget = null;
        window.removeEventListener('mousemove', mouseMoveHandler);
    }
    arena.innerHTML = '';
    hud.classList.add('hidden');
    gameover.classList.remove('hidden');

    finalScore.textContent = score;
    
    if (currentMode === 'tracking') {
        const finalAcc = trackingTotalTime === 0 ? 0 : Math.round((trackingTimeOnTarget / trackingTotalTime) * 100);
        finalAccuracy.textContent = finalAcc + '%';
        finalSpeed.textContent = '-';
    } else {
        const finalAcc = shotsFired === 0 ? 0 : Math.round((shotsHit / shotsFired) * 100);
        finalAccuracy.textContent = finalAcc + '%';
        
        const avgTime = hitTimes.length === 0 ? 0 : Math.round(hitTimes.reduce((a, b) => a + b, 0) / hitTimes.length);
        finalSpeed.textContent = avgTime + 'ms';
    }
}