import React, { useState, useEffect } from 'react';
import { Search, RefreshCw, Cpu, Hexagon } from 'lucide-react';

interface MemoryViewerProps {
  isPaused: boolean;
}

export const MemoryViewer: React.FC<MemoryViewerProps> = ({ isPaused }) => {
  const [address, setAddress] = useState('0x20000000');
  const [size, setSize] = useState(256);
  const [hexData, setHexData] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchMemory = async () => {
    const cleanAddr = address.trim();
    if (!cleanAddr) {
      setErrorMsg('Please specify a valid memory address (e.g. 0x20000000)');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/debug/read-memory-block', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: cleanAddr, size: Math.min(Math.max(size, 16), 1024) })
      });
      const data = await res.json();
      if (data && data.success && typeof data.hexData === 'string') {
        setHexData(data.hexData);
        setErrorMsg(null);
      } else {
        setHexData(null);
        setErrorMsg(data.error || 'Cannot read memory at this address (unmapped RAM or target bus fault).');
      }
    } catch (err: any) {
      setHexData(null);
      setErrorMsg(err?.message || 'Network error communicating with debug server.');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isPaused) {
      fetchMemory();
    }
  }, [isPaused]);

  // Format raw hex string into a classic hex editor view
  const renderHexGrid = () => {
    try {
      if (errorMsg) {
        return (
          <div style={{ color: '#f85149', padding: '16px', backgroundColor: '#211215', borderRadius: '6px', border: '1px solid #da3633', margin: '8px' }}>
            ⚠️ {errorMsg}
          </div>
        );
      }

      if (!hexData || typeof hexData !== 'string' || hexData.length === 0) {
        return <div style={{ color: '#8b949e', padding: '16px' }}>No memory data available. Ensure target execution is paused and address is valid.</div>;
      }

      const rows = [];
      const bytesPerRow = 16;
      
      // Calculate base address integer to display row addresses
      let baseAddr = parseInt(address, 16);
      if (isNaN(baseAddr)) baseAddr = 0;

      for (let i = 0; i < hexData.length; i += bytesPerRow * 2) {
        const rowHex = hexData.slice(i, i + bytesPerRow * 2);
        const bytes = [];
        let ascii = '';

        for (let j = 0; j < rowHex.length; j += 2) {
          const byteStr = rowHex.slice(j, j + 2);
          bytes.push(byteStr);
          
          const byteInt = parseInt(byteStr, 16);
          if (!isNaN(byteInt) && byteInt >= 32 && byteInt <= 126) {
            ascii += String.fromCharCode(byteInt);
          } else {
            ascii += '.';
          }
        }

        const rowAddr = (baseAddr + (i / 2)).toString(16).padStart(8, '0').toUpperCase();

        rows.push(
          <div key={i} style={{ display: 'flex', fontFamily: 'monospace', fontSize: '12px', padding: '2px 0', borderBottom: '1px solid var(--border-subtle)' }}>
            <div style={{ color: 'var(--color-accent)', width: '80px', flexShrink: 0 }}>0x{rowAddr}</div>
            <div style={{ color: 'var(--text-primary)', display: 'flex', flex: 1, gap: '8px' }}>
              {/* Left 8 bytes */}
              <div style={{ display: 'flex', gap: '4px', width: '130px' }}>
                {bytes.slice(0, 8).map((b, idx) => <span key={idx}>{b}</span>)}
              </div>
              {/* Right 8 bytes */}
              <div style={{ display: 'flex', gap: '4px', width: '130px' }}>
                {bytes.slice(8, 16).map((b, idx) => <span key={idx}>{b}</span>)}
              </div>
            </div>
            <div style={{ color: '#2da44e', width: '140px', paddingLeft: '8px', flexShrink: 0, overflow: 'hidden' }}>
              {ascii}
            </div>
          </div>
        );
      }

      return rows;
    } catch (err: any) {
      return (
        <div style={{ color: '#f85149', padding: '16px' }}>
          Error rendering memory view: {err?.message}
        </div>
      );
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: 'var(--bg-app)' }}>
      <div style={{ display: 'flex', alignItems: 'center', padding: '8px', borderBottom: '1px solid var(--border-color)', gap: '8px', backgroundColor: 'var(--bg-surface)' }}>
        <Hexagon size={16} color="var(--color-accent)" />
        <span style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '13px' }}>Memory Inspector</span>
        <div style={{ flex: 1 }} />
        <input 
          type="text" 
          value={address}
          onChange={e => setAddress(e.target.value)}
          placeholder="0x20000000"
          style={{ 
            backgroundColor: 'var(--bg-app)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', 
            padding: '4px 8px', borderRadius: '4px', fontSize: '12px', width: '120px'
          }}
        />
        <select 
          value={size}
          onChange={e => setSize(Number(e.target.value))}
          style={{ 
            backgroundColor: 'var(--bg-app)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', 
            padding: '4px 8px', borderRadius: '4px', fontSize: '12px'
          }}
        >
          <option value={128}>128 Bytes</option>
          <option value={256}>256 Bytes</option>
          <option value={512}>512 Bytes</option>
          <option value={1024}>1024 Bytes</option>
        </select>
        <button 
          onClick={fetchMemory}
          disabled={loading || !isPaused}
          style={{ 
            backgroundColor: 'var(--bg-surface-secondary)', border: '1px solid var(--border-color)', color: (loading || !isPaused) ? 'var(--text-secondary)' : 'var(--text-primary)', 
            padding: '4px 8px', borderRadius: '4px', cursor: (loading || !isPaused) ? 'not-allowed' : 'pointer',
            display: 'flex', alignItems: 'center', gap: '4px'
          }}
        >
          {loading ? <RefreshCw size={13} className="spin" /> : <Search size={13} />}
          Read
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 16px' }}>
        {!isPaused && !hexData ? (
          <div style={{ color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', gap: '16px' }}>
            <Cpu size={32} opacity={0.5} />
            Pause execution in GDB to inspect hardware memory.
          </div>
        ) : (
          renderHexGrid()
        )}
      </div>
    </div>
  );
};
