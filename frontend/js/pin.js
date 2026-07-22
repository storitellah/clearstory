/* Narretrieve Consent — staff PIN lock for shared devices.
 * The 4-digit PIN is stored only as salt + SHA-256 hash in localStorage.
 * It gates the UI on load and after 5 minutes of inactivity.
 * (It is an on-device deterrent, not encryption — noted in the docs.)
 */
(function () {
  'use strict';

  const HASH_KEY = 'nrt-staff-pin-hash';
  const SALT_KEY = 'nrt-staff-pin-salt';
  const IDLE_LOCK_MS = 5 * 60 * 1000;

  async function sha256Hex(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  function randomSalt() {
    return Array.from(crypto.getRandomValues(new Uint8Array(16)))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  const PinLock = {
    isSet() {
      return !!localStorage.getItem(HASH_KEY);
    },

    async setPin(pin) {
      const salt = randomSalt();
      localStorage.setItem(SALT_KEY, salt);
      localStorage.setItem(HASH_KEY, await sha256Hex(`${salt}:${pin}`));
    },

    async verify(pin) {
      const salt = localStorage.getItem(SALT_KEY) || '';
      const hash = localStorage.getItem(HASH_KEY) || '';
      return (await sha256Hex(`${salt}:${pin}`)) === hash;
    },

    removePin() {
      localStorage.removeItem(HASH_KEY);
      localStorage.removeItem(SALT_KEY);
    },

    /** Wire an idle timer that calls lockFn after inactivity (only if a PIN is set). */
    watchIdle(lockFn) {
      let timer = null;
      const reset = () => {
        if (timer) clearTimeout(timer);
        if (PinLock.isSet()) timer = setTimeout(lockFn, IDLE_LOCK_MS);
      };
      ['pointerdown', 'keydown', 'touchstart'].forEach((evt) =>
        document.addEventListener(evt, reset, { passive: true })
      );
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reset();
      });
      reset();
    },
  };

  window.NRT_PinLock = PinLock;
})();
