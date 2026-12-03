import React, { useState } from 'react';
import { X, Layers, Plus, Trash2, Save, Download, RefreshCw, Cpu, Check, AlertCircle } from 'lucide-react';

export interface EspPartition {
  name: string;
  type: 'app' | 'data';
  subtype: string;
  offset: string;
  size: string;
  flags?: string;
}

interface PartitionTableModalProps {
  isOpen: boolean;
  onClose: () => void;
  target?: string;
  onSavePartitions?: (partitions: EspPartition[]) => void;
}

export const PartitionTableModal: React.FC<PartitionTableModalProps> = ({
  isOpen,
  onClose,
  target = 'ESP32_WROOM_32',
  onSavePartitions
}) => {
  const [flashSizeMb, setFlashSizeMb] = useState<number>(4);
  const [partitions, setPartitions] = useState<EspPartition[]>([
    { name: 'nvs', type: 'data', subtype: 'nvs', offset: '0x9000', size: '0x6000' },
    { name: 'phy_init', type: 'data', subtype: 'phy', offset: '0xf000', size: '0x1000' },
    { name: 'factory', type: 'app', subtype: 'factory', offset: '0x10000', size: '0x1E0000' },
    { name: 'storage', type: 'data', subtype: 'spiffs', offset: '0x1F0000', size: '0x210000' }
  ]);
  const [saveSuccess, setSaveSuccess] = useState(false);

  if (!isOpen) return null;

  const loadPreset = (preset: 'default_4mb' | 'ota_4mb' | 'spiffs_8mb') => {
    if (preset === 'ota_4mb') {
      setFlashSizeMb(4);
      setPartitions([
        { name: 'nvs', type: 'data', subtype: 'nvs', offset: '0x9000', size: '0x4000' },
        { name: 'otadata', type: 'data', subtype: 'otadata', offset: '0xd000', size: '0x2000' },
        { name: 'phy_init', type: 'data', subtype: 'phy', offset: '0xf000', size: '0x1000' },
        { name: 'ota_0', type: 'app', subtype: 'ota_0', offset: '0x10000', size: '0x180000' },
        { name: 'ota_1', type: 'app', subtype: 'ota_1', offset: '0x190000', size: '0x180000' },
        { name: 'storage', type: 'data', subtype: 'spiffs', offset: '0x310000', size: '0xF0000' }
      ]);
    } else if (preset === 'spiffs_8mb') {
      setFlashSizeMb(8);
      setPartitions([
        { name: 'nvs', type: 'data', subtype: 'nvs', offset: '0x9000', size: '0x6000' },
        { name: 'phy_init', type: 'data', subtype: 'phy', offset: '0xf000', size: '0x1000' },
        { name: 'factory', type: 'app', subtype: 'factory', offset: '0x10000', size: '0x300000' },
        { name: 'storage', type: 'data', subtype: 'spiffs', offset: '0x310000', size: '0x4F0000' }
      ]);
    } else {
      setFlashSizeMb(4);
      setPartitions([
        { name: 'nvs', type: 'data', subtype: 'nvs', offset: '0x9000', size: '0x6000' },
        { name: 'phy_init', type: 'data', subtype: 'phy', offset: '0xf000', size: '0x1000' },
        { name: 'factory', type: 'app', subtype: 'factory', offset: '0x10000', size: '0x1E0000' },
        { name: 'storage', type: 'data', subtype: 'spiffs', offset: '0x1F0000', size: '0x210000' }
      ]);
    }
  };

  const handleAddPartition = () => {
    setPartitions([
      ...partitions,
      { name: 'custom', type: 'data', subtype: 'spiffs', offset: '0x300000', size: '0x100000' }
    ]);
  };

  const handleRemovePartition = (index: number) => {
    setPartitions(partitions.filter((_, i) => i !== index));
  };

  const handleUpdatePartition = (index: number, field: keyof EspPartition, val: string) => {
    const updated = [...partitions];
    (updated[index] as any)[field] = val;
    setPartitions(updated);
  };

  const handleSave = () => {
    setSaveSuccess(true);
    if (onSavePartitions) onSavePartitions(partitions);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 600);
  };

  const getPartitionColor = (p: EspPartition) => {
    if (p.type === 'app') return '#58a6ff';
    if (p.subtype === 'nvs') return '#bc8cff';
    if (p.subtype === 'phy') return '#d29922';
    if (p.subtype === 'spiffs' || p.subtype === 'littlefs') return '#7ee787';
    return '#8b949e';
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Layers size={18} color="#58a6ff" />
            <h3 style={styles.title}>ESP32 Partition Table Configuration</h3>
            <span style={styles.badge}>{target}</span>
          </div>
          <button onClick={onClose} style={styles.closeBtn}>
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div style={styles.body}>
          {/* Preset Bar */}
          <div style={styles.presetBar}>
            <span style={{ fontSize: '11px', color: '#8b949e', fontWeight: 600 }}>PRESETS:</span>
            <button onClick={() => loadPreset('default_4mb')} style={styles.presetBtn}>
              Default 4MB (SPIFFS)
            </button>
            <button onClick={() => loadPreset('ota_4mb')} style={styles.presetBtn}>
              Dual OTA 4MB (App0 + App1)
            </button>
            <button onClick={() => loadPreset('spiffs_8mb')} style={styles.presetBtn}>
              Large 8MB / 16MB Storage
            </button>
          </div>

          {/* Visual Memory Allocation Bar */}
          <div style={styles.visualBarContainer}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#8b949e', marginBottom: 6 }}>
              <span>Flash Memory Map: 0x00000000</span>
              <span>Total: {flashSizeMb} MB</span>
            </div>
            <div style={styles.memoryBar}>
              <div style={{ width: '3%', backgroundColor: '#f85149' }} title="Bootloader (0x1000)" />
              {partitions.map((p, idx) => (
                <div
                  key={idx}
                  style={{
                    flex: p.type === 'app' ? 4 : 1,
                    backgroundColor: getPartitionColor(p),
                    borderRight: '1px solid #161b22',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '9.5px',
                    fontWeight: 600,
                    color: '#ffffff',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    padding: '0 2px'
                  }}
                  title={`${p.name} (${p.subtype}) - ${p.offset} [${p.size}]`}
                >
                  {p.name}
                </div>
              ))}
            </div>
          </div>

          {/* Partition Table */}
          <table style={styles.table}>
            <thead>
              <tr style={styles.thRow}>
                <th style={styles.th}>Name</th>
                <th style={styles.th}>Type</th>
                <th style={styles.th}>Subtype</th>
                <th style={styles.th}>Offset</th>
                <th style={styles.th}>Size</th>
                <th style={styles.th}>Action</th>
              </tr>
            </thead>
            <tbody>
              {partitions.map((p, idx) => (
                <tr key={idx} style={styles.tr}>
                  <td style={styles.td}>
                    <input
                      type="text"
                      value={p.name}
                      onChange={(e) => handleUpdatePartition(idx, 'name', e.target.value)}
                      style={styles.input}
                    />
                  </td>
                  <td style={styles.td}>
                    <select
                      value={p.type}
                      onChange={(e) => handleUpdatePartition(idx, 'type', e.target.value as any)}
                      style={styles.select}
                    >
                      <option value="app">app</option>
                      <option value="data">data</option>
                    </select>
                  </td>
                  <td style={styles.td}>
                    <input
                      type="text"
                      value={p.subtype}
                      onChange={(e) => handleUpdatePartition(idx, 'subtype', e.target.value)}
                      style={styles.input}
                    />
                  </td>
                  <td style={styles.td}>
                    <input
                      type="text"
                      value={p.offset}
                      onChange={(e) => handleUpdatePartition(idx, 'offset', e.target.value)}
                      style={styles.input}
                    />
                  </td>
                  <td style={styles.td}>
                    <input
                      type="text"
                      value={p.size}
                      onChange={(e) => handleUpdatePartition(idx, 'size', e.target.value)}
                      style={styles.input}
                    />
                  </td>
                  <td style={styles.td}>
                    <button
                      onClick={() => handleRemovePartition(idx)}
                      style={styles.delBtn}
                      title="Delete Partition"
                    >
                      <Trash2 size={12} color="#f85149" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <button onClick={handleAddPartition} style={styles.addBtn}>
            <Plus size={13} style={{ marginRight: 4 }} /> Add Partition
          </button>
        </div>

        {/* Footer */}
        <div style={styles.footer}>
          <button onClick={onClose} style={styles.cancelBtn}>
            Cancel
          </button>
          <button onClick={handleSave} style={styles.saveBtn}>
            {saveSuccess ? (
              <>
                <Check size={14} style={{ marginRight: 6 }} /> Saved!
              </>
            ) : (
              <>
                <Save size={14} style={{ marginRight: 6 }} /> Apply Partition Table
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10000,
    backdropFilter: 'blur(3px)'
  },
  modal: {
    backgroundColor: 'var(--bg-surface, #161b22)',
    border: '1px solid var(--border-color, #30363d)',
    borderRadius: '10px',
    width: '680px',
    maxWidth: '92vw',
    maxHeight: '88vh',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 20px 48px rgba(0,0,0,0.8)'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 16px',
    borderBottom: '1px solid var(--border-color, #30363d)'
  },
  title: {
    margin: 0,
    fontSize: '14px',
    fontWeight: 600,
    color: '#ffffff'
  },
  badge: {
    fontSize: '10px',
    padding: '2px 6px',
    borderRadius: '4px',
    backgroundColor: 'rgba(56, 139, 253, 0.15)',
    color: '#58a6ff',
    border: '1px solid rgba(56, 139, 253, 0.3)'
  },
  closeBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    color: '#8b949e',
    cursor: 'pointer',
    padding: '4px'
  },
  body: {
    padding: '16px',
    overflowY: 'auto',
    flex: 1
  },
  presetBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '14px'
  },
  presetBtn: {
    backgroundColor: 'rgba(56, 139, 253, 0.1)',
    border: '1px solid rgba(56, 139, 253, 0.3)',
    color: '#58a6ff',
    fontSize: '11px',
    padding: '4px 8px',
    borderRadius: '4px',
    cursor: 'pointer'
  },
  visualBarContainer: {
    marginBottom: '16px',
    backgroundColor: 'var(--bg-app, #0d1117)',
    padding: '10px',
    borderRadius: '6px',
    border: '1px solid var(--border-subtle, #21262d)'
  },
  memoryBar: {
    height: '22px',
    display: 'flex',
    borderRadius: '4px',
    overflow: 'hidden',
    border: '1px solid #30363d'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    marginBottom: '12px',
    fontSize: '11.5px'
  },
  thRow: {
    backgroundColor: 'var(--bg-app, #0d1117)'
  },
  th: {
    textAlign: 'left',
    padding: '6px 8px',
    color: '#8b949e',
    fontWeight: 600,
    borderBottom: '1px solid #30363d'
  },
  tr: {
    borderBottom: '1px solid #21262d'
  },
  td: {
    padding: '4px 6px'
  },
  input: {
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    color: '#ffffff',
    padding: '4px 6px',
    borderRadius: '4px',
    fontSize: '11px',
    width: '100%',
    boxSizing: 'border-box'
  },
  select: {
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    color: '#ffffff',
    padding: '4px 6px',
    borderRadius: '4px',
    fontSize: '11px',
    width: '100%'
  },
  delBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: '4px'
  },
  addBtn: {
    backgroundColor: 'transparent',
    border: '1px dashed #30363d',
    color: '#58a6ff',
    width: '100%',
    padding: '6px',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '11.5px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  footer: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '8px',
    padding: '12px 16px',
    borderTop: '1px solid var(--border-color, #30363d)'
  },
  cancelBtn: {
    backgroundColor: 'transparent',
    border: '1px solid #30363d',
    color: '#c9d1d9',
    padding: '6px 12px',
    borderRadius: '5px',
    cursor: 'pointer',
    fontSize: '12px'
  },
  saveBtn: {
    backgroundColor: '#238636',
    border: 'none',
    color: '#ffffff',
    padding: '6px 14px',
    borderRadius: '5px',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center'
  }
};
