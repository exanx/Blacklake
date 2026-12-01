import * as THREE from 'three';

export class SurgeryVideoController {
  public readonly canvas: HTMLCanvasElement;
  public readonly ctx: CanvasRenderingContext2D | null;
  public readonly texture: THREE.CanvasTexture;

  public readonly crtCanvas: HTMLCanvasElement;
  public readonly crtCtx: CanvasRenderingContext2D | null;
  public readonly crtTexture: THREE.CanvasTexture;

  private lastDrawTime = -1;
  private lastStateKey = '';

  constructor(maxAnisotropy: number) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 288;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = maxAnisotropy;
    this.texture.minFilter = THREE.LinearFilter;

    this.crtCanvas = document.createElement('canvas');
    this.crtCanvas.width = 256;
    this.crtCanvas.height = 192;
    this.crtCtx = this.crtCanvas.getContext('2d');
    this.crtTexture = new THREE.CanvasTexture(this.crtCanvas);
    this.crtTexture.colorSpace = THREE.SRGBColorSpace;
    this.crtTexture.anisotropy = maxAnisotropy;
    this.crtTexture.minFilter = THREE.LinearFilter;

    this.drawStandby();
  }

  private drawStandby(): void {
    const ctx = this.ctx;
    if (ctx) {
      ctx.fillStyle = '#0e0e0e';
      ctx.fillRect(0, 0, 512, 288);
      ctx.strokeStyle = '#2c2c2c';
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, 492, 268);
      ctx.fillStyle = '#4a4a4a';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SCREENING WALL // STAND-BY', 256, 138);
      ctx.font = '13px monospace';
      ctx.fillStyle = '#383838';
      ctx.fillText('TURN ON CCTV CONSOLE TO RETRIEVE INCIDENT 408', 256, 164);
      this.texture.needsUpdate = true;
    }

    const cctx = this.crtCtx;
    if (cctx) {
      cctx.fillStyle = '#050505';
      cctx.fillRect(0, 0, 256, 192);
      cctx.fillStyle = '#141414';
      cctx.fillRect(6, 6, 244, 180);
      this.crtTexture.needsUpdate = true;
    }
  }

  public update(
    cctvActive: boolean,
    playbackSec: number,
    overloadActive: boolean,
    overloadDone: boolean
  ): void {
    if (!cctvActive) {
      if (this.lastDrawTime !== -2) {
        this.lastDrawTime = -2;
        this.drawStandby();
      }
      return;
    }

    const stateKey = `${overloadActive ? 1 : 0}_${overloadDone ? 1 : 0}`;
    // Throttle procedural canvas redraw to ~24 FPS unless state changed or restarting at 0
    if (
      this.lastDrawTime >= 0 &&
      this.lastStateKey === stateKey &&
      playbackSec > 0 &&
      Math.abs(playbackSec - this.lastDrawTime) < 0.04
    ) {
      return;
    }
    this.lastDrawTime = playbackSec;
    this.lastStateKey = stateKey;

    this.renderProjectionFrame(playbackSec, overloadActive, overloadDone);
    this.renderCrtQuadFrame(playbackSec, overloadActive || overloadDone);
  }

  private renderProjectionFrame(
    t: number,
    overloadActive: boolean,
    overloadDone: boolean
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const W = 512;
    const H = 288;

    // Full 14-second 3-phase screening timeline; loops climax segment smoothly afterward
    const cycle = t < 14.0 ? t : 5.8 + ((t - 14.0) % 8.2);
    const flicker = 0.85 + Math.sin(t * 37) * 0.08 + Math.sin(t * 13) * 0.07;

    ctx.fillStyle = '#070707';
    ctx.fillRect(0, 0, W, H);

    // Overhead operating theatre cone spotlight
    const lampSway = Math.sin(t * 1.9) * 18;
    const grad = ctx.createRadialGradient(256 + lampSway, 55, 16, 256 + lampSway, 165, 220);
    grad.addColorStop(0, `rgba(245,245,245,${(0.72 * flicker).toFixed(2)})`);
    grad.addColorStop(0.55, `rgba(110,110,110,${(0.32 * flicker).toFixed(2)})`);
    grad.addColorStop(1, 'rgba(8,8,8,0.96)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Surgical lamp dome
    ctx.fillStyle = '#181818';
    ctx.beginPath();
    ctx.ellipse(256 + lampSway, 24, 52, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2f2f2';
    ctx.beginPath();
    ctx.ellipse(256 + lampSway, 30, 32, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Steel operating table
    ctx.fillStyle = '#222222';
    ctx.fillRect(128, 198, 256, 16);
    ctx.fillStyle = '#141414';
    ctx.fillRect(195, 214, 24, 62);
    ctx.fillRect(293, 214, 24, 62);

    if (cycle < 5.5) {
      // PHASE 1 (0–5.5s): Researchers forcibly injecting experimental compound into restrained Subject #408
      const pulse = Math.sin(t * 14) * 2.5;
      // Human patient strapped on table
      ctx.fillStyle = '#d0d0d0';
      ctx.beginPath();
      ctx.ellipse(180, 186 + pulse * 0.4, 16, 13, 0, 0, Math.PI * 2); // head
      ctx.fill();
      ctx.fillStyle = '#9c9c9c';
      ctx.fillRect(196, 178 + pulse * 0.3, 128, 20); // sheeted torso & legs
      // Leather restraints
      ctx.fillStyle = '#111111';
      ctx.fillRect(216, 176, 8, 24);
      ctx.fillRect(284, 176, 8, 24);

      // Two researchers pinning patient & driving an oversized glass-steel compound syringe
      for (const [dx, reach] of [
        [-64, Math.sin(t * 3.8) * 6],
        [56, Math.cos(t * 4.4) * 5],
      ]) {
        const bx = 256 + dx;
        ctx.fillStyle = '#161616';
        ctx.beginPath();
        ctx.moveTo(bx - 30, 260);
        ctx.lineTo(bx - 22, 118);
        ctx.lineTo(bx + 22, 118);
        ctx.lineTo(bx + 30, 260);
        ctx.closePath();
        ctx.fill();

        // Surgical mask & head
        ctx.fillStyle = '#b4b4b4';
        ctx.beginPath();
        ctx.arc(bx, 102, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#efefef';
        ctx.fillRect(bx - 11, 102, 22, 11);
        // Arm reaching toward patient shoulder / syringe barrel
        ctx.strokeStyle = '#cfcfcf';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(bx, 132);
        ctx.lineTo(256 + dx * 0.25, 174 + reach);
        ctx.stroke();
      }

      // Compound syringe plunging down toward strapped subject
      const plunge = Math.min(14, (cycle / 5.5) * 16);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(240, 140 + plunge);
      ctx.lineTo(240, 176 + plunge * 0.4);
      ctx.stroke();
      ctx.fillStyle = '#e8e8e8';
      ctx.fillRect(235, 146 + plunge, 10, 18);
      ctx.fillRect(233, 138 + plunge, 14, 4);
    } else if (cycle < 9.8) {
      // PHASE 2 (5.5–9.8s): Violent mutation on table — doctors recoil, spine arches & claws sprout
      const mutU = (cycle - 5.5) / 4.3;
      const shakeX = (Math.random() - 0.5) * 14 * mutU;
      const shakeY = (Math.random() - 0.5) * 10 * mutU;

      // Recoiling doctors pushed to frame edges
      for (const side of [-1, 1]) {
        const bx = 256 + side * (115 + mutU * 75);
        ctx.fillStyle = '#121212';
        ctx.fillRect(bx - 24, 112, 48, 158);
        ctx.fillStyle = '#999999';
        ctx.beginPath();
        ctx.arc(bx, 96, 15, 0, Math.PI * 2);
        ctx.fill();
      }

      // Contorting transforming specimen rising from table
      ctx.save();
      ctx.translate(shakeX, shakeY);
      const archY = 178 - mutU * 62;
      ctx.fillStyle = '#dcdcdc';
      // Hunched elongated ribcage silhouette
      ctx.beginPath();
      ctx.ellipse(256, archY + 18, 28 + mutU * 14, 22, -0.25, 0, Math.PI * 2);
      ctx.fill();
      // Snapped distorted head
      ctx.beginPath();
      ctx.ellipse(234 - mutU * 14, archY - 10, 17, 22, -0.4, 0, Math.PI * 2);
      ctx.fill();
      // Glowing eye pinpoints
      ctx.fillStyle = '#050505';
      ctx.fillRect(222 - mutU * 14, archY - 16, 6, 7);
      ctx.fillRect(234 - mutU * 14, archY - 16, 6, 7);
      // Elongating clawed forelimbs slamming table
      ctx.strokeStyle = '#cfcfcf';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(240, archY + 12);
      ctx.lineTo(192 - mutU * 22, 196);
      ctx.moveTo(270, archY + 16);
      ctx.lineTo(318 + mutU * 20, 196);
      ctx.stroke();
      ctx.restore();
    } else {
      // PHASE 3 (9.8–14.0s): Transformed mutant breaks loose & crawls toward lens
      const lungeU = Math.min(1, (cycle - 9.8) / 4.2);
      const scale = 0.72 + lungeU * 0.95;
      const crawlBob = Math.sin(t * 16) * 8;
      const jx = (Math.random() - 0.5) * 10;

      ctx.save();
      ctx.translate(256 + jx, 165 + crawlBob);
      ctx.scale(scale, scale);

      // Clawed arms reaching forward
      ctx.strokeStyle = '#bdbdbd';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(-26, 8);
      ctx.lineTo(-76, 52 + Math.sin(t * 18) * 10);
      ctx.moveTo(26, 8);
      ctx.lineTo(76, 52 - Math.sin(t * 18) * 10);
      ctx.stroke();

      // Hunched ribbed torso
      ctx.fillStyle = '#1e1e1e';
      ctx.beginPath();
      ctx.ellipse(0, 16, 38, 28, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pale scarred skull & gaping jaw
      ctx.fillStyle = '#e5e5e5';
      ctx.beginPath();
      ctx.ellipse(0, -18, 24, 30, Math.sin(t * 21) * 0.14, 0, Math.PI * 2);
      ctx.fill();

      // Hollow eyes with white pinprick
      ctx.fillStyle = '#040404';
      ctx.beginPath();
      ctx.arc(-9, -22, 6, 0, Math.PI * 2);
      ctx.arc(9, -22, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-10, -23, 2, 2);
      ctx.fillRect(8, -23, 2, 2);

      // Screaming jaw
      ctx.fillStyle = '#040404';
      ctx.beginPath();
      ctx.ellipse(0, -2, 10, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // EKG trace across bottom-left
    ctx.strokeStyle = '#e4e4e4';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = 18; x < 168; x += 4) {
      const spike =
        ((x + Math.floor(t * 95)) % 44 < 6)
          ? (Math.sin(x * 1.4 + t * 22) * (cycle >= 5.5 ? 22 : 10))
          : 0;
      const y = 252 + spike;
      if (x === 18) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Heavy VHS scanlines & tracking tear bands
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let y = 0; y < H; y += 4) {
      ctx.fillRect(0, y, W, 1.5);
    }
    if (cycle >= 5.2 || overloadActive) {
      const tearY = ((t * 140) % H);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(0, tearY, W, 6);
    }

    // OSD Header & Alert Stamp
    ctx.fillStyle = 'rgba(0,0,0,0.68)';
    ctx.fillRect(0, 0, W, 28);
    ctx.fillStyle = '#f2f2f2';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('CAM-04 // OPERATING THEATRE · OCT 19 1981', 12, 18);
    ctx.textAlign = 'right';
    ctx.fillText(
      overloadDone
        ? 'MASTER FEED DUBBED // ARCHIVE READY'
        : overloadActive
          ? 'CASSETTE JAMMED — FILM SCREEN NOW!'
          : cycle < 5.5
            ? 'FORCED INJECTION #408'
            : cycle < 9.8
              ? 'COMPOUND MUTATION'
              : 'SPECIMEN LOOSE',
      W - 12,
      18
    );

    this.texture.needsUpdate = true;
  }

  private renderCrtQuadFrame(t: number, highAlert: boolean): void {
    const ctx = this.crtCtx;
    if (!ctx) return;
    const W = 256;
    const H = 192;

    ctx.fillStyle = '#0c0c0c';
    ctx.fillRect(0, 0, W, H);

    const cams = [
      { label: 'CAM-01 WARD', x: 0, y: 0 },
      { label: 'CAM-02 HYDRO', x: 128, y: 0 },
      { label: 'CAM-03 BASEMENT', x: 0, y: 96 },
      { label: 'CAM-04 CRYPT', x: 128, y: 96 },
    ];

    cams.forEach((cam, idx) => {
      const shade = 26 + Math.floor(Math.sin(t * 6 + idx * 1.7) * 8);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(cam.x + 2, cam.y + 2, 124, 92);

      // Hallway perspective trapezoid
      ctx.strokeStyle = '#666666';
      ctx.lineWidth = 1;
      ctx.strokeRect(cam.x + 34, cam.y + 22, 60, 48);

      // Flickering silhouette blip
      if (Math.sin(t * 4.5 + idx * 2.1) > 0.15) {
        const sx = cam.x + 64 + Math.sin(t * 2.3 + idx) * 16;
        ctx.fillStyle = idx === 2 && highAlert ? '#e5e5e5' : '#080808';
        ctx.fillRect(sx - 5, cam.y + 38, 10, 26);
        ctx.beginPath();
        ctx.arc(sx, cam.y + 34, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Scanline noise
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      const ny = cam.y + ((t * (45 + idx * 13)) % 88);
      ctx.fillRect(cam.x + 2, ny, 124, 3);

      ctx.fillStyle = '#e8e8e8';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(cam.label, cam.x + 7, cam.y + 14);
    });

    // Cross dividers
    ctx.fillStyle = '#050505';
    ctx.fillRect(126, 0, 4, H);
    ctx.fillRect(0, 94, W, 4);

    this.crtTexture.needsUpdate = true;
  }

  public dispose(): void {
    this.texture.dispose();
    this.crtTexture.dispose();
  }
}
