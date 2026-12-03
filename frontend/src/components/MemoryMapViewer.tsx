import React, { useState } from 'react';
import { 
  HardDrive, Cpu, Layers, Search, PieChart, 
  BarChart3, Database, FileCode, CheckCircle2 
} from 'lucide-react';
import { MemoryMapAnalysis, BuildJob } from '../types';

interface MemoryMapViewerProps {
  activeJob: BuildJob | null;
  memoryMap?: MemoryMapAnalysis | null;
  isDebugging?: boolean;
}

export const MemoryMapViewer: React.FC<MemoryMapViewerProps> = ({ activeJob, memoryMap: propMemoryMap, isDebugging = false }) => {
  const [activeTab, setActiveTab] = useState<'static' | 'interactive'>('static');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'flash' | 'ram'>('all');

  const memoryMap = propMemoryMap || activeJob?.memoryMap;

  if (!memoryMap) {
    return (
      <div style={styles.emptyContainer}>
        <HardDrive size={32} color="#30363d" style={{ marginBottom: 12 }} />
        <h4 style={{ margin: '0 0 6px 0', color: '#f0f6fc', fontSize: '14px' }}>No Memory Map Data Available</h4>
        <p style={{ margin: 0, color: '#8b949e', fontSize: '12px', maxWidth: '400px', textAlign: 'center' }}>
          Build your project to generate and parse the GNU Linker (<code>.map</code>) file to view Flash and SRAM memory consumption.
        </p>
      </div>
    );
  }

  const filteredSymbols = (memoryMap.topSymbols || []).filter((s) =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.file && s.file.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const formatBytes = (bytes: number) => {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${bytes} B`;
  };

  return (
    <div style={styles.container}>
      <div style={styles.tabHeader}>
        <button
          style={{ ...styles.tabBtn, ...(activeTab === 'static' ? styles.tabBtnActive : {}) }}
          onClick={() => setActiveTab('static')}
        >
          <PieChart size={13} color={activeTab === 'static' ? '#58a6ff' : '#8b949e'} />
          <span>Static Map Analysis (.map)</span>
        </button>
        <button
          style={{ ...styles.tabBtn, ...(activeTab === 'interactive' ? styles.tabBtnActive : {}) }}
          onClick={() => setActiveTab('interactive')}
        >
          <Search size={13} color={activeTab === 'interactive' ? '#d29922' : '#8b949e'} />
          <span>Interactive Memory Examiner</span>
        </button>
      </div>

      <div style={styles.content}>
        {activeTab === 'static' && (
          <div style={styles.staticView}>
            {/* Top Memory Gauge Overview */}
      <div style={styles.gaugeRow}>
        {/* Flash ROM Gauge */}
        <div style={styles.gaugeCard}>
          <div style={styles.gaugeHeader}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <HardDrive size={15} color="#58a6ff" />
              <span style={styles.gaugeTitle}>Flash ROM (Code &amp; Constants)</span>
            </div>
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#58a6ff' }}>
              {memoryMap.flashPercent}%
            </span>
          </div>

          <div style={styles.progressBarBg}>
            <div
              style={{
                ...styles.progressBarFill,
                width: `${Math.min(100, memoryMap.flashPercent)}%`,
                backgroundColor: memoryMap.flashPercent > 90 ? '#f85149' : memoryMap.flashPercent > 70 ? '#d29922' : '#58a6ff'
              }}
            />
          </div>

          <div style={styles.gaugeDetails}>
            <span>Used: <b>{formatBytes(memoryMap.usedFlash)}</b></span>
            <span>Total: <b>{formatBytes(memoryMap.totalFlash)}</b></span>
            <span>Free: <b>{formatBytes(memoryMap.freeFlash)}</b></span>
          </div>
        </div>

        {/* SRAM Gauge */}
        <div style={styles.gaugeCard}>
          <div style={styles.gaugeHeader}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Database size={15} color="#7ee787" />
              <span style={styles.gaugeTitle}>SRAM (Variables &amp; Heap/Stack)</span>
            </div>
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#7ee787' }}>
              {memoryMap.ramPercent}%
            </span>
          </div>

          <div style={styles.progressBarBg}>
            <div
              style={{
                ...styles.progressBarFill,
                width: `${Math.min(100, memoryMap.ramPercent)}%`,
                backgroundColor: memoryMap.ramPercent > 90 ? '#f85149' : memoryMap.ramPercent > 70 ? '#d29922' : '#7ee787'
              }}
            />
          </div>

          <div style={styles.gaugeDetails}>
            <span>Used: <b>{formatBytes(memoryMap.usedRam)}</b></span>
            <span>Total: <b>{formatBytes(memoryMap.totalRam)}</b></span>
            <span>Free: <b>{formatBytes(memoryMap.freeRam)}</b></span>
          </div>
        </div>
      </div>

      {/* Segment Distribution Bar */}
      <div style={styles.segmentCard}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#8b949e', textTransform: 'uppercase' }}>
            Memory Segment Distribution
          </span>
          <div style={styles.legend}>
            <span style={styles.legendItem}><span style={{ ...styles.legendDot, backgroundColor: '#58a6ff' }} /> .text (Code)</span>
            <span style={styles.legendItem}><span style={{ ...styles.legendDot, backgroundColor: '#bc8cff' }} /> .rodata (Const)</span>
            <span style={styles.legendItem}><span style={{ ...styles.legendDot, backgroundColor: '#d29922' }} /> .data (Init)</span>
            <span style={styles.legendItem}><span style={{ ...styles.legendDot, backgroundColor: '#7ee787' }} /> .bss (Zero)</span>
          </div>
        </div>

        <div style={styles.multiBar}>
          {memoryMap.sections.map((sec, i) => (
            <div
              key={i}
              style={{
                height: '100%',
                width: `${Math.max(4, (sec.size / Math.max(1, memoryMap.usedFlash + memoryMap.usedRam)) * 100)}%`,
                backgroundColor:
                  sec.name.includes('.text') ? '#58a6ff' :
                  sec.name.includes('.rodata') ? '#bc8cff' :
                  sec.name.includes('.data') ? '#d29922' : '#7ee787',
                position: 'relative'
              }}
              title={`${sec.name}: ${formatBytes(sec.size)} (${sec.address})`}
            />
          ))}
        </div>
      </div>

      {/* Symbol & Object Breakdown Table */}
      <div style={styles.tableCard}>
        <div style={styles.tableHeaderRow}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#8b949e', textTransform: 'uppercase' }}>
            Top Memory Footprint Symbols ({filteredSymbols.length})
          </span>

          <div style={styles.searchBox}>
            <Search size={12} color="#8b949e" style={{ marginRight: 6 }} />
            <input
              type="text"
              placeholder="Filter symbol or object file..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={styles.searchInput}
            />
          </div>
        </div>

        <div style={styles.tableWrapper}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Symbol Name</th>
                <th style={styles.th}>Size</th>
                <th style={styles.th}>Address</th>
                <th style={styles.th}>Object / Source File</th>
              </tr>
            </thead>
            <tbody>
              {filteredSymbols.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ ...styles.td, textAlign: 'center', color: '#8b949e', fontStyle: 'italic' }}>
                    No symbols match filter.
                  </td>
                </tr>
              ) : (
                filteredSymbols.map((sym, i) => (
                  <tr key={i} style={styles.tr}>
                    <td style={{ ...styles.td, color: '#58a6ff', fontWeight: 600 }}>{sym.name}</td>
                    <td style={{ ...styles.td, color: '#7ee787', fontFamily: 'monospace', fontWeight: 700 }}>
                      {formatBytes(sym.size)}
                    </td>
                    <td style={{ ...styles.td, color: '#d29922', fontFamily: 'monospace', fontSize: '11px' }}>
                      {sym.address}
                    </td>
                    <td style={{ ...styles.td, color: '#8b949e', fontSize: '11px' }}>
                      {sym.file || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )}

        {activeTab === 'interactive' && (
          <MemoryExaminer isDebugging={isDebugging} />
        )}
      </div>
    </div>
  );
};

const MemoryExaminer: React.FC<{ isDebugging: boolean }> = ({ isDebugging }) => {
  const [addressInput, setAddressInput] = useState('');
  const [stride, setStride] = useState<1 | 2 | 4>(4);
  const [rows, setRows] = useState<number>(16);
  const [memoryData, setMemoryData] = useState<{ addr: string; hex: string[]; ascii: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleReadMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDebugging) {
      setErrorMsg('Active GDB debugging session required to read live memory.');
      return;
    }
    setErrorMsg('');
    setLoading(true);
    try {
      let baseAddr = parseInt(addressInput, 16);
      if (isNaN(baseAddr)) {
        const res = await fetch('/api/debug/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ expression: `&${addressInput}` })
        });
        const data = await res.json();
        if (data.success && data.value) {
          const match = data.value.match(/(0x[0-9a-fA-F]+)/);
          if (match) baseAddr = parseInt(match[1], 16);
          else throw new Error('Symbol not found');
        } else {
          throw new Error('Symbol not found');
        }
      }

      const newData = [];
      const cols = 16 / stride;

      for (let r = 0; r < rows; r++) {
        const rowAddr = baseAddr + (r * 16);
        const hex = [];
        let asciiStr = '';
        
        for (let c = 0; c < cols; c++) {
          const cellAddr = rowAddr + (c * stride);
          const res = await fetch(`/api/svd/read?address=${cellAddr}&size=${stride}`);
          const data = await res.json();
          if (data.success && data.value !== null) {
            let hexStr = data.value.toString(16).padStart(stride * 2, '0').toUpperCase();
            hex.push(hexStr);
            for (let b = 0; b < stride; b++) {
              const byte = (data.value >> (b * 8)) & 0xFF;
              asciiStr += (byte >= 32 && byte <= 126) ? String.fromCharCode(byte) : '.';
            }
          } else {
            hex.push('??'.repeat(stride));
            asciiStr += '.'.repeat(stride);
          }
        }
        
        newData.push({
          addr: `0x${rowAddr.toString(16).padStart(8, '0').toUpperCase()}`,
          hex,
          ascii: asciiStr
        });
      }
      setMemoryData(newData);
    } catch (err: any) {
      setErrorMsg(`Error reading memory: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.examinerContainer}>
      <form onSubmit={handleReadMemory} style={styles.examinerForm}>
        <div style={styles.formGroup}>
          <label style={styles.formLabel}>Address or Symbol:</label>
          <input 
            type="text" 
            value={addressInput}
            onChange={e => setAddressInput(e.target.value)}
            placeholder="e.g. 0x20000000"
            style={styles.examinerInput}
          />
        </div>
        <div style={styles.formGroup}>
          <label style={styles.formLabel}>Stride:</label>
          <select value={stride} onChange={e => setStride(Number(e.target.value) as any)} style={styles.examinerInput}>
            <option value={1}>8-bit</option>
            <option value={2}>16-bit</option>
            <option value={4}>32-bit</option>
          </select>
        </div>
        <div style={styles.formGroup}>
          <label style={styles.formLabel}>Rows:</label>
          <select value={rows} onChange={e => setRows(Number(e.target.value))} style={styles.examinerInput}>
            <option value={8}>8</option>
            <option value={16}>16</option>
            <option value={32}>32</option>
          </select>
        </div>
        <button type="submit" disabled={loading} style={{ ...styles.tabBtn, backgroundColor: '#238636', color: 'white', borderRadius: '4px' }}>
          {loading ? 'Reading...' : 'Examine'}
        </button>
      </form>
      {errorMsg && <div style={{ color: '#f85149', fontSize: '12px', padding: '8px' }}>{errorMsg}</div>}
      <div style={styles.hexView}>
        {memoryData.map((row, i) => (
          <div key={i} style={styles.hexRow}>
            <span style={styles.hexAddr}>{row.addr}</span>
            <span style={styles.hexData}>
              {row.hex.map((h, j) => <span key={j} style={styles.hexCell}>{h}</span>)}
            </span>
            <span style={styles.hexAscii}>{row.ascii}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: { height: '100%', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-app)', overflow: 'hidden' },
  tabHeader: { display: 'flex', backgroundColor: 'var(--bg-surface)', borderBottom: '1px solid var(--border-color)', padding: '0 8px', height: '34px', alignItems: 'center' },
  tabBtn: { display: 'flex', alignItems: 'center', gap: '6px', padding: '0 12px', height: '100%', backgroundColor: 'transparent', border: 'none', borderBottom: '2px solid transparent', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 600, cursor: 'pointer' },
  tabBtnActive: { color: 'var(--color-accent)', borderBottom: '2px solid var(--color-accent)' },
  content: { flex: 1, overflow: 'hidden', position: 'relative' },
  staticView: { padding: '12px', height: '100%', overflowY: 'auto', boxSizing: 'border-box' },
  emptyContainer: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '32px' },
  gaugeRow: { display: 'flex', gap: '12px', marginBottom: '16px' },
  gaugeCard: { flex: 1, backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '12px' },
  gaugeHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' },
  gaugeTitle: { fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' },
  progressBarBg: { height: '6px', backgroundColor: 'var(--bg-app)', borderRadius: '3px', overflow: 'hidden', marginBottom: '12px', border: '1px solid var(--border-color)' },
  progressBarFill: { height: '100%', transition: 'width 0.3s ease' },
  gaugeDetails: { display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-secondary)' },
  segmentCard: { backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '12px', marginBottom: '16px' },
  legend: { display: 'flex', gap: '12px' },
  legendItem: { fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' },
  legendDot: { width: '8px', height: '8px', borderRadius: '2px' },
  multiBar: { height: '12px', display: 'flex', borderRadius: '2px', overflow: 'hidden', backgroundColor: 'var(--bg-app)', border: '1px solid var(--border-color)' },
  tableCard: { backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)', borderRadius: '6px', overflow: 'hidden', flex: 1, display: 'flex', flexDirection: 'column' },
  tableHeaderRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg-app)' },
  searchBox: { display: 'flex', alignItems: 'center', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)', borderRadius: '4px', padding: '2px 8px', width: '200px' },
  searchInput: { backgroundColor: 'transparent', border: 'none', color: 'var(--text-primary)', fontSize: '12px', outline: 'none', width: '100%' },
  examinerInput: { backgroundColor: 'var(--bg-app)', border: '1px solid var(--border-color)', borderRadius: '4px', color: 'var(--text-primary)', fontSize: '12px', padding: '4px 8px', outline: 'none' },
  tableContainer: { overflowY: 'auto', flex: 1 },
  table: { width: '100%', borderCollapse: 'collapse', textAlign: 'left' },
  th: { fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', padding: '6px 12px', borderBottom: '1px solid var(--border-color)', position: 'sticky', top: 0, backgroundColor: 'var(--bg-surface)' },
  tr: { borderBottom: '1px solid var(--border-subtle)' },
  td: { fontSize: '12px', color: 'var(--text-primary)', padding: '6px 12px', fontFamily: 'Consolas, monospace' },
  examinerContainer: { display: 'flex', flexDirection: 'column', height: '100%', padding: '12px', boxSizing: 'border-box' },
  examinerForm: { display: 'flex', gap: '12px', alignItems: 'flex-end', marginBottom: '16px' },
  formGroup: { display: 'flex', flexDirection: 'column', gap: '4px' },
  formLabel: { fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' },
  hexView: { flex: 1, overflowY: 'auto', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '12px', fontFamily: 'Consolas, monospace', fontSize: '12px' },
  hexRow: { display: 'flex', alignItems: 'center', padding: '2px 0', gap: '16px' },
  hexAddr: { color: 'var(--text-secondary)', userSelect: 'none' },
  hexData: { flex: 1, display: 'flex', gap: '8px', color: 'var(--color-accent)' },
  hexCell: { width: '40px', textAlign: 'center' },
  hexAscii: { color: '#2da44e', width: '150px' }
};
