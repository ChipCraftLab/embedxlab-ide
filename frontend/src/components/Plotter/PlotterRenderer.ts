import { DataPoint } from './PlotterEngine';

export interface Viewport {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface CursorState {
  enabled: boolean;
  x1: number; // in data space (index or time)
  x2: number;
  y1: number; // in data space (value)
  y2: number;
  activeCursor: 'x1' | 'x2' | 'y1' | 'y2' | null;
}

export type ScaleMode = 'Linear' | 'Log10';

export class PlotterRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public viewport: Viewport = { minX: 0, maxX: 100, minY: 0, maxY: 100 };
  public scaleMode: ScaleMode = 'Linear';
  public vDiv: number = 0; // 0 = Auto
  public tDiv: number = 0; // 0 = Auto
  public isPaused: boolean = false;
  
  public cursors: CursorState = {
    enabled: false,
    x1: 20, x2: 80,
    y1: 20, y2: 80,
    activeCursor: null
  };

  private channelColors = ['#58a6ff', '#7ee787', '#d29922', '#bc8cff', '#f0883e', '#f85149', '#38bdf8', '#ec4899'];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context not available');
    this.ctx = ctx;
  }

  public resize(width: number, height: number) {
    this.canvas.width = width;
    this.canvas.height = height;
  }

  public autoScale(points: DataPoint[], visibleChannels: boolean[], useTimeForX: boolean = false) {
    if (points.length < 2) return;

    let minY = Infinity;
    let maxY = -Infinity;

    points.forEach(pt => {
      pt.values.forEach((v, ch) => {
        if (visibleChannels[ch]) {
          if (v < minY) minY = v;
          if (v > maxY) maxY = v;
        }
      });
    });

    if (minY === Infinity || maxY === -Infinity) {
      minY = 0; maxY = 100;
    }

    const range = maxY - minY || 1;
    let targetMin = minY - range * 0.1;
    let targetMax = maxY + range * 0.1;

    if (this.vDiv > 0) {
      const requiredRangeY = (this.canvas.height / 50) * this.vDiv;
      const midY = (targetMin + targetMax) / 2;
      targetMin = midY - requiredRangeY / 2;
      targetMax = midY + requiredRangeY / 2;
    }

    if (this.viewport.minY === 0 && this.viewport.maxY === 100) {
      this.viewport.minY = targetMin;
      this.viewport.maxY = targetMax;
    } else {
      const currentRange = this.viewport.maxY - this.viewport.minY;
      const targetRange = targetMax - targetMin;
      
      const needsExpansion = targetMin < this.viewport.minY || targetMax > this.viewport.maxY;
      const needsShrinking = targetRange < currentRange * 0.6; 

      if (needsExpansion || needsShrinking || this.vDiv > 0) {
        this.viewport.minY += (targetMin - this.viewport.minY) * 0.1;
        this.viewport.maxY += (targetMax - this.viewport.maxY) * 0.1;
      }
    }

    if (!this.isPaused) {
      if (this.tDiv > 0) {
        const requiredRangeX = (this.canvas.width / 50) * this.tDiv;
        this.viewport.maxX = useTimeForX ? points[points.length - 1].timestamp : points.length - 1;
        this.viewport.minX = this.viewport.maxX - requiredRangeX;
      } else {
        if (useTimeForX) {
          this.viewport.minX = points[0].timestamp;
          this.viewport.maxX = points[points.length - 1].timestamp;
        } else {
          this.viewport.minX = 0;
          this.viewport.maxX = points.length - 1;
        }
      }
    }
  }

  // Math coordinate transforms
  public dataToScreenX(x: number): number {
    const spanX = this.viewport.maxX - this.viewport.minX;
    if (spanX <= 0 || !Number.isFinite(spanX) || this.canvas.width <= 0) return 0;
    const res = ((x - this.viewport.minX) / spanX) * this.canvas.width;
    return Number.isFinite(res) ? res : 0;
  }

  public dataToScreenY(y: number): number {
    if (!Number.isFinite(y) || this.canvas.height <= 0) return this.canvas.height / 2;
    let normY = 0;
    if (this.scaleMode === 'Log10') {
      const minVal = Math.max(this.viewport.minY, 0.001);
      const maxVal = Math.max(this.viewport.maxY, 0.002);
      const minL = Math.log10(minVal);
      const maxL = Math.log10(maxVal);
      const spanL = maxL - minL || 1;
      const valL = Math.log10(Math.max(y, 0.001));
      normY = (valL - minL) / spanL;
    } else {
      const spanY = this.viewport.maxY - this.viewport.minY || 1;
      normY = (y - this.viewport.minY) / spanY;
    }
    if (!Number.isFinite(normY)) normY = 0.5;
    normY = Math.max(-5, Math.min(5, normY));
    // Flip Y (screen 0 is top)
    return this.canvas.height - (normY * this.canvas.height);
  }

  public screenToDataX(sx: number): number {
    if (this.canvas.width <= 0) return this.viewport.minX;
    const res = this.viewport.minX + (sx / this.canvas.width) * (this.viewport.maxX - this.viewport.minX);
    return Number.isFinite(res) ? res : this.viewport.minX;
  }

  public screenToDataY(sy: number): number {
    if (this.canvas.height <= 0) return this.viewport.minY;
    const normY = (this.canvas.height - sy) / this.canvas.height;
    if (this.scaleMode === 'Log10') {
      const minVal = Math.max(this.viewport.minY, 0.001);
      const maxVal = Math.max(this.viewport.maxY, 0.002);
      const minL = Math.log10(minVal);
      const maxL = Math.log10(maxVal);
      const res = Math.pow(10, minL + normY * (maxL - minL));
      return Number.isFinite(res) ? res : this.viewport.minY;
    }
    const res = this.viewport.minY + normY * (this.viewport.maxY - this.viewport.minY);
    return Number.isFinite(res) ? res : this.viewport.minY;
  }

  public render(points: DataPoint[], visibleChannels: boolean[], useTimeForX: boolean = false, isFFT: boolean = false) {
    if (!this.canvas || this.canvas.width <= 0 || this.canvas.height <= 0) return;
    const { width, height } = this.canvas;
    const ctx = this.ctx;

    // Resolve active theme colors dynamically
    const rootStyle = typeof window !== 'undefined' ? getComputedStyle(document.documentElement) : null;
    const bgApp = rootStyle ? rootStyle.getPropertyValue('--bg-app').trim() || '#0d1117' : '#0d1117';
    const borderSubtle = rootStyle ? rootStyle.getPropertyValue('--border-subtle').trim() || '#21262d' : '#21262d';
    const textSec = rootStyle ? rootStyle.getPropertyValue('--text-secondary').trim() || '#8b949e' : '#8b949e';

    // Clear
    ctx.fillStyle = bgApp;
    ctx.fillRect(0, 0, width, height);

    // Draw Grid (Fixed 50px physical squares)
    ctx.strokeStyle = borderSubtle;
    ctx.lineWidth = 1;
    ctx.beginPath();
    
    for (let sx = width / 2; sx < width; sx += 50) { ctx.moveTo(sx, 0); ctx.lineTo(sx, height); }
    for (let sx = width / 2; sx > 0; sx -= 50) { ctx.moveTo(sx, 0); ctx.lineTo(sx, height); }
    
    for (let sy = height / 2; sy < height; sy += 50) { ctx.moveTo(0, sy); ctx.lineTo(width, sy); }
    for (let sy = height / 2; sy > 0; sy -= 50) { ctx.moveTo(0, sy); ctx.lineTo(width, sy); }
    ctx.stroke();

    // Draw Y Axis Labels based on physical divisions
    ctx.fillStyle = textSec;
    ctx.font = '10px Consolas, monospace';
    ctx.textAlign = 'left';
    
    for (let sy = height / 2; sy >= 0; sy -= 50) {
      if (sy < height / 2) {
        const val = this.screenToDataY(sy);
        if (Number.isFinite(val)) {
          ctx.fillText(val.toFixed(2), width / 2 + 5, sy - 5);
        }
      }
    }
    for (let sy = height / 2; sy <= height; sy += 50) {
      const val = this.screenToDataY(sy);
      if (Number.isFinite(val)) {
        ctx.fillText(val.toFixed(2), width / 2 + 5, sy - 5);
      }
    }

    if (points.length < 2) {
       ctx.textAlign = 'center';
       ctx.fillText("Waiting for serial numeric data...", width / 2, height / 2);
       return;
    }

    // Draw Traces
    const maxChannels = Math.max(...points.map(p => (p.values ? p.values.length : 0)), 1);
    
    for (let ch = 0; ch < maxChannels; ch++) {
      if (!visibleChannels[ch]) continue;
      
      ctx.strokeStyle = this.channelColors[ch % this.channelColors.length];
      ctx.lineWidth = 2;
      ctx.beginPath();

      let started = false;
      for (let i = 0; i < points.length; i++) {
        const pt = points[i];
        if (!pt || !pt.values) continue;
        const val = pt.values[ch];
        if (val === undefined || !Number.isFinite(val)) continue;

        const xData = useTimeForX ? pt.timestamp : i;
        if (xData < this.viewport.minX - 50 || xData > this.viewport.maxX + 50) {
          started = false;
          continue;
        }

        const sx = this.dataToScreenX(xData);
        const sy = this.dataToScreenY(val);

        if (!Number.isFinite(sx) || !Number.isFinite(sy)) continue;

        if (!started) {
          ctx.moveTo(sx, sy);
          started = true;
        } else {
          ctx.lineTo(sx, sy);
        }
      }
      ctx.stroke();
    }

    // Draw Cursors
    if (this.cursors.enabled) {
      ctx.lineWidth = 1;
      
      // X Cursors (Vertical Lines)
      const sx1 = this.dataToScreenX(this.cursors.x1);
      const sx2 = this.dataToScreenX(this.cursors.x2);
      
      ctx.strokeStyle = this.cursors.activeCursor === 'x1' ? '#ffffff' : '#f0883e';
      ctx.beginPath(); ctx.moveTo(sx1, 0); ctx.lineTo(sx1, height); ctx.stroke();
      
      ctx.strokeStyle = this.cursors.activeCursor === 'x2' ? '#ffffff' : '#f0883e';
      ctx.beginPath(); ctx.moveTo(sx2, 0); ctx.lineTo(sx2, height); ctx.stroke();

      // Y Cursors (Horizontal Lines)
      const sy1 = this.dataToScreenY(this.cursors.y1);
      const sy2 = this.dataToScreenY(this.cursors.y2);

      ctx.strokeStyle = this.cursors.activeCursor === 'y1' ? '#ffffff' : '#58a6ff';
      ctx.beginPath(); ctx.moveTo(0, sy1); ctx.lineTo(width, sy1); ctx.stroke();
      
      ctx.strokeStyle = this.cursors.activeCursor === 'y2' ? '#ffffff' : '#58a6ff';
      ctx.beginPath(); ctx.moveTo(0, sy2); ctx.lineTo(width, sy2); ctx.stroke();

      // Delta HUD
      const dx = Math.abs(this.cursors.x2 - this.cursors.x1);
      const dy = Math.abs(this.cursors.y2 - this.cursors.y1);
      const hudHeight = useTimeForX ? 65 : 75;

      const bgSurface = rootStyle ? rootStyle.getPropertyValue('--bg-surface').trim() || '#161b22' : '#161b22';
      const borderColor = rootStyle ? rootStyle.getPropertyValue('--border-color').trim() || '#30363d' : '#30363d';
      const textPri = rootStyle ? rootStyle.getPropertyValue('--text-primary').trim() || '#f0f6fc' : '#f0f6fc';

      ctx.fillStyle = bgSurface;
      ctx.fillRect(width - 160, 10, 150, hudHeight);
      ctx.strokeStyle = borderColor;
      ctx.strokeRect(width - 160, 10, 150, hudHeight);
      
      ctx.fillStyle = textPri;
      ctx.font = '11px Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`ΔX: ${dx.toFixed(2)} ${useTimeForX ? 'ms' : 'pts'}`, width - 150, 25);
      ctx.fillText(`ΔY: ${dy.toFixed(2)}`, width - 150, 40);
      
      if (dx > 0) {
        if (useTimeForX) {
          ctx.fillText(`F: ${(1000/dx).toFixed(1)} Hz`, width - 150, 55);
        } else {
          ctx.fillText(`Slope: ${(dy/dx).toFixed(3)}`, width - 150, 55);
          // Estimate freq assuming ~50Hz sample rate (20ms)
          ctx.fillText(`F(~50Hz): ${(50/dx).toFixed(1)} Hz`, width - 150, 70);
        }
      }
    }
  }

  // Draw FFT specific render
  public renderFFT(frequencies: number[], magnitudes: number[], channelName: string) {
    const { width, height } = this.canvas;
    const ctx = this.ctx;

    const rootStyle = typeof window !== 'undefined' ? getComputedStyle(document.documentElement) : null;
    const bgApp = rootStyle ? rootStyle.getPropertyValue('--bg-app').trim() || '#0d1117' : '#0d1117';
    const borderSubtle = rootStyle ? rootStyle.getPropertyValue('--border-subtle').trim() || '#21262d' : '#21262d';
    const textSec = rootStyle ? rootStyle.getPropertyValue('--text-secondary').trim() || '#8b949e' : '#8b949e';

    ctx.fillStyle = bgApp;
    ctx.fillRect(0, 0, width, height);

    if (frequencies.length === 0) return;

    // Auto scale for FFT
    const maxFreq = frequencies[frequencies.length - 1];
    let maxMag = -Infinity;
    magnitudes.forEach(m => { if(m > maxMag) maxMag = m; });

    let peakMag = -Infinity;
    let peakFreq = 0;
    // Start at 1 to ignore DC component
    for (let i = 1; i < frequencies.length; i++) {
       if (magnitudes[i] > peakMag) {
         peakMag = magnitudes[i];
         peakFreq = frequencies[i];
       }
    }
    
    // Grid
    ctx.strokeStyle = borderSubtle;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let sx = 0; sx < width; sx += 50) { ctx.moveTo(sx, 0); ctx.lineTo(sx, height); }
    for (let sy = 0; sy < height; sy += 50) { ctx.moveTo(0, sy); ctx.lineTo(width, sy); }
    ctx.stroke();

    // X-Axis Frequency Labels
    ctx.fillStyle = textSec;
    ctx.font = '10px Consolas, monospace';
    ctx.textAlign = 'center';
    for (let sx = 50; sx < width; sx += 100) {
      const f = (sx / width) * maxFreq;
      ctx.fillText(f.toFixed(1) + 'Hz', sx, height - 8);
    }

    // Bars
    ctx.fillStyle = '#bc8cff';
    for (let i = 0; i < frequencies.length; i++) {
      const sx = (frequencies[i] / maxFreq) * width;
      let normMag = magnitudes[i] / (maxMag || 1);
      
      if (this.scaleMode === 'Log10') {
        const logMag = Math.log10(Math.max(magnitudes[i], 0.001));
        const logMax = Math.log10(Math.max(maxMag, 0.001));
        const logMin = Math.log10(0.001);
        normMag = (logMag - logMin) / (logMax - logMin);
      }

      const sy = height - (normMag * height);
      ctx.fillRect(sx - 1, sy, 3, height - sy);
    }

    // Info
    ctx.fillStyle = '#c9d1d9';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`FFT Spectrum: ${channelName} | Peak: ${peakFreq.toFixed(1)} Hz (Nyquist: ${maxFreq.toFixed(1)} Hz)`, 10, 20);
  }
}
