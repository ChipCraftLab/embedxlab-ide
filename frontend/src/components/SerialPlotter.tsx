import React, { useState, useRef, useEffect } from 'react';
import { 
  Activity, Play, Pause, Trash2, Download, 
  Settings, Sliders, Eye, EyeOff, Radio, RefreshCw, Zap, Maximize, MousePointer2
} from 'lucide-react';
import { connectSerialWebSocket } from '../api';
import { PlotterEngine, DataPoint, ChannelStats, TriggerConfig } from './Plotter/PlotterEngine';
import { PlotterRenderer, ScaleMode } from './Plotter/PlotterRenderer';

interface SerialPlotterProps {
  serialDataStream?: string[];
  isConnected?: boolean;
}

export const SerialPlotter: React.FC<SerialPlotterProps> = ({ serialDataStream = [], isConnected = false }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  // Engines
  const engineRef = useRef<PlotterEngine>(new PlotterEngine());
  const rendererRef = useRef<PlotterRenderer | null>(null);
  const animationRef = useRef<number>(0);

  // Core State
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [channelNames, setChannelNames] = useState<string[]>([]);
  const [visibleChannels, setVisibleChannels] = useState<{ [ch: number]: boolean }>({ 0: true, 1: true, 2: true, 3: true });
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(isConnected);
  
  // Advanced State
  const [viewMode, setViewMode] = useState<'Time' | 'FFT'>('Time');
  const [fftChannel, setFftChannel] = useState<number>(0);
  const [windowSize, setWindowSize] = useState<number>(5000); // Default to max buffer
  const [vDiv, setVDiv] = useState<number>(0);
  const [tDiv, setTDiv] = useState<number>(0);
  const [scaleMode, setScaleMode] = useState<'Linear' | 'Log10'>('Linear');
  const [cursorsEnabled, setCursorsEnabled] = useState<boolean>(false);
  const [triggerConfig, setTriggerConfig] = useState<TriggerConfig>(engineRef.current.getTriggerConfig());
  const [stats, setStats] = useState<ChannelStats[]>([]);
  
  // UI Hud State
  const [pointCount, setPointCount] = useState(0);

  const channelColors = ['#58a6ff', '#7ee787', '#d29922', '#bc8cff', '#f0883e', '#f85149', '#38bdf8', '#ec4899'];

  // Initialize Renderer
  useEffect(() => {
    if (canvasRef.current && !rendererRef.current) {
      rendererRef.current = new PlotterRenderer(canvasRef.current);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      if (rendererRef.current && entries[0]) {
        rendererRef.current.resize(entries[0].contentRect.width, entries[0].contentRect.height);
      }
    });

    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    return () => resizeObserver.disconnect();
  }, []);

  // Update Settings in Engine/Renderer
  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.scaleMode = scaleMode;
      rendererRef.current.cursors.enabled = cursorsEnabled;
      rendererRef.current.vDiv = vDiv;
      rendererRef.current.tDiv = tDiv;
      rendererRef.current.isPaused = isPaused;
    }
    engineRef.current.setTriggerConfig(triggerConfig);
  }, [scaleMode, cursorsEnabled, triggerConfig, vDiv, tDiv, isPaused]);

  const isPausedRef = useRef<boolean>(isPaused);
  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  // Main Render Loop
  useEffect(() => {
    const loop = () => {
      try {
        if (!rendererRef.current) {
          animationRef.current = requestAnimationFrame(loop);
          return;
        }

        const engine = engineRef.current;
        const renderer = rendererRef.current;

        // Update Channel Names if changed
        if (engine.channelNames.join(',') !== channelNames.join(',')) {
          setChannelNames([...engine.channelNames]);
        }
        setPointCount(engine.dataPoints.length);

        if (viewMode === 'Time') {
          const visArr = Array(8).fill(false);
          Object.keys(visibleChannels).forEach(k => visArr[parseInt(k)] = visibleChannels[parseInt(k)]);
          
          if (!isPaused) {
            renderer.autoScale(engine.dataPoints, visArr, false);
            if (engine.dataPoints.length > 0) {
              setStats(engine.computeStats(engine.getVisiblePoints(windowSize), visArr));
            }
          }
          
          // Pass full buffer so scrubbing works
          renderer.render(engine.dataPoints, visArr, false, false);
        } else if (viewMode === 'FFT') {
          const { frequencies, magnitudes } = engine.computeFFT(engine.getVisiblePoints(windowSize), fftChannel);
          renderer.renderFFT(frequencies, magnitudes, engine.channelNames[fftChannel] || `Ch ${fftChannel}`);
        }
      } catch (loopErr) {
        console.warn('[SerialPlotter render loop warning]:', loopErr);
      }

      animationRef.current = requestAnimationFrame(loop);
    };

    animationRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationRef.current);
  }, [windowSize, visibleChannels, isPaused, viewMode, fftChannel, channelNames]);

  // Single Serial Stream Subscription (Avoid double-ingestion & avoids constant reconnects)
  useEffect(() => {
    const ws = connectSerialWebSocket(
      (chunk) => {
        if (!isPausedRef.current && chunk) {
          engineRef.current.processIncomingText(chunk);
        }
      },
      (status) => {
        setIsLiveConnected(status.isOpen);
      }
    );

    return () => {
      ws.close();
    };
  }, []);

  // Interactive Mouse Events for Panning & Zooming
  const isDragging = useRef(false);
  const lastMousePos = useRef({ x: 0, y: 0 });

  const handleWheel = (e: React.WheelEvent) => {
    if (!rendererRef.current || viewMode !== 'Time') return;
    e.preventDefault();
    const zoomFactor = e.deltaY > 0 ? 1.1 : 0.9;
    
    const vp = rendererRef.current.viewport;
    if (e.shiftKey) {
      // Zoom X
      const rangeX = vp.maxX - vp.minX;
      const midX = (vp.maxX + vp.minX) / 2;
      vp.minX = midX - (rangeX * zoomFactor) / 2;
      vp.maxX = midX + (rangeX * zoomFactor) / 2;
      setTDiv(0); // break auto if zooming
    } else {
      // Zoom Y
      const rangeY = vp.maxY - vp.minY;
      const midY = (vp.maxY + vp.minY) / 2;
      vp.minY = midY - (rangeY * zoomFactor) / 2;
      vp.maxY = midY + (rangeY * zoomFactor) / 2;
      setVDiv(0); // break auto if zooming
    }
    
    setIsPaused(true); // Auto-pause on interaction
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 0 || e.button === 1 || e.button === 2) {
      const rect = canvasRef.current!.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      if (cursorsEnabled && rendererRef.current && viewMode === 'Time') {
        const r = rendererRef.current;
        const sx1 = r.dataToScreenX(r.cursors.x1);
        const sx2 = r.dataToScreenX(r.cursors.x2);
        const sy1 = r.dataToScreenY(r.cursors.y1);
        const sy2 = r.dataToScreenY(r.cursors.y2);
        
        if (Math.abs(mx - sx1) < 10) r.cursors.activeCursor = 'x1';
        else if (Math.abs(mx - sx2) < 10) r.cursors.activeCursor = 'x2';
        else if (Math.abs(my - sy1) < 10) r.cursors.activeCursor = 'y1';
        else if (Math.abs(my - sy2) < 10) r.cursors.activeCursor = 'y2';
        else r.cursors.activeCursor = null;

        if (r.cursors.activeCursor) {
          isDragging.current = true;
          return;
        }
      }

      isDragging.current = true;
      lastMousePos.current = { x: e.clientX, y: e.clientY };
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current || !rendererRef.current || viewMode !== 'Time') return;
    
    if (rendererRef.current.cursors.activeCursor) {
      const rect = canvasRef.current!.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const r = rendererRef.current;
      if (r.cursors.activeCursor === 'x1') r.cursors.x1 = r.screenToDataX(mx);
      if (r.cursors.activeCursor === 'x2') r.cursors.x2 = r.screenToDataX(mx);
      if (r.cursors.activeCursor === 'y1') r.cursors.y1 = r.screenToDataY(my);
      if (r.cursors.activeCursor === 'y2') r.cursors.y2 = r.screenToDataY(my);
      setIsPaused(true);
      return;
    }

    const dx = e.clientX - lastMousePos.current.x;
    const dy = e.clientY - lastMousePos.current.y;
    lastMousePos.current = { x: e.clientX, y: e.clientY };

    const vp = rendererRef.current.viewport;
    const rangeY = vp.maxY - vp.minY;
    const panY = (dy / canvasRef.current!.height) * rangeY;

    vp.minY += panY;
    vp.maxY += panY;

    const rangeX = vp.maxX - vp.minX;
    const panX = (dx / canvasRef.current!.width) * rangeX;
    vp.minX -= panX;
    vp.maxX -= panX;

    setIsPaused(true); // Auto-pause on interaction
  };

  const handleMouseUp = () => {
    isDragging.current = false;
    if (rendererRef.current) {
      rendererRef.current.cursors.activeCursor = null;
    }
  };

  const handleExportCSV = () => {
    const pts = engineRef.current.dataPoints;
    if (pts.length === 0) return;
    const maxCh = Math.max(...pts.map((p) => p.values.length), 1);
    const headers = ['Timestamp_ms', ...Array.from({ length: maxCh }, (_, i) => channelNames[i] || `Ch_${i}`)].join(',');
    const rows = pts.map((pt) => [pt.timestamp, ...pt.values].join(',')).join('\n');
    const csvContent = 'data:text/csv;charset=utf-8,' + encodeURIComponent(headers + '\n' + rows);
    const link = document.createElement('a');
    link.setAttribute('href', csvContent);
    link.setAttribute('download', `serial_plot_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const activeChannelCount = Math.max(
    ...engineRef.current.dataPoints.slice(-10).map((p) => p.values.length),
    1
  );

  return (
    <div style={styles.container}>
      {/* Top Toolbar */}
      <div style={styles.toolbar}>
        <div style={styles.leftGroup}>
          <div style={styles.titleGroup}>
            <Activity size={14} color="#58a6ff" />
            <span style={styles.title}>SERIAL PLOTTER PRO</span>
          </div>

          <div style={styles.liveIndicator}>
            <div
              style={{
                ...styles.statusDot,
                backgroundColor: (isLiveConnected || isConnected) ? '#3fb950' : '#8b949e',
                boxShadow: (isLiveConnected || isConnected) ? '0 0 6px rgba(63, 185, 80, 0.6)' : 'none'
              }}
            />
            <span style={styles.statusText}>
              {isPaused ? 'Paused / Inspect' : (isLiveConnected || isConnected) ? 'Live Stream' : 'Disconnected'}
            </span>
          </div>

          <span style={styles.sampleCountBadge}>
            {pointCount} points
          </span>
        </div>

        {/* Channel Toggles */}
        <div style={styles.channelBar}>
          {Array.from({ length: Math.min(activeChannelCount, 8) }).map((_, idx) => {
            const isVis = visibleChannels[idx] !== false;
            const color = channelColors[idx % channelColors.length];
            const name = channelNames[idx] || `Ch ${idx}`;
            
            return (
              <button
                key={idx}
                onClick={() => setVisibleChannels({ ...visibleChannels, [idx]: !isVis })}
                style={{
                  ...styles.channelBtn,
                  borderColor: isVis ? color : '#30363d',
                  backgroundColor: isVis ? `${color}15` : 'transparent',
                  color: isVis ? color : '#8b949e'
                }}
                title={`Toggle ${name}`}
              >
                <span style={{ ...styles.channelDot, backgroundColor: color }} />
                <span>{name}</span>
              </button>
            );
          })}
        </div>

        {/* Controls */}
        <div style={styles.rightGroup}>
          <button
            onClick={() => setViewMode(viewMode === 'Time' ? 'FFT' : 'Time')}
            style={{...styles.iconBtn, color: viewMode === 'FFT' ? '#bc8cff' : '#8b949e'}}
            title="Toggle FFT / Spectrum Analyzer Mode"
          >
            <Activity size={13} /> FFT
          </button>
          
          <button
            onClick={() => setScaleMode(scaleMode === 'Linear' ? 'Log10' : 'Linear')}
            style={styles.iconBtn}
            title={`Current: ${scaleMode} - Click to toggle`}
          >
            {scaleMode === 'Linear' ? 'LIN' : 'LOG'}
          </button>

          <button
            onClick={() => setCursorsEnabled(!cursorsEnabled)}
            style={{...styles.iconBtn, color: cursorsEnabled ? '#58a6ff' : '#8b949e'}}
            title="Toggle Measuring Cursors"
          >
            <MousePointer2 size={13} />
          </button>

          <div style={styles.selectWrapper}>
            <select
              value={vDiv}
              onChange={(e) => setVDiv(parseFloat(e.target.value))}
              style={styles.selectSmall}
              title="Volts / Division (Y-Axis)"
            >
              <option value="0">Auto V/Div</option>
              <option value="0.1">0.1 V/Div</option>
              <option value="0.5">0.5 V/Div</option>
              <option value="1">1.0 V/Div</option>
              <option value="2">2.0 V/Div</option>
              <option value="5">5.0 V/Div</option>
            </select>
          </div>
          <div style={styles.selectWrapper}>
            <select
              value={tDiv}
              onChange={(e) => setTDiv(parseInt(e.target.value, 10))}
              style={styles.selectSmall}
              title="Time / Division (X-Axis)"
            >
              <option value="0">Auto T/Div</option>
              <option value="20">20 pts/Div</option>
              <option value="50">50 pts/Div</option>
              <option value="100">100 pts/Div</option>
              <option value="250">250 pts/Div</option>
              <option value="500">500 pts/Div</option>
            </select>
          </div>

          <button
            onClick={() => setIsPaused(!isPaused)}
            style={{
              ...styles.iconBtn,
              color: isPaused ? '#58a6ff' : '#8b949e'
            }}
            title={isPaused ? 'Resume Plotting' : 'Pause Plotting'}
          >
            {isPaused ? <Play size={13} color="#58a6ff" /> : <Pause size={13} color="#8b949e" />}
          </button>

          <button
            onClick={handleExportCSV}
            style={styles.iconBtn}
            title="Export Plotted Data as CSV"
            disabled={pointCount === 0}
          >
            <Download size={13} color="#8b949e" />
          </button>

          <button
            onClick={() => { engineRef.current.clear(); setStats([]); }}
            style={styles.iconBtn}
            title="Clear Buffer"
          >
            <Trash2 size={13} color="#8b949e" />
          </button>
        </div>
      </div>

      {/* Trigger & Stats Sub-toolbar */}
      <div style={styles.subToolbar}>
         <div style={{display: 'flex', gap: '10px', alignItems: 'center'}}>
           <span style={{fontSize: '11px', color: '#c9d1d9'}}>Trigger:</span>
           <button 
             onClick={() => setTriggerConfig({...triggerConfig, enabled: !triggerConfig.enabled})}
             style={{...styles.iconBtn, color: triggerConfig.enabled ? '#7ee787' : '#8b949e'}}
           >
             {triggerConfig.enabled ? 'ON' : 'OFF'}
           </button>
           {triggerConfig.enabled && (
             <>
                <select 
                  value={triggerConfig.mode} 
                  onChange={(e) => setTriggerConfig({...triggerConfig, mode: e.target.value as any})}
                  style={styles.selectSmall}
                >
                  <option value="Auto">Auto</option>
                  <option value="Normal">Normal</option>
                  <option value="Single">Single</option>
                </select>
                <select 
                  value={triggerConfig.edge} 
                  onChange={(e) => setTriggerConfig({...triggerConfig, edge: e.target.value as any})}
                  style={styles.selectSmall}
                >
                  <option value="Rising">↗ Rising</option>
                  <option value="Falling">↘ Falling</option>
                </select>
                <input 
                  type="number" 
                  value={triggerConfig.level}
                  onChange={(e) => setTriggerConfig({...triggerConfig, level: parseFloat(e.target.value)})}
                  style={{...styles.selectSmall, width: '50px'}}
                  title="Trigger Level"
                />
             </>
           )}
         </div>

         <div style={{display: 'flex', gap: '15px', alignItems: 'center'}}>
           {stats.length > 0 && stats[0] && (
             <>
               <span style={styles.statItem}>Vpp: {stats[0].vpp.toFixed(2)}</span>
               <span style={styles.statItem}>RMS: {stats[0].vrms.toFixed(2)}</span>
               <span style={styles.statItem}>Mean: {stats[0].mean.toFixed(2)}</span>
               <span style={styles.statItem}>Freq: ~{stats[0].freq.toFixed(1)} Hz</span>
             </>
           )}
         </div>
      </div>

      {/* Canvas Area */}
      <div 
        ref={containerRef} 
        style={styles.canvasWrapper}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onContextMenu={(e) => e.preventDefault()}
      >
        <canvas ref={canvasRef} style={styles.canvas} />
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    width: '100%',
    backgroundColor: 'var(--bg-app)',
    overflow: 'hidden'
  },
  toolbar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '6px 12px',
    backgroundColor: 'var(--bg-surface)',
    borderBottom: '1px solid var(--border-color)',
    gap: '8px',
    flexWrap: 'nowrap'
  },
  subToolbar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '4px 12px',
    backgroundColor: 'var(--bg-app)',
    borderBottom: '1px solid var(--border-subtle)',
    fontSize: '11px',
    color: 'var(--text-secondary)'
  },
  statItem: {
    fontFamily: 'monospace',
    color: 'var(--text-primary)'
  },
  leftGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    width: '280px',
    flexShrink: 0
  },
  titleGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },
  title: {
    fontSize: '11px',
    fontWeight: 700,
    color: 'var(--text-primary)',
    letterSpacing: '0.5px'
  },
  liveIndicator: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px'
  },
  statusDot: {
    width: '7px',
    height: '7px',
    borderRadius: '50%'
  },
  statusText: {
    fontSize: '11px',
    color: 'var(--text-secondary)'
  },
  sampleCountBadge: {
    fontSize: '10px',
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    color: 'var(--text-secondary)',
    padding: '1px 5px',
    borderRadius: '4px',
    fontVariantNumeric: 'tabular-nums',
    minWidth: '55px',
    textAlign: 'center'
  },
  channelBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    overflowX: 'auto',
    flex: 1,
    padding: '0 10px',
    justifyContent: 'flex-start'
  },
  channelBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    padding: '2px 7px',
    borderRadius: '12px',
    border: '1px solid var(--border-color)',
    cursor: 'pointer',
    fontSize: '10.5px',
    fontWeight: 600,
    transition: 'all 0.15s ease'
  },
  channelDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%'
  },
  rightGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    flexShrink: 0
  },
  selectWrapper: {
    position: 'relative'
  },
  selectSmall: {
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    fontSize: '11px',
    padding: '2px 6px',
    outline: 'none',
    cursor: 'pointer'
  },
  iconBtn: {
    background: 'none',
    border: 'none',
    padding: '4px',
    borderRadius: '4px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#c9d1d9',
    fontSize: '10px',
    fontWeight: 600,
    gap: '3px'
  },
  canvasWrapper: {
    flex: 1,
    position: 'relative',
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    cursor: 'crosshair'
  },
  canvas: {
    display: 'block',
    width: '100%',
    height: '100%'
  }
};
