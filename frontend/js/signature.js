/* Narretrieve Consent — signature pad.
 * Dependency-free canvas pad with pressure-agnostic smoothing,
 * clear/undo, works with finger, stylus, and mouse via Pointer Events.
 */
(function () {
  'use strict';

  function SignaturePad(canvas, onChange) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.strokes = []; // array of arrays of {x,y}
    this.current = null;
    this.onChange = onChange || function () {};
    this._resize = this.resize.bind(this);

    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', (e) => this._start(e));
    canvas.addEventListener('pointermove', (e) => this._move(e));
    canvas.addEventListener('pointerup', (e) => this._end(e));
    canvas.addEventListener('pointercancel', (e) => this._end(e));
    canvas.addEventListener('pointerleave', (e) => this._end(e));
    window.addEventListener('resize', this._resize);
    this.resize();
  }

  SignaturePad.prototype._pos = function (e) {
    const r = this.canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  SignaturePad.prototype._start = function (e) {
    e.preventDefault();
    this.canvas.setPointerCapture(e.pointerId);
    this.current = [this._pos(e)];
    this.strokes.push(this.current);
    this._redraw();
  };

  SignaturePad.prototype._move = function (e) {
    if (!this.current) return;
    e.preventDefault();
    // use coalesced events for smoother lines where supported
    const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of events) this.current.push(this._pos(ev));
    this._redraw();
  };

  SignaturePad.prototype._end = function () {
    if (!this.current) return;
    this.current = null;
    this.onChange(!this.isEmpty());
  };

  SignaturePad.prototype.resize = function () {
    const data = this.strokes;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth || this.canvas.offsetWidth;
    const h = this.canvas.clientHeight || this.canvas.offsetHeight;
    if (w === 0 || h === 0) return;
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.strokes = data;
    this._redraw();
  };

  SignaturePad.prototype._redraw = function () {
    const ctx = this.ctx;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#231F20'; /* nrt-ink */
    for (const stroke of this.strokes) {
      if (stroke.length === 0) continue;
      ctx.beginPath();
      ctx.moveTo(stroke[0].x, stroke[0].y);
      if (stroke.length === 1) {
        ctx.lineTo(stroke[0].x + 0.1, stroke[0].y + 0.1);
      } else {
        for (let i = 1; i < stroke.length - 1; i++) {
          const midX = (stroke[i].x + stroke[i + 1].x) / 2;
          const midY = (stroke[i].y + stroke[i + 1].y) / 2;
          ctx.quadraticCurveTo(stroke[i].x, stroke[i].y, midX, midY);
        }
        const last = stroke[stroke.length - 1];
        ctx.lineTo(last.x, last.y);
      }
      ctx.stroke();
    }
  };

  SignaturePad.prototype.clear = function () {
    this.strokes = [];
    this.current = null;
    this._redraw();
    this.onChange(false);
  };

  SignaturePad.prototype.undo = function () {
    this.strokes.pop();
    this.current = null;
    this._redraw();
    this.onChange(!this.isEmpty());
  };

  SignaturePad.prototype.isEmpty = function () {
    return this.strokes.every((s) => s.length < 2);
  };

  /** PNG data URL cropped to the ink bounding box (transparent background). */
  SignaturePad.prototype.toDataURL = function () {
    if (this.isEmpty()) return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const stroke of this.strokes) {
      for (const p of stroke) {
        minX = Math.min(minX, p.x);
        minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, p.x);
        maxY = Math.max(maxY, p.y);
      }
    }
    const pad = 6;
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = maxX + pad;
    maxY = maxY + pad;
    const scale = 2; // export at 2x for crisp print
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round((maxX - minX) * scale));
    out.height = Math.max(1, Math.round((maxY - minY) * scale));
    const octx = out.getContext('2d');
    octx.scale(scale, scale);
    octx.translate(-minX, -minY);
    octx.lineWidth = 2.2;
    octx.lineCap = 'round';
    octx.lineJoin = 'round';
    octx.strokeStyle = '#231F20';
    for (const stroke of this.strokes) {
      if (stroke.length < 2) continue;
      octx.beginPath();
      octx.moveTo(stroke[0].x, stroke[0].y);
      for (let i = 1; i < stroke.length - 1; i++) {
        const midX = (stroke[i].x + stroke[i + 1].x) / 2;
        const midY = (stroke[i].y + stroke[i + 1].y) / 2;
        octx.quadraticCurveTo(stroke[i].x, stroke[i].y, midX, midY);
      }
      const last = stroke[stroke.length - 1];
      octx.lineTo(last.x, last.y);
      octx.stroke();
    }
    return out.toDataURL('image/png');
  };

  SignaturePad.prototype.loadDataURL = function (dataUrl) {
    // Drafts restore signatures as a background image; new strokes draw on top.
    if (!dataUrl) return;
    const img = new Image();
    img.onload = () => {
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      const scale = Math.min((w * 0.9) / img.width, (h * 0.9) / img.height, 1);
      this._restored = { img, scale };
      this.ctx.drawImage(img, 10, 10, img.width * scale, img.height * scale);
    };
    img.src = dataUrl;
  };

  window.NRT_SignaturePad = SignaturePad;
})();
