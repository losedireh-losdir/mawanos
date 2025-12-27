// ==================== CONFIGURATION ====================
const CONFIG = {
  COOLDOWN_TIME: 3600000, // 1 hour in milliseconds
  MIN_REWARD: 0.00001,
  MAX_REWARD: 0.001,
  FAILURE_RATE: 0.15, // 15% chance of failure
  PARTICLE_COUNT: 50,
  STATS_UPDATE_INTERVAL: 5000 // 5 seconds
};

// ==================== DOM ELEMENTS ====================
const emailInput = document.getElementById('email');
const claimBtn = document.getElementById('claimBtn');
const status = document.getElementById('status');
const timer = document.getElementById('timer');
const reward = document.getElementById('reward');
const totalClaimEl = document.getElementById('totalClaim');
const usersOnlineEl = document.getElementById('usersOnline');
const totalPayoutEl = document.getElementById('totalPayout');
const balanceEl = document.getElementById('balance');
const particlesContainer = document.getElementById('particles');
const progressBar = document.getElementById('progressBar');
const progressFill = document.querySelector('.progress-fill');

// ==================== STATE ====================
let state = {
  balance: 0,
  totalClaims: 1247,
  usersOnline: 234,
  totalPayout: 0.04789,
  activeClaims: 12,
  lastClaimTime: null,
  isClaiming: false
};

// ==================== PARTICLE BACKGROUND ====================
function createParticles() {
  for (let i = 0; i < CONFIG.PARTICLE_COUNT; i++) {
    const particle = document.createElement('div');
    particle.className = 'particle';

    // Random properties
    const size = Math.random() * 4 + 2;
    const left = Math.random() * 100;
    const animationDuration = Math.random() * 10 + 10;
    const animationDelay = Math.random() * 10;

    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;
    particle.style.left = `${left}%`;
    particle.style.animationDuration = `${animationDuration}s`;
    particle.style.animationDelay = `-${animationDelay}s`;

    particlesContainer.appendChild(particle);
  }
}

// ==================== STORAGE ====================
function saveState() {
  localStorage.setItem('faucetState', JSON.stringify({
    balance: state.balance,
    lastClaimTime: state.lastClaimTime
  }));
}

function loadState() {
  const saved = localStorage.getItem('faucetState');
  if (saved) {
    const parsed = JSON.parse(saved);
    state.balance = parsed.balance || 0;
    state.lastClaimTime = parsed.lastClaimTime || null;
  }
}

// ==================== FORMATTING ====================
function formatBTC(amount) {
  return amount.toFixed(8) + ' BTC';
}

function formatTime(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  }
  return `${seconds}s`;
}

function formatNumber(num) {
  return num.toLocaleString();
}

// ==================== STATUS DISPLAY ====================
function showStatus(message, type) {
  status.className = `status ${type}`;
  status.innerHTML = getMessageIcon(type) + message;
  status.style.display = 'flex';

  // Auto hide after 5 seconds
  setTimeout(() => {
    if (state.isClaiming) return;
    status.style.display = 'none';
  }, 5000);
}

function hideStatus() {
  status.style.display = 'none';
}

function getMessageIcon(type) {
  const icons = {
    success: '✅',
    error: '❌',
    info: 'ℹ️'
  };
  return icons[type] || '';
}

// ==================== REWARD ANIMATION ====================
function animateReward(finalAmount) {
  reward.innerHTML = `
    <div class="reward-value">+${formatBTC(finalAmount)}</div>
    <div class="reward-label">You earned this amount!</div>
  `;
  reward.classList.add('active');

  setTimeout(() => {
    reward.classList.remove('active');
  }, 5000);
}

// ==================== TIMER ====================
function updateTimer() {
  if (!state.lastClaimTime) {
    timer.classList.remove('active');
    enableClaimButton();
    return;
  }

  const now = Date.now();
  const elapsed = now - state.lastClaimTime;
  const remaining = CONFIG.COOLDOWN_TIME - elapsed;

  if (remaining <= 0) {
    state.lastClaimTime = null;
    saveState();
    timer.classList.remove('active');
    enableClaimButton();
    progressBar.classList.remove('active');
    return;
  }

  // Update timer display
  timer.textContent = `Next claim in: ${formatTime(remaining)}`;
  timer.classList.add('active');

  // Update progress bar
  const progress = (elapsed / CONFIG.COOLDOWN_TIME) * 100;
  progressFill.style.width = `${progress}%`;
  progressBar.classList.add('active');

  // Disable claim button
  disableClaimButton();
}

function startTimer() {
  updateTimer();
  setInterval(updateTimer, 1000);
}

// ==================== BUTTON STATES ====================
function disableClaimButton() {
  claimBtn.disabled = true;
  claimBtn.innerHTML = '<span class="btn-icon">⏰</span><span class="btn-text">Please Wait</span>';
}

function enableClaimButton() {
  claimBtn.disabled = false;
  claimBtn.innerHTML = '<span class="btn-icon">₿</span><span class="btn-text">Claim BTC</span>';
}

function setClaimingState() {
  claimBtn.disabled = true;
  claimBtn.innerHTML = '<span class="btn-icon">⏳</span><span class="btn-text">Processing...</span>';
  claimBtn.classList.add('loading');
}

function resetClaimingState() {
  claimBtn.classList.remove('loading');
}

// ==================== CLAIM FUNCTION ====================
async function claim() {
  const email = emailInput.value.trim();

  // Validation
  if (!email) {
    showStatus('Please enter your email address', 'error');
    emailInput.focus();
    return;
  }

  if (!isValidEmail(email)) {
    showStatus('Please enter a valid email address', 'error');
    emailInput.focus();
    return;
  }

  if (state.isClaiming || state.lastClaimTime) {
    return;
  }

  // Start claiming
  state.isClaiming = true;
  setClaimingState();
  emailInput.disabled = true;
  showStatus('Processing your claim...', 'info');

  // Simulate slow response
  await sleep(2000);

  // Random chance of failure
  const isFailure = Math.random() < CONFIG.FAILURE_RATE;

  if (isFailure) {
    handleClaimFailure();
  } else {
    handleClaimSuccess(email);
  }
}

function handleClaimFailure() {
  hideStatus();
  showStatus('Claim failed! Please try again.', 'error');
  resetClaimingState();
  emailInput.disabled = false;
  state.isClaiming = false;
}

function handleClaimSuccess(email) {
  // Generate random reward
  const rewardAmount = Math.random() * (CONFIG.MAX_REWARD - CONFIG.MIN_REWARD) + CONFIG.MIN_REWARD;

  // Update state
  state.balance += rewardAmount;
  state.totalClaims += 1;
  state.totalPayout += rewardAmount;
  state.lastClaimTime = Date.now();

  // Save state
  saveState();

  // Update UI
  updateBalance();
  updateStats();
  animateReward(rewardAmount);
  showStatus(`Claim successful! You earned ${formatBTC(rewardAmount)}`, 'success');

  // Reset button state
  resetClaimingState();
  emailInput.disabled = false;
  state.isClaiming = false;

  // Start timer
  updateTimer();
}

// ==================== VALIDATION ====================
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// ==================== SLEEP FUNCTION ====================
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ==================== STATISTICS ====================
function updateStats() {
  totalClaimEl.textContent = formatNumber(state.totalClaims);
  usersOnlineEl.textContent = formatNumber(state.usersOnline);
  totalPayoutEl.textContent = formatBTC(state.totalPayout);
}

function startStatsUpdate() {
  setInterval(() => {
    // Simulate live statistics
    state.usersOnline += Math.floor(Math.random() * 5) - 2;
    state.totalClaims += Math.floor(Math.random() * 2);
    state.totalPayout += Math.random() * 0.00001;
    state.activeClaims = Math.floor(Math.random() * 20) + 5;

    updateStats();
  }, CONFIG.STATS_UPDATE_INTERVAL);
}

// ==================== BALANCE ====================
function updateBalance() {
  balanceEl.textContent = formatBTC(state.balance);

  // Add animation
  balanceEl.style.transform = 'scale(1.1)';
  setTimeout(() => {
    balanceEl.style.transform = 'scale(1)';
  }, 300);
}

// ==================== EVENT LISTENERS ====================
claimBtn.addEventListener('click', claim);

emailInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    claim();
  }
});

// ==================== INITIALIZATION ====================
function init() {
  // Create particles
  createParticles();

  // Load saved state
  loadState();

  // Update UI
  updateBalance();
  updateStats();

  // Start timer
  startTimer();

  // Start stats update
  startStatsUpdate();

  // Check if user can claim
  if (state.lastClaimTime) {
    updateTimer();
  } else {
    enableClaimButton();
  }

  console.log('Bitcoin Faucet PRO initialized!');
}

// Start the app
document.addEventListener('DOMContentLoaded', init);

// ==================== HELPER FUNCTIONS ====================
function simulateServerResponse() {
  // This can be used for actual API calls in production
  return {
    success: true,
    amount: Math.random() * (CONFIG.MAX_REWARD - CONFIG.MIN_REWARD) + CONFIG.MIN_REWARD,
    txId: generateTxId()
  };
}

function generateTxId() {
  const chars = '0123456789abcdef';
  let txId = '0x';
  for (let i = 0; i < 64; i++) {
    txId += chars[Math.floor(Math.random() * chars.length)];
  }
  return txId;
}

// ==================== KEYBOARD SHORTCUTS ====================
document.addEventListener('keydown', (e) => {
  // Ctrl/Cmd + Enter to claim
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    claim();
  }
});

// ==================== VISIBILITY CHANGE ====================
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    // Update UI when page becomes visible
    updateStats();
    updateTimer();
  }
});

// ==================== ERROR HANDLING ====================
window.addEventListener('error', (e) => {
  console.error('An error occurred:', e.error);
});

// ==================== PERFORMANCE OPTIMIZATION ====================
// Throttle particle creation on mobile
if (window.innerWidth < 600) {
  CONFIG.PARTICLE_COUNT = 25;
}

// Reduce stats update interval on mobile
if (window.innerWidth < 600) {
  CONFIG.STATS_UPDATE_INTERVAL = 10000;
}

console.log('%c Bitcoin Faucet PRO ', 'background: linear-gradient(90deg, #f97316, #eab308); color: white; padding: 10px 20px; border-radius: 5px; font-weight: bold;');
console.log('%c Premium Edition ', 'background: #1f2937; color: #fbbf24; padding: 5px 10px; border-radius: 3px;');
