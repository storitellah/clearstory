/* Narretrieve Consent — bio photo capture.
 * getUserMedia live capture with graceful fallback to <input type=file capture>,
 * plus canvas compression so photos stay small inside the PDF.
 */
(function () {
  'use strict';

  const MAX_DIM = 640; // longest edge after compression
  const JPEG_QUALITY = 0.72;

  /** Downscale + JPEG-compress any image source to a data URL. */
  function compressImage(source) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        const scale = Math.min(1, MAX_DIM / Math.max(width, height));
        width = Math.round(width * scale);
        height = Math.round(height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', JPEG_QUALITY));
      };
      img.onerror = () => reject(new Error('Could not read image'));
      if (source instanceof Blob) {
        img.src = URL.createObjectURL(source);
      } else {
        img.src = source;
      }
    });
  }

  /**
   * Open a live camera modal. Resolves with a compressed JPEG data URL,
   * or null if the user cancels. Rejects with {code:'denied'|'unavailable'}
   * so the UI can show a clear, translated message.
   */
  function openCamera(modalEl) {
    const video = modalEl.querySelector('video');
    const captureBtn = modalEl.querySelector('[data-camera-capture]');
    const cancelBtn = modalEl.querySelector('[data-camera-cancel]');
    const flipBtn = modalEl.querySelector('[data-camera-flip]');
    let stream = null;
    let facing = 'user';

    function stop() {
      if (stream) stream.getTracks().forEach((t) => t.stop());
      stream = null;
      modalEl.hidden = true;
    }

    async function start() {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 1280 } },
        audio: false,
      });
      video.srcObject = stream;
      await video.play();
    }

    return new Promise((resolve, reject) => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        reject({ code: 'unavailable' });
        return;
      }
      modalEl.hidden = false;

      start().catch((err) => {
        stop();
        if (err && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) {
          reject({ code: 'denied' });
        } else {
          reject({ code: 'unavailable' });
        }
      });

      captureBtn.onclick = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video, 0, 0);
        stop();
        try {
          resolve(await compressImage(canvas.toDataURL('image/jpeg', 0.92)));
        } catch {
          resolve(null);
        }
      };

      cancelBtn.onclick = () => {
        stop();
        resolve(null);
      };

      flipBtn.onclick = async () => {
        facing = facing === 'user' ? 'environment' : 'user';
        if (stream) stream.getTracks().forEach((t) => t.stop());
        try {
          await start();
        } catch {
          /* keep previous view on failure */
        }
      };
    });
  }

  window.NRT_Camera = { openCamera, compressImage };
})();
