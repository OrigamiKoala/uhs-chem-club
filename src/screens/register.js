/**
 * register.js — Step 1: Session Zero Scene 1 (The Manifest).
 *
 * Vess walks the recruit through the crew manifest:
 * 1. "Name for the manifest?" (display name with live validation)
 * 2. "Comms frequency and a passphrase." (email & password)
 * 3. Background: Salvager / Runaway / Scholar (cosmetic starting background)
 */

import { api } from '../api.js';
import { session } from '../session.js';
import { stage } from '../three/stage.js';
import { showToast } from '../ui/toast.js';
import { gameMode } from '../game-mode.js';

const NAME_PATTERN = /^[a-zA-Z0-9 _-]+$/;

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

/**
 * Returns true only when the given birth month (1–12) and year guarantee
 * the user is at least 13 years old as of `now`.
 */
export function isAtLeast13(birthMonth, birthYear, now = new Date()) {
  const m = Number(birthMonth);
  const y = Number(birthYear);
  if (!Number.isInteger(m) || !Number.isInteger(y) || m < 1 || m > 12) return false;
  const nowYear = now.getFullYear();
  const nowMonth = now.getMonth() + 1;
  if (y < nowYear - 120 || y > nowYear) return false;
  const monthsOld = (nowYear - y) * 12 + (nowMonth - m);
  return monthsOld > 13 * 12;
}

/** Mirror of the backend display-name rules. */
export function checkDisplayName(name) {
  if (!name) return { valid: false, message: 'Pick a display name.', vessVoice: 'Name for the manifest?' };
  if (name.trim() !== name) return { valid: false, message: 'No spaces at the start or end.', vessVoice: 'Trim the edges.' };
  if (name.length < 3) return { valid: false, message: 'Use 3–20 characters.', vessVoice: 'Too short for the logs.' };
  if (name.length > 20) return { valid: false, message: 'Use 3–20 characters.', vessVoice: 'Too long. Keep it tight.' };
  if (/\s{2,}/.test(name)) return { valid: false, message: 'No double spaces.', vessVoice: 'Clean up the double spacing.' };
  if (!NAME_PATTERN.test(name)) return { valid: false, message: 'Letters, numbers, spaces, - and _ only.', vessVoice: 'Stick to alphanumeric characters.' };
  return { valid: true, message: 'Looks good.', vessVoice: 'Good. Clear on the roster.' };
}

export function renderRegister(container) {
  if (stage.cameraRig) {
    stage.cameraRig.moveTo('cockpit');
  }

  if (session.token && session.player) {
    window.location.hash = session.teamId ? '#/bridge' : '#/onboarding';
    return;
  }

  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 101 }, (_, i) => {
    const y = currentYear - i;
    return `<option value="${y}">${y}</option>`;
  }).join('');
  const monthOptions = MONTHS.map((label, i) => `<option value="${i + 1}">${label}</option>`).join('');

  container.innerHTML = `
    <div class="screen-container m-screen m-register" style="max-width: 520px;">
      <div class="glass-panel">
        <div style="text-align: center; margin-bottom: 1.25rem;">
          <h1 class="page-title" style="font-size: var(--fs-display);">Create Account</h1>
        </div>

        <form id="register-form" novalidate>
          <div class="form-group">
            <label class="form-label" for="reg-birth-month">When were you born?</label>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;">
              <select id="reg-birth-month" class="form-select" required aria-label="Birth month">
                <option value="">Month</option>
                ${monthOptions}
              </select>
              <select id="reg-birth-year" class="form-select" required aria-label="Birth year">
                <option value="">Year</option>
                ${yearOptions}
              </select>
            </div>
          </div>

          <div id="reg-age-notice" class="form-banner hidden" role="status" style="margin-bottom: 1rem;">
            <span>You must be at least 13 to create an account. You can still play the full game as a guest — nothing changes except your progress is only saved on this device.</span>
          </div>

          <div id="reg-account-fields">
            <div class="form-group">
              <label class="form-label" for="reg-name">Display Name</label>
              <input type="text" id="reg-name" class="form-input"
                     minlength="3" maxlength="20" required autocomplete="username" autocapitalize="off">
              <span class="form-help" id="reg-name-help">3–20 characters (letters, numbers, spaces, - or _).</span>
            </div>

            <div class="form-group">
              <label class="form-label" for="reg-email">Email</label>
              <input type="email" id="reg-email" class="form-input"
                     required autocomplete="email" autocapitalize="off">
              <span class="form-help" id="reg-email-help"></span>
            </div>

            <div class="form-group">
              <label class="form-label" for="reg-pw">Password</label>
              <div class="input-wrap">
                <input type="password" id="reg-pw" class="form-input"
                       minlength="8" required autocomplete="new-password">
                <button type="button" class="reveal-btn" data-reveal="reg-pw" aria-label="Show password">SHOW</button>
              </div>
              <span class="form-help warn" id="reg-pw-help">At least 8 characters. Do not use your school password.</span>
            </div>

            <div id="reg-error" class="form-banner hidden" role="alert"></div>

            <button type="submit" id="reg-submit-btn" class="btn-primary" style="width: 100%; margin-top: 1rem;">
              Create Account
            </button>
          </div>
        </form>

        <button type="button" id="reg-guest-btn" class="btn-secondary" style="width: 100%; margin-top: 0.75rem;">
          Continue as Guest
        </button>
        <p id="reg-guest-note" class="form-help" style="text-align: center; margin-top: 0.5rem;">Make an account to save progress across devices.</p>

        <div class="m-foot" style="display: flex; justify-content: space-between; align-items: center; margin-top: 1.25rem; font-family: var(--font-mono); font-size: var(--fs-caption);">
          <a href="#/login" class="link-accent">Sign in</a>
        </div>
      </div>
    </div>
  `;

  const form = container.querySelector('#register-form');
  const errorEl = container.querySelector('#reg-error');
  const ageNoticeEl = container.querySelector('#reg-age-notice');
  const accountFields = container.querySelector('#reg-account-fields');
  const guestNote = container.querySelector('#reg-guest-note');
  const submitBtn = container.querySelector('#reg-submit-btn');
  const guestBtn = container.querySelector('#reg-guest-btn');
  const monthSelect = container.querySelector('#reg-birth-month');
  const yearSelect = container.querySelector('#reg-birth-year');
  const nameInput = container.querySelector('#reg-name');
  const nameHelp = container.querySelector('#reg-name-help');
  const emailInput = container.querySelector('#reg-email');
  const emailHelp = container.querySelector('#reg-email-help');
  const pwInput = container.querySelector('#reg-pw');
  const pwHelp = container.querySelector('#reg-pw-help');
  const vessLine = container.querySelector('#vess-line');

  bindPasswordReveal(container);

  function updateAgeGate() {
    const m = monthSelect.value;
    const y = yearSelect.value;
    if (!m || !y) {
      ageNoticeEl.classList.add('hidden');
      accountFields.classList.remove('hidden');
      guestNote.classList.remove('hidden');
      submitBtn.disabled = false;
      guestBtn.className = 'btn-secondary';
      return;
    }
    const eligible = isAtLeast13(Number(m), Number(y));
    ageNoticeEl.classList.toggle('hidden', eligible);
    accountFields.classList.toggle('hidden', !eligible);
    guestNote.classList.toggle('hidden', !eligible);
    submitBtn.disabled = !eligible;
    guestBtn.className = eligible ? 'btn-secondary' : 'btn-primary';
    if (!eligible) {
      errorEl.classList.add('hidden');
    }
  }

  monthSelect.addEventListener('change', updateAgeGate);
  yearSelect.addEventListener('change', updateAgeGate);

  guestBtn.addEventListener('click', () => {
    gameMode.autoEnter();
    session.startGuest();
    window.location.hash = session.teamId ? '#/bridge' : '#/onboarding';
  });

  // Live feedback + Vess in-character reaction
  nameInput.addEventListener('input', () => {
    const val = nameInput.value;
    if (!val) {
      nameHelp.className = 'form-help';
      nameHelp.textContent = '3–20 characters (letters, numbers, spaces, - or _).';
      if (vessLine) vessLine.textContent = '"Name for the manifest? We need to know who to credit when the haul lands."';
      return;
    }
    const res = checkDisplayName(val);
    nameHelp.className = `form-help ${res.valid ? 'good' : 'bad'}`;
    nameHelp.textContent = res.message;
    if (vessLine) vessLine.textContent = `"${res.vessVoice}"`;
  });

  emailInput.addEventListener('blur', () => {
    const val = emailInput.value.trim();
    if (!val) return;
    const ok = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val);
    emailHelp.className = `form-help ${ok ? '' : 'bad'}`;
    emailHelp.textContent = ok ? 'Valid email.' : 'Enter a valid email address.';
  });

  pwInput.addEventListener('input', () => {
    if (!pwInput.value) {
      pwHelp.className = 'form-help warn';
      pwHelp.textContent = 'At least 8 characters. Do not use your school password.';
      return;
    }
    const short = pwInput.value.length < 8;
    pwHelp.className = `form-help ${short ? 'bad' : 'good'}`;
    pwHelp.textContent = short ? `${8 - pwInput.value.length} more chars needed.` : 'Password valid.';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    // The gesture that creates the account is the one that can take the screen;
    // see the note in login.js.
    gameMode.autoEnter();
    errorEl.classList.add('hidden');

    const birthMonth = Number(monthSelect.value);
    const birthYear = Number(yearSelect.value);
    const email = emailInput.value.trim();
    const displayName = nameInput.value.trim();
    const password = pwInput.value;

    if (!monthSelect.value || !yearSelect.value) {
      return failWith('Select your birth month and year.', !monthSelect.value ? monthSelect : yearSelect);
    }
    if (!isAtLeast13(birthMonth, birthYear)) {
      ageNoticeEl.classList.remove('hidden');
      submitBtn.disabled = true;
      guestBtn.focus();
      return;
    }

    const nameCheck = checkDisplayName(displayName);
    if (!nameCheck.valid) return failWith(nameCheck.message, nameInput);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return failWith('Enter a valid email address.', emailInput);
    if (password.length < 8) return failWith('Password must be at least 8 characters.', pwInput);

    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account…';

    try {
      const res = await api.register(email, password, displayName, birthMonth, birthYear);
      session.setToken(res.token);

      session.setUserData({
        player: { ...(res.player || {}) }
      });

      showToast('Account created.', 'success');
      window.location.hash = '#/onboarding';
    } catch (err) {
      failWith(err.message || 'Registration failed. Check connection and retry.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Account';
    }
  });

  function failWith(message, focusEl) {
    errorEl.innerHTML = `<span>${message}</span>`;
    errorEl.classList.remove('hidden');
    if (focusEl) focusEl.focus();
  }
}

/** Shared SHOW/HIDE toggle for password fields. */
export function bindPasswordReveal(root) {
  root.querySelectorAll('.reveal-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = root.querySelector('#' + btn.getAttribute('data-reveal'));
      if (!input) return;
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      btn.textContent = showing ? 'SHOW' : 'HIDE';
      btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
    });
  });
}
