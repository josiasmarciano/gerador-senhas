/* ===========================
   SecurePass — script.js
=========================== */

// ---- Character sets ----
const CHARS = {
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lower: "abcdefghijklmnopqrstuvwxyz",
  numbers: "0123456789",
  symbols: "!@#$%^&*()_+-=[]{}|;:,.<>?",
};

// ---- DOM references ----
const passwordText = document.getElementById("password-text");
const passwordDisplay = document.getElementById("password-display");
const copyBtn = document.getElementById("copy-btn");
const copyIcon = document.getElementById("copy-icon");
const checkIcon = document.getElementById("check-icon");
const copyToast = document.getElementById("copy-toast");
const generateBtn = document.getElementById("generate-btn");
const lengthSlider = document.getElementById("length-slider");
const lengthDisplay = document.getElementById("length-display");
const optUpper = document.getElementById("opt-upper");
const optLower = document.getElementById("opt-lower");
const optNumbers = document.getElementById("opt-numbers");
const optSymbols = document.getElementById("opt-symbols");
const strengthBar = document.getElementById("strength-bar");
const strengthValue = document.getElementById("strength-value");
const crackTimeText = document.getElementById("crack-time-text");
const historyList = document.getElementById("history-list");

// ---- State ----
let currentPassword = "";
let history = [];
const MAX_HISTORY = 8;

// ---- Init ----
updateSlider();
passwordText.classList.add("placeholder");

// ---- Events ----
lengthSlider.addEventListener("input", () => {
  lengthDisplay.textContent = lengthSlider.value;
  updateSlider();
  if (currentPassword) generatePassword();
});

[optUpper, optLower, optNumbers, optSymbols].forEach((cb) => {
  cb.addEventListener("change", () => {
    if (currentPassword) generatePassword();
  });
});

generateBtn.addEventListener("click", () => {
  generatePassword();
  generateBtn.classList.add("spinning");
  setTimeout(() => generateBtn.classList.remove("spinning"), 650);
});

copyBtn.addEventListener("click", () => {
  if (!currentPassword) return;
  copyToClipboard(currentPassword);
});

// ---- Password generation ----
function generatePassword() {
  let charset = "";
  if (optUpper.checked) charset += CHARS.upper;
  if (optLower.checked) charset += CHARS.lower;
  if (optNumbers.checked) charset += CHARS.numbers;
  if (optSymbols.checked) charset += CHARS.symbols;

  if (!charset) {
    // Force lowercase if nothing selected
    optLower.checked = true;
    charset = CHARS.lower;
  }

  const length = parseInt(lengthSlider.value, 10);

  // Use crypto.getRandomValues for true randomness
  const array = new Uint32Array(length);
  crypto.getRandomValues(array);

  let pwd = "";
  for (let i = 0; i < length; i++) {
    pwd += charset[array[i] % charset.length];
  }

  // Animate
  animatePassword(pwd);
  currentPassword = pwd;

  // Update UI
  updateStrength(pwd, charset.length);
  addToHistory(pwd);
}

// Scramble animation
function animatePassword(finalPwd) {
  const scrambleChars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%";
  let iterations = 0;
  const maxIterations = 12;

  passwordText.classList.remove("placeholder");
  passwordDisplay.classList.add("shake");
  setTimeout(() => passwordDisplay.classList.remove("shake"), 400);

  const interval = setInterval(() => {
    if (iterations >= maxIterations) {
      clearInterval(interval);
      passwordText.textContent = finalPwd;
      return;
    }

    const progress = iterations / maxIterations;
    const revealCount = Math.floor(progress * finalPwd.length);

    passwordText.textContent =
      finalPwd.slice(0, revealCount) +
      Array.from(
        { length: finalPwd.length - revealCount },
        () => scrambleChars[Math.floor(Math.random() * scrambleChars.length)],
      ).join("");

    iterations++;
  }, 40);
}

// ---- Strength & Crack time ----
function updateStrength(pwd, charsetSize) {
  const len = pwd.length;
  const combinations = Math.pow(charsetSize, len);
  const attemptsPerSecond = 1e10; // 10 billion/s (modern GPU cluster)

  const secondsToCrack = combinations / attemptsPerSecond;
  const crackStr = formatCrackTime(secondsToCrack);

  // Score
  let score = 0;
  if (len >= 12) score++;
  if (len >= 16) score++;
  if (len >= 20) score++;
  if (optUpper.checked && optLower.checked) score++;
  if (optNumbers.checked) score++;
  if (optSymbols.checked) score++;

  let level;
  if (score <= 2) level = "weak";
  else if (score <= 4) level = "medium";
  else level = "strong";

  const labels = { weak: "Fraca", medium: "Média", strong: "Forte" };

  // Apply to DOM
  strengthBar.className = `strength-bar-fill ${level}`;
  strengthValue.className = `strength-value ${level}`;
  strengthValue.textContent = labels[level];

  const crackMsg = buildCrackMessage(level, crackStr);
  crackTimeText.textContent = crackMsg;
}

function formatCrackTime(seconds) {
  if (!isFinite(seconds) || seconds > 1e30)
    return { value: "∞", unit: "anos", label: "virtualmente impossível" };

  if (seconds < 1)
    return { value: "<1", unit: "segundo", label: "menos de 1 segundo" };
  if (seconds < 60)
    return {
      value: Math.ceil(seconds),
      unit: "seg",
      label: `${Math.ceil(seconds)} segundo(s)`,
    };
  if (seconds < 3600)
    return {
      value: Math.ceil(seconds / 60),
      unit: "min",
      label: `${Math.ceil(seconds / 60)} minuto(s)`,
    };
  if (seconds < 86400)
    return {
      value: Math.ceil(seconds / 3600),
      unit: "h",
      label: `${Math.ceil(seconds / 3600)} hora(s)`,
    };
  if (seconds < 2592000)
    return {
      value: Math.ceil(seconds / 86400),
      unit: "dias",
      label: `${Math.ceil(seconds / 86400)} dia(s)`,
    };
  if (seconds < 31536000)
    return {
      value: Math.ceil(seconds / 2592000),
      unit: "meses",
      label: `${Math.ceil(seconds / 2592000)} mês(es)`,
    };

  const years = seconds / 31536000;
  if (years < 1000)
    return {
      value: Math.ceil(years),
      unit: "anos",
      label: `${Math.ceil(years)} ano(s)`,
    };
  if (years < 1e6)
    return {
      value: (years / 1000).toFixed(1) + "k",
      unit: "anos",
      label: `${(years / 1000).toFixed(1)} mil anos`,
    };
  if (years < 1e9)
    return {
      value: (years / 1e6).toFixed(1) + "M",
      unit: "anos",
      label: `${(years / 1e6).toFixed(1)} milhões de anos`,
    };

  return { value: "∞", unit: "anos", label: "bilhões de anos ou mais" };
}

function buildCrackMessage(level, timeObj) {
  const icons = { weak: "🔴", medium: "🟡", strong: "🟢" };
  const icon = icons[level];

  if (level === "weak")
    return `${icon} Vulnerável — pode ser quebrada em ${timeObj.label}`;
  if (level === "medium")
    return `${icon} Razoável — levaria cerca de ${timeObj.label} para quebrar`;
  return `${icon} Segura — levaria ${timeObj.label} para quebrar por força bruta`;
}

// ---- History ----
function addToHistory(pwd) {
  // Determine strength
  let charsetSize = 0;
  if (optUpper.checked) charsetSize += 26;
  if (optLower.checked) charsetSize += 26;
  if (optNumbers.checked) charsetSize += 10;
  if (optSymbols.checked) charsetSize += 30;

  const len = pwd.length;
  let score = 0;
  if (len >= 12) score++;
  if (len >= 16) score++;
  if (len >= 20) score++;
  if (optUpper.checked && optLower.checked) score++;
  if (optNumbers.checked) score++;
  if (optSymbols.checked) score++;

  let level = score <= 2 ? "weak" : score <= 4 ? "medium" : "strong";

  history.unshift({ pwd, level });
  if (history.length > MAX_HISTORY) history.pop();

  renderHistory();
}

function renderHistory() {
  historyList.innerHTML = "";

  if (history.length === 0) {
    historyList.innerHTML =
      '<li class="history-empty">Nenhuma senha gerada ainda</li>';
    return;
  }

  const labels = { weak: "Fraca", medium: "Média", strong: "Forte" };

  history.forEach(({ pwd, level }, index) => {
    const li = document.createElement("li");
    li.className = "history-item";
    li.innerHTML = `
      <span class="history-password">${escapeHtml(pwd)}</span>
      <div class="history-badges">
        <span class="badge ${level}">${labels[level]}</span>
        <button class="history-copy-btn" title="Copiar" data-index="${index}">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
          </svg>
        </button>
      </div>
    `;
    historyList.appendChild(li);
  });

  // Events for history copy buttons
  historyList.querySelectorAll(".history-copy-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = parseInt(btn.dataset.index, 10);
      copyToClipboard(history[idx].pwd);
    });
  });
}

// ---- Copy ----
function copyToClipboard(text) {
  if (!navigator.clipboard) {
    // Fallback
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    showCopyFeedback();
    return;
  }

  navigator.clipboard
    .writeText(text)
    .then(showCopyFeedback)
    .catch(() => {});
}

function showCopyFeedback() {
  // Toggle icon
  copyIcon.classList.add("hidden");
  checkIcon.classList.remove("hidden");

  // Toast
  copyToast.classList.add("show");

  setTimeout(() => {
    copyIcon.classList.remove("hidden");
    checkIcon.classList.add("hidden");
    copyToast.classList.remove("show");
  }, 1800);
}

// ---- Slider visual ----
function updateSlider() {
  const min = parseInt(lengthSlider.min);
  const max = parseInt(lengthSlider.max);
  const val = parseInt(lengthSlider.value);
  const pct = ((val - min) / (max - min)) * 100;
  lengthSlider.style.setProperty("--fill", `${pct}%`);
  lengthDisplay.textContent = val;
}

// Style slider fill via CSS custom property
const sliderStyle = document.createElement("style");
sliderStyle.textContent = `
  input[type="range"] {
    background: linear-gradient(
      to right,
      #2563EB 0%,
      #38BDF8 var(--fill, 50%),
      rgba(255,255,255,0.08) var(--fill, 50%)
    ) !important;
  }
`;
document.head.appendChild(sliderStyle);

// ---- Helpers ----
function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Auto-generate on load
generatePassword();
