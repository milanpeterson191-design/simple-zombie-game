// Получение контекста Canvas
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// --- Глобальные Константы ---
const TILE_SIZE = 32; 
const PLAYER_SPEED = 1.5; 
const ZOMBIE_SPEED = 0.5; 
const SHOOT_COOLDOWN = 13;
const WAVE_INTERVAL_FRAMES = 600; 
const BREAK_TIME_FRAMES = 600;
const MAX_AMMO = 10;
const RELOAD_TIME = 140;
const ZOMBIE_ATTACK_COOLDOWN = 60;
const START_ZOMBIES = 4; 
const ZOMBIES_INCREMENT = 3; 
const COIN_COUNT_PER_WAVE = 7; 

const COIN_ATTRACTION_RADIUS = 50; 
const COIN_ATTRACTION_SPEED = 5; 

const ZOMBIE_SIZE = TILE_SIZE * 1.5; 
const PLAYER_SIZE = TILE_SIZE * 1.5; 
const HEAL_COIN_HEAL_AMOUNT = 5; 
const HEAL_COIN_COUNT = 1;      
const PROJECTILE_LIFETIME_FRAMES = 300;

// --- ЗАГРУЗКА ТЕКСТУР ---
const zombieImage = document.getElementById('zombie-img');
const playerImage = document.getElementById('player-img'); 
const coinImage = document.getElementById('coin-img');
const healCoinImage = document.getElementById('heal-coin-img');

// Установка размеров Canvas
canvas.width = 1000;
canvas.height = 700; 

// --- Состояния игры ---
const GAME_STATES = {
    MENU: 'menu',
    SETTINGS: 'settings',
    PLAYING: 'playing',
    PAUSED: 'paused',
    GAME_OVER: 'game_over'
};

let gameState = GAME_STATES.MENU;

// --- Игровые Переменные ---
let canShoot = true; 
let waveNumber = 0;
let waveTimer = 0;
let reloadTimer = 0; 
let nextZombieId = 0; 
let playerCoins = 0; 
let mouseX = 0; 
let mouseY = 0; 

// --- Кнопки ---
const menuButtons = {
    play: { x: canvas.width / 2 - 100, y: canvas.height / 2, width: 200, height: 50, text: 'Играть' },
    settings: { x: canvas.width / 2 - 100, y: canvas.height / 2 + 70, width: 200, height: 50, text: 'Настройки' }
};

const settingsButtons = {
    back: { x: canvas.width / 2 - 100, y: canvas.height / 2 + 100, width: 200, height: 50, text: 'Назад' }
};

const pauseButtons = {
    resume: { x: canvas.width / 2 - 100, y: canvas.height / 2 - 60, width: 200, height: 50, text: 'Продолжить' },
    menu: { x: canvas.width / 2 - 100, y: canvas.height / 2 + 10, width: 200, height: 50, text: 'Меню' },
    restart: { x: canvas.width / 2 - 100, y: canvas.height / 2 + 80, width: 200, height: 50, text: 'Перезапуск' }
};

const gameButtons = {
    pause: { x: 10, y: 10, width: 80, height: 30, text: 'Пауза' }
};

// --- Функция отрисовки сетки фона ---
function drawGridBackground() {
    const gridColor = '#388E3C'; 
    const bgColor = '#4CAF50'; 
    const step = 64;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    
    for (let x = 0; x < canvas.width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    for (let y = 0; y < canvas.height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }
}

// --- Базовый Класс GameObject ---
class GameObject {
    constructor(x, y, width, height, color, maxHealth = 1) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.color = color; 
        this.maxHealth = maxHealth;
        this.currentHealth = maxHealth;
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
    }
    
    drawHealthBar() {
        if (this.maxHealth > 1 && this.currentHealth < this.maxHealth) { 
            const barWidth = this.width;
            const barHeight = 5;
            const barY = this.y - barHeight - 2; 

            ctx.fillStyle = '#333';
            ctx.fillRect(this.x, barY, barWidth, barHeight);

            ctx.fillStyle = 'red';
            const fillWidth = (this.currentHealth / this.maxHealth) * barWidth;
            ctx.fillRect(this.x, barY, fillWidth, barHeight);

            ctx.strokeStyle = '#000';
            ctx.strokeRect(this.x, barY, barWidth, barHeight);
        }
    }
    
    takeDamage(amount) {
        if (this.currentHealth > 0) {
            this.currentHealth -= amount;
            if (this.currentHealth < 0) this.currentHealth = 0;
        }
    }
}

// --- Класс Монетка (Базовый - Золотая) ---
class Coin extends GameObject {
    constructor(x, y) {
        super(x, y, 32, 32, 'gold', 1);
        this.value = 1;
        this.vx = 0;
        this.vy = 0;
    }

    update(player) {
        const coinCenterX = this.x + this.width / 2;
        const coinCenterY = this.y + this.height / 2;
        const playerCenterX = player.x + player.width / 2;
        const playerCenterY = player.y + player.height / 2;

        const dx = playerCenterX - coinCenterX;
        const dy = playerCenterY - coinCenterY;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < COIN_ATTRACTION_RADIUS) {
            const speed = COIN_ATTRACTION_SPEED;
            this.vx = (dx / distance) * speed;
            this.vy = (dy / distance) * speed;
            
            this.x += this.vx;
            this.y += this.vy;
        }
    }

    draw() {
        if (coinImage && coinImage.complete) {
            ctx.drawImage(coinImage, this.x, this.y, this.width, this.height);
        } else {
            ctx.beginPath();
            ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width / 2, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.fill();
            ctx.strokeStyle = '#FFD700';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    }
    
    onPickUp(player) {
        playerCoins += this.value;
    }
}

// --- Класс Лечащая Монетка (Розовая) ---
class HealCoin extends Coin {
    constructor(x, y) {
        super(x, y);
        this.color = '#FF69B4';
        this.healAmount = HEAL_COIN_HEAL_AMOUNT;
    }

    draw() {
        if (healCoinImage && healCoinImage.complete) {
            ctx.drawImage(healCoinImage, this.x, this.y, this.width, this.height);
        } else {
            ctx.beginPath();
            ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width / 2, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.fill();
            ctx.strokeStyle = '#C71585';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    }

    onPickUp(player) {
        player.heal(this.healAmount);
    }
}

// --- Класс Игрока ---
class Player extends GameObject {
    constructor(x, y) {
        super(x, y, PLAYER_SIZE, PLAYER_SIZE, 'blue', 20); 
        this.vx = 0; 
        this.vy = 0; 
        this.ammo = MAX_AMMO; 
        this.reloading = false; 
        this.angle = 0; 
        this.rotationSpeed = 0.1; 
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        
        if (this.reloading) {
            reloadTimer--;
            if (reloadTimer <= 0) {
                this.reloading = false;
                this.ammo = MAX_AMMO;
            }
        } else if (this.ammo === 0) {
            this.startReload(); 
        }

        if (this.x < 0) this.x = 0;
        if (this.x + this.width > canvas.width) this.x = canvas.width - this.width;
        if (this.y < 0) this.y = 0;
        if (this.y + this.height > canvas.height) this.y = canvas.height - this.height;

        const playerCenterX = this.x + this.width / 2;
        const playerCenterY = this.y + this.height / 2;
        
        const dx = mouseX - playerCenterX;
        const dy = mouseY - playerCenterY;
        
        let targetAngle = Math.atan2(dy, dx);
        
        let diff = targetAngle - this.angle;
        if (diff > Math.PI) diff -= (2 * Math.PI);
        if (diff < -Math.PI) diff += (2 * Math.PI);

        if (Math.abs(diff) > this.rotationSpeed) {
            this.angle += Math.sign(diff) * this.rotationSpeed;
        } else {
            this.angle = targetAngle;
        }
    }
    
    draw() {
        ctx.save(); 
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.rotate(this.angle + Math.PI / 2); 
        
        if (playerImage && playerImage.complete) {
             ctx.drawImage(playerImage, -this.width / 2, -this.height / 2, this.width, this.height);
        } else {
             ctx.fillStyle = 'blue';
             ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
             ctx.strokeStyle = 'white'; 
             ctx.lineWidth = 2;
             ctx.strokeRect(-this.width / 2, -this.height / 2, this.width, this.height);
        }
        ctx.restore(); 
        this.drawHealthBar(); 
    }
    
    startReload(force = false) {
        if (!this.reloading && (force || this.ammo < MAX_AMMO)) {
            this.reloading = true;
            reloadTimer = RELOAD_TIME;
        }
    }
    
    heal(amount) {
        this.currentHealth += amount;
        if (this.currentHealth > this.maxHealth) {
            this.currentHealth = this.maxHealth;
        }
    }
}

// --- Класс Зомби ---
class Zombie extends GameObject {
    constructor(x, y, target) {
        super(x, y, ZOMBIE_SIZE, ZOMBIE_SIZE, 'green', 3); 
        this.target = target;
        this.vx = 0;
        this.vy = 0;
        this.speed = ZOMBIE_SPEED; 
        this.damage = 1;
        this.attackCooldown = ZOMBIE_ATTACK_COOLDOWN; 
        this.currentAttackCooldown = 0;
        this.id = nextZombieId++; 
        this.angle = 0; 
        this.rotationSpeed = 0.05; 
    }

    update() {
        const dx = this.target.x - this.x;
        const dy = this.target.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > TILE_SIZE / 2 && distance !== 0) { 
            this.vx = (dx / distance) * this.speed;
            this.vy = (dy / distance) * this.speed;
        } else {
            this.vx = 0;
            this.vy = 0;
        }
        
        this.x += this.vx;
        this.y += this.vy;
        
        if (this.x < 0) this.x = 0;
        if (this.x + this.width > canvas.width) this.x = canvas.width - this.width;
        if (this.y < 0) this.y = 0;
        if (this.y + this.height > canvas.height) this.y = canvas.height - this.height;

        if (this.currentAttackCooldown > 0) {
            this.currentAttackCooldown--;
        }

        if (distance !== 0) {
            let targetAngle = Math.atan2(dy, dx); 
            
            let diff = targetAngle - this.angle;
            if (diff > Math.PI) diff -= (2 * Math.PI);
            if (diff < -Math.PI) diff += (2 * Math.PI);

            if (Math.abs(diff) > this.rotationSpeed) {
                this.angle += Math.sign(diff) * this.rotationSpeed;
            } else {
                this.angle = targetAngle;
            }
        }
    }

    attack(player) {
        if (this.currentAttackCooldown <= 0) {
            player.takeDamage(this.damage);
            this.currentAttackCooldown = this.attackCooldown;
        }
    }
    
    draw() {
        ctx.save(); 
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.rotate(this.angle + Math.PI / 2); 

        if (zombieImage && zombieImage.complete) {
            ctx.drawImage(zombieImage, -this.width / 2, -this.height / 2, this.width, this.height);
        } else {
            ctx.fillStyle = this.color;
            ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
        }
        ctx.restore(); 
        this.drawHealthBar(); 
    }
}

class Projectile extends GameObject {
    constructor(x, y, vx, vy) {
        super(x, y, 12, 6, 'yellow', 1); 
        this.vx = vx;
        this.vy = vy;
        this.damage = 1;
        this.lifetime = PROJECTILE_LIFETIME_FRAMES;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.lifetime--;
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
    }
}

// --- Управление Игрой и Объектами ---
let player = new Player(canvas.width / 2 - PLAYER_SIZE / 2, canvas.height / 2 - PLAYER_SIZE / 2); 
let zombies = [];
let projectiles = [];
let coins = []; 

// --- Функции отрисовки интерфейсов ---
function drawButton(button, isLarge = false) {
    ctx.fillStyle = '#555';
    ctx.fillRect(button.x, button.y, button.width, button.height);
    
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;
    ctx.strokeRect(button.x, button.y, button.width, button.height);

    ctx.fillStyle = '#FFF';
    ctx.font = isLarge ? '24px Arial' : '16px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(button.text, button.x + button.width / 2, button.y + button.height / 2);
    ctx.textAlign = 'left';
}

function drawMenu() {
    // Фон
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Красивое название игры
    ctx.fillStyle = '#FF4444';
    ctx.font = 'bold 60px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 3;
    
    ctx.fillText('SIMPLE ZOMBIE GAME', canvas.width / 2, canvas.height / 3);
    
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    
    // Подзаголовок
    ctx.fillStyle = '#CCCCCC';
    ctx.font = '20px Arial';
    ctx.fillText('Выживай как можно дольше!', canvas.width / 2, canvas.height / 3 + 60);
    
    // Кнопки
    drawButton(menuButtons.play, true);
    drawButton(menuButtons.settings, true);
}

function drawSettings() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = '#FF4444';
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('НАСТРОЙКИ', canvas.width / 2, canvas.height / 3);
    
    ctx.fillStyle = '#CCCCCC';
    ctx.font = '20px Arial';
    ctx.fillText('Настройки появятся в будущем обновлении', canvas.width / 2, canvas.height / 2);
    
    drawButton(settingsButtons.back, true);
}

function drawPauseMenu() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = 'white';
    ctx.font = '48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('ПАУЗА', canvas.width / 2, canvas.height / 2 - 150);

    drawButton(pauseButtons.resume, true);
    drawButton(pauseButtons.menu, true);
    drawButton(pauseButtons.restart, true);
}

function drawHUD() {
    drawButton(gameButtons.pause);
    
    ctx.font = '20px Arial';
    let ammoText = `Патроны: ${player.ammo}/${MAX_AMMO}`;
    ctx.lineWidth = 1;
    
    if (player.reloading) {
        const reloadProgress = Math.floor(reloadTimer * 100 / RELOAD_TIME);
        ammoText = `Перезарядка... ${reloadProgress}%`;
        ctx.fillStyle = 'yellow';
    } else if (player.ammo === 0) {
        ammoText = "ПЕРЕЗАРЯДКА (Авто)"; 
        ctx.fillStyle = 'red';
    } else {
        ctx.fillStyle = 'white';
    }

    ctx.strokeText(ammoText, 20, 80); 
    ctx.fillText(ammoText, 20, 80); 
    
    ctx.fillStyle = 'gold';
    const coinText = `Монеты: ${playerCoins}`;
    ctx.strokeText(coinText, 20, 110);
    ctx.fillText(coinText, 20, 110);
    
    ctx.fillStyle = 'white';
    const healthText = `Здоровье: ${player.currentHealth}/${player.maxHealth}`;
    ctx.strokeText(healthText, 20, 140);
    ctx.fillText(healthText, 20, 140);
}

function drawWaveInfo() {
    ctx.font = '30px Arial';
    ctx.lineWidth = 2;
    ctx.textAlign = 'center';
    
    if (zombies.length === 0) {
        waveTimer++;
        
        ctx.fillStyle = 'yellow';
        ctx.strokeStyle = 'black';
        
        if (waveTimer < BREAK_TIME_FRAMES) {
            const remainingTime = Math.ceil((BREAK_TIME_FRAMES - waveTimer) / 60); 
            const breakText = `ОТДЫХ: ${remainingTime} с | Хил-монета: ${HEAL_COIN_HEAL_AMOUNT} ХП`;
            ctx.strokeText(breakText, canvas.width / 2, 50);
            ctx.fillText(breakText, canvas.width / 2, 50);
        } else {
            spawnWave();
        }
    } else {
        ctx.fillStyle = 'red';
        ctx.strokeStyle = 'white';
        const waveText = `ВОЛНА ${waveNumber} | Зомби: ${zombies.length}`;
        ctx.strokeText(waveText, canvas.width / 2, 50);
        ctx.fillText(waveText, canvas.width / 2, 50);
    }
    ctx.textAlign = 'left';
}

// --- Игровая логика ---
function spawnCoins() {
    coins = []; 
    const margin = TILE_SIZE * 2;
    
    for (let i = 0; i < COIN_COUNT_PER_WAVE; i++) {
        const spawnX = margin + Math.random() * (canvas.width - margin * 2);
        const spawnY = margin + Math.random() * (canvas.height - margin * 2);
        coins.push(new Coin(spawnX, spawnY));
    }

    for (let i = 0; i < HEAL_COIN_COUNT; i++) {
        const spawnX = margin + Math.random() * (canvas.width - margin * 2);
        const spawnY = margin + Math.random() * (canvas.height - margin * 2);
        coins.push(new HealCoin(spawnX, spawnY));
    }
}

function spawnWave() {
    waveNumber++;
    waveTimer = 0;
    
    const count = START_ZOMBIES + (waveNumber - 1) * ZOMBIES_INCREMENT; 
    
    spawnCoins(); 

    for (let i = 0; i < count; i++) {
        let spawnX, spawnY;
        const side = Math.floor(Math.random() * 4); 

        switch (side) {
            case 0: spawnX = Math.random() * canvas.width; spawnY = -ZOMBIE_SIZE; break; 
            case 1: spawnX = canvas.width; spawnY = Math.random() * canvas.height; break;
            case 2: spawnX = Math.random() * canvas.width; spawnY = canvas.height; break;
            case 3: spawnX = -ZOMBIE_SIZE; spawnY = Math.random() * canvas.height; break; 
        }
        zombies.push(new Zombie(spawnX, spawnY, player));
    }
}

function startGame() {
    player = new Player(canvas.width / 2 - PLAYER_SIZE / 2, canvas.height / 2 - PLAYER_SIZE / 2); 
    zombies = []; 
    projectiles = []; 
    coins = [];
    waveNumber = 0;
    waveTimer = 0;
    reloadTimer = 0;
    canShoot = true;
    nextZombieId = 0;
    playerCoins = 0;
    
    spawnWave();
    gameState = GAME_STATES.PLAYING;
}

function resetGame() {
    startGame();
}

// --- Обработка Ввода ---
const keys = {}; 

document.addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'к') {
        if (gameState === GAME_STATES.GAME_OVER) { 
            resetGame();
            return; 
        }
        if (gameState === GAME_STATES.PLAYING) { 
             player.startReload(true); 
             return; 
        }
    }

    if (e.key === 'Escape') {
        if (gameState === GAME_STATES.PLAYING) { 
             gameState = GAME_STATES.PAUSED;
        } else if (gameState === GAME_STATES.PAUSED) {
             gameState = GAME_STATES.PLAYING;
        }
    }

    if (gameState !== GAME_STATES.PLAYING) return;

    keys[e.key] = true;
});

document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

document.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;
}); 

document.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const currentMouseX = e.clientX - rect.left;
    const currentMouseY = e.clientY - rect.top;
    
    // Обработка кликов по кнопкам в разных состояниях игры
    if (gameState === GAME_STATES.MENU) {
        if (isMouseOverButton(currentMouseX, currentMouseY, menuButtons.play)) {
            startGame();
            return;
        }
        if (isMouseOverButton(currentMouseX, currentMouseY, menuButtons.settings)) {
            gameState = GAME_STATES.SETTINGS;
            return;
        }
    }
    
    if (gameState === GAME_STATES.SETTINGS) {
        if (isMouseOverButton(currentMouseX, currentMouseY, settingsButtons.back)) {
            gameState = GAME_STATES.MENU;
            return;
        }
    }
    
    if (gameState === GAME_STATES.PAUSED) {
        if (isMouseOverButton(currentMouseX, currentMouseY, pauseButtons.resume)) {
            gameState = GAME_STATES.PLAYING;
            return;
        }
        if (isMouseOverButton(currentMouseX, currentMouseY, pauseButtons.menu)) {
            gameState = GAME_STATES.MENU;
            return;
        }
        if (isMouseOverButton(currentMouseX, currentMouseY, pauseButtons.restart)) {
            resetGame();
            return;
        }
    }
    
    if (gameState === GAME_STATES.PLAYING) {
        if (isMouseOverButton(currentMouseX, currentMouseY, gameButtons.pause)) {
            gameState = GAME_STATES.PAUSED;
            return;
        }
        
        // Логика стрельбы
        if (e.button === 0 && canShoot && !player.reloading && player.ammo > 0) { 
            const playerCenterX = player.x + player.width / 2;
            const playerCenterY = player.y + player.height / 2;

            const dx = currentMouseX - playerCenterX;
            const dy = currentMouseY - playerCenterY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance === 0) return; 

            const bulletSpeed = 3.75; 
            const vx = (dx / distance) * bulletSpeed;
            const vy = (dy / distance) * bulletSpeed;
            
            projectiles.push(new Projectile(
                playerCenterX, 
                playerCenterY, 
                vx, 
                vy
            ));
            
            player.ammo--; 
            canShoot = false;
            setTimeout(() => { canShoot = true; }, SHOOT_COOLDOWN * (1000 / 60)); 
        }
    }
});

function isMouseOverButton(mouseX, mouseY, button) {
    return mouseX >= button.x && mouseX <= button.x + button.width &&
           mouseY >= button.y && mouseY <= button.y + button.height;
}

// --- ОСНОВНОЙ ИГРОВОЙ ЦИККЛ ---
function gameLoop(currentTime) {
    requestAnimationFrame(gameLoop); 
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Отрисовка в зависимости от состояния игры
    switch (gameState) {
        case GAME_STATES.MENU:
            drawMenu();
            break;
            
        case GAME_STATES.SETTINGS:
            drawSettings();
            break;
            
        case GAME_STATES.PLAYING:
            updateGame();
            break;
            
        case GAME_STATES.PAUSED:
            updateGame();
            drawPauseMenu();
            break;
            
        case GAME_STATES.GAME_OVER:
            updateGame();
            drawGameOver();
            break;
    }
}

function updateGame() {
    drawGridBackground();
    
    if (player.currentHealth <= 0) {
        gameState = GAME_STATES.GAME_OVER;
        return; 
    }

    // Обновление игрока
    player.vx = 0;
    player.vy = 0;
    
    let currentSpeed = PLAYER_SPEED;
    let movingX = (keys['a'] || keys['ф'] || keys['d'] || keys['в']);
    let movingY = (keys['w'] || keys['ц'] || keys['s'] || keys['ы']);
    
    if (movingX && movingY) {
        currentSpeed /= Math.sqrt(2);
    }
    
    if (keys['a'] || keys['ф']) player.vx = -currentSpeed;
    if (keys['d'] || keys['в']) player.vx = currentSpeed;
    if (keys['w'] || keys['ц']) player.vy = -currentSpeed;
    if (keys['s'] || keys['ы']) player.vy = currentSpeed;

    player.update();
    
    // Обновление монеток
    for (let i = coins.length - 1; i >= 0; i--) {
        const coin = coins[i];
        
        coin.update(player); 
        coin.draw();
        
        if (player.x < coin.x + coin.width &&
            player.x + player.width > coin.x &&
            player.y < coin.y + coin.height &&
            player.y + player.height > coin.y) {
            
            coin.onPickUp(player);
            coins.splice(i, 1); 
        }
    }
    
    // Обновление зомби
    for (let i = 0; i < zombies.length; i++) {
        const zombieA = zombies[i];
        
        for (let j = i + 1; j < zombies.length; j++) {
            const zombieB = zombies[j];
            
            if (zombieA.x < zombieB.x + zombieB.width &&
                zombieA.x + zombieA.width > zombieB.x &&
                zombieA.y < zombieB.y + zombieB.height &&
                zombieA.y + zombieA.height > zombieB.y) {
                
                const centerA = {x: zombieA.x + zombieA.width / 2, y: zombieA.y + zombieA.height / 2};
                const centerB = {x: zombieB.x + zombieB.width / 2, y: zombieB.y + zombieB.height / 2};
                
                const dx = centerA.x - centerB.x;
                const dy = centerA.y - centerB.y;

                if (dx === 0 && dy === 0) continue; 

                const overlapX = (zombieA.width + zombieB.width) / 2 - Math.abs(dx);
                const overlapY = (zombieA.height + zombieB.height) / 2 - Math.abs(dy);

                if (overlapX > 0 && overlapY > 0) {
                    if (overlapX < overlapY) { 
                        const separation = overlapX / 2;
                        if (dx > 0) {
                            zombieA.x += separation;
                            zombieB.x -= separation;
                        } else {
                            zombieA.x -= separation;
                            zombieB.x += separation;
                        }
                    } else { 
                        const separation = overlapY / 2;
                        if (dy > 0) {
                            zombieA.y += separation;
                            zombieB.y -= separation;
                        } else {
                            zombieA.y -= separation;
                            zombieB.y += separation;
                        }
                    }
                }
            }
        }
        
        zombieA.update();
        zombieA.draw(); 
        
        if (player.x < zombieA.x + zombieA.width &&
            player.x + player.width > zombieA.x &&
            player.y < zombieA.y + zombieA.height &&
            player.y + player.height > zombieA.y) {
            
            zombieA.attack(player); 
        }
    }

    // Обновление снарядов
    for (let i = projectiles.length - 1; i >= 0; i--) {
        const projectile = projectiles[i];
        projectile.update();
        
        let hit = false;
        
        for (let j = zombies.length - 1; j >= 0; j--) {
             const zombie = zombies[j];

             if (projectile.x < zombie.x + zombie.width &&
                projectile.x + projectile.width > zombie.x &&
                projectile.y < zombie.y + zombie.height &&
                projectile.y + projectile.height > zombie.y) {
                
                zombie.takeDamage(projectile.damage); 
                hit = true;
                
                if (zombie.currentHealth <= 0) {
                    zombies.splice(j, 1);
                }
                break;
            }
        }

        if (hit || projectile.lifetime <= 0) {
            projectiles.splice(i, 1);
        } else {
            projectile.draw();
        }
    }
    
    player.draw();
    drawWaveInfo();
    drawHUD();
}

function drawGameOver() {
    ctx.fillStyle = 'red';
    ctx.font = '48px Arial';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'black';
    ctx.lineWidth = 2;
    
    const gameOverText = "ИГРА ОКОНЧЕНА!";
    ctx.strokeText(gameOverText, canvas.width / 2, canvas.height / 2);
    ctx.fillText(gameOverText, canvas.width / 2, canvas.height / 2);
    
    ctx.font = '24px Arial';
    const restartText = "Нажмите 'R' или 'К' для начала новой игры.";
    ctx.strokeText(restartText, canvas.width / 2, canvas.height / 2 + 60);
    ctx.fillText(restartText, canvas.width / 2, canvas.height / 2 + 60);
    ctx.textAlign = 'left';
}

// --- ЗАПУСК ИГРЫ ---
window.gameLoopRunning = true;
requestAnimationFrame(gameLoop);