import { computeRealFFTMagnitude, nextPowerOf2 } from './fft';

export interface DataPoint {
  timestamp: number;
  values: number[];
}

export interface ChannelStats {
  vpp: number;
  vrms: number;
  mean: number;
  min: number;
  max: number;
  stdDev: number;
  freq: number;
}

export type TriggerMode = 'Auto' | 'Normal' | 'Single';
export type TriggerEdge = 'Rising' | 'Falling';

export interface TriggerConfig {
  enabled: boolean;
  channel: number;
  level: number;
  edge: TriggerEdge;
  mode: TriggerMode;
}

export class PlotterEngine {
  public dataPoints: DataPoint[] = [];
  public channelNames: string[] = ['Ch 0', 'Ch 1', 'Ch 2', 'Ch 3'];
  public maxBufferSize: number = 5000;
  
  private lineBuffer: string = '';
  private triggerConfig: TriggerConfig = {
    enabled: false,
    channel: 0,
    level: 0,
    edge: 'Rising',
    mode: 'Auto'
  };
  
  private lastTriggerIndex = -1;
  private hasTriggeredSingle = false;

  public setTriggerConfig(config: Partial<TriggerConfig>) {
    this.triggerConfig = { ...this.triggerConfig, ...config };
    if (this.triggerConfig.mode !== 'Single') {
      this.hasTriggeredSingle = false;
    }
  }

  public getTriggerConfig(): TriggerConfig {
    return this.triggerConfig;
  }

  public clear() {
    this.dataPoints = [];
    this.lastTriggerIndex = -1;
    this.hasTriggeredSingle = false;
  }

  public processIncomingText(rawText: string) {
    if (!rawText || typeof rawText !== 'string') return;
    if (this.triggerConfig.enabled && this.triggerConfig.mode === 'Single' && this.hasTriggeredSingle) {
      return; // Stop accepting new data after a single trigger event
    }

    this.lineBuffer += rawText;
    if (this.lineBuffer.length > 32768) {
      this.lineBuffer = this.lineBuffer.slice(-8192);
    }

    const lines = this.lineBuffer.split('\n');
    this.lineBuffer = lines.pop() || '';

    const newPoints: DataPoint[] = [];
    let namesUpdated = false;
    const detectedNames: string[] = [...this.channelNames];

    for (const line of lines) {
      // Strip ANSI escape codes and clean CR/whitespace
      const cleanLine = line.replace(/\x1B\[[0-?]*[ -/]*[@-~]/g, '').replace(/\r/g, '').trim();
      if (!cleanLine) continue;

      // 1. Check for key:value or key=value format (e.g. "temperature:24.5, humidity:60" or "ch0=1.23 ch1=4.56")
      const kvMatches = Array.from(cleanLine.matchAll(/([a-zA-Z0-9_\-]+)\s*[:=]\s*([-+]?[0-9]*\.?[0-9]+(?:[eE][-+]?[0-9]+)?)/g));
      if (kvMatches.length > 0) {
        const nums: number[] = [];
        kvMatches.forEach((m, idx) => {
          if (idx < 8) {
            detectedNames[idx] = m[1];
            namesUpdated = true;
          }
          const parsed = parseFloat(m[2]);
          if (Number.isFinite(parsed)) {
            nums.push(parsed);
          }
        });
        if (nums.length > 0) {
          newPoints.push({ timestamp: Date.now(), values: nums });
        }
      } else {
        // 2. Check for numeric data lines (comma, semicolon, or space separated numbers)
        // Guard against log strings like "[INFO] Target connected" or "Starting up..."
        const nonWs = cleanLine.replace(/\s+/g, '');
        const numericCount = (cleanLine.match(/[0-9.,\-+eE]/g) || []).length;
        if (nonWs.length > 0 && (numericCount / nonWs.length) >= 0.5) {
          const tokens = cleanLine.split(/[\s,;]+/).filter(Boolean);
          const nums: number[] = [];
          for (const token of tokens) {
            const val = Number(token);
            if (Number.isFinite(val)) {
              nums.push(val);
            }
          }
          if (nums.length > 0) {
            newPoints.push({ timestamp: Date.now(), values: nums });
          }
        }
      }
    }

    if (newPoints.length > 0) {
      if (namesUpdated) {
        this.channelNames = detectedNames;
      }
      this.dataPoints.push(...newPoints);

      // Enforce buffer size limit
      if (this.dataPoints.length > this.maxBufferSize) {
        this.dataPoints = this.dataPoints.slice(-this.maxBufferSize);
        // Adjust trigger index if shifted out
        if (this.lastTriggerIndex >= 0) {
          this.lastTriggerIndex -= newPoints.length;
          if (this.lastTriggerIndex < 0) this.lastTriggerIndex = -1;
        }
      }

      this.evaluateTrigger();
    }
  }

  private evaluateTrigger() {
    if (!this.triggerConfig.enabled) return;

    const ch = this.triggerConfig.channel;
    const level = this.triggerConfig.level;
    const edge = this.triggerConfig.edge;

    // Search for trigger condition in recent points
    const startIdx = Math.max(1, this.lastTriggerIndex + 1, this.dataPoints.length - 200);
    
    for (let i = startIdx; i < this.dataPoints.length; i++) {
      const prev = this.dataPoints[i - 1].values[ch];
      const curr = this.dataPoints[i].values[ch];
      
      if (prev === undefined || curr === undefined) continue;

      let triggered = false;
      if (edge === 'Rising' && prev < level && curr >= level) triggered = true;
      if (edge === 'Falling' && prev > level && curr <= level) triggered = true;

      if (triggered) {
        this.lastTriggerIndex = i;
        if (this.triggerConfig.mode === 'Single') {
          this.hasTriggeredSingle = true;
        }
        break;
      }
    }
  }

  public getVisiblePoints(windowSize: number): DataPoint[] {
    if (this.triggerConfig.enabled) {
      if (this.lastTriggerIndex >= 0) {
        // Return window centered around trigger, or starting at trigger depending on preference
        // Let's start AT the trigger for standard oscilloscope feel
        const end = Math.min(this.dataPoints.length, this.lastTriggerIndex + windowSize);
        return this.dataPoints.slice(this.lastTriggerIndex, end);
      } else if (this.triggerConfig.mode === 'Normal') {
        // Normal mode doesn't update display until triggered. 
        // We'll return empty or old data (handled by renderer)
        return [];
      }
    }
    // Auto mode or untriggered: return latest N points
    return this.dataPoints.slice(-windowSize);
  }

  public computeStats(visiblePoints: DataPoint[], channels: boolean[]): ChannelStats[] {
    const stats: ChannelStats[] = [];
    const numChannels = Math.max(...visiblePoints.map(p => p.values.length), 1);

    for (let ch = 0; ch < numChannels; ch++) {
      if (!channels[ch]) {
        stats.push({ vpp: 0, vrms: 0, mean: 0, min: 0, max: 0, stdDev: 0, freq: 0 });
        continue;
      }

      let min = Infinity;
      let max = -Infinity;
      let sum = 0;
      let sumSq = 0;
      let count = 0;

      for (const pt of visiblePoints) {
        const val = pt.values[ch];
        if (val !== undefined) {
          if (val < min) min = val;
          if (val > max) max = val;
          sum += val;
          sumSq += val * val;
          count++;
        }
      }

      if (count === 0 || count !== visiblePoints.length) {
        stats.push({ vpp: 0, vrms: 0, mean: 0, min: 0, max: 0, stdDev: 0, freq: 0 });
        continue;
      }

      const mean = sum / count;
      const vrms = Math.sqrt(sumSq / count);
      const vpp = max - min;
      
      let varSum = 0;
      let crossings = 0;
      let lastVal = visiblePoints[0].values[ch];
      if (lastVal === undefined) lastVal = mean;

      for (const pt of visiblePoints) {
        const val = pt.values[ch];
        if (val !== undefined) {
          varSum += (val - mean) * (val - mean);
          
          const normCurr = val - mean;
          const normPrev = lastVal - mean;
          if ((normPrev <= 0 && normCurr > 0) || (normPrev >= 0 && normCurr < 0)) {
            crossings++;
          }
          lastVal = val;
        }
      }
      const stdDev = Math.sqrt(varSum / count);

      const tSpan = (visiblePoints[count - 1].timestamp - visiblePoints[0].timestamp) / 1000.0;
      const freq = tSpan > 0 ? (crossings / 2.0) / tSpan : 0;

      stats.push({ vpp, vrms, mean, min, max, stdDev, freq });
    }

    return stats;
  }

  public computeFFT(visiblePoints: DataPoint[], channelIndex: number): { frequencies: number[], magnitudes: number[] } {
    const vals = visiblePoints.map(p => p.values[channelIndex] || 0);
    if (vals.length < 4) return { frequencies: [], magnitudes: [] };

    // Pad to next power of 2
    const n = nextPowerOf2(vals.length);
    const padded = new Array(n).fill(0);
    for (let i = 0; i < vals.length; i++) padded[i] = vals[i];

    const magnitudes = computeRealFFTMagnitude(padded);
    
    // Calculate approximate frequencies
    // Fs (Sample rate) = N / (total time)
    const tSpan = (visiblePoints[visiblePoints.length - 1].timestamp - visiblePoints[0].timestamp) / 1000;
    const fs = tSpan > 0 ? visiblePoints.length / tSpan : 100; // default 100Hz if time is 0
    
    const frequencies = new Array(n / 2);
    for (let i = 0; i < n / 2; i++) {
      frequencies[i] = i * fs / n;
    }

    return { frequencies, magnitudes };
  }
}
