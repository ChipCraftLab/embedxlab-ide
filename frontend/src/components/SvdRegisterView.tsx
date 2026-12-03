import React, { useState, useEffect } from 'react';
import { 
  Cpu, Search, RefreshCw, Edit3, Check, X, 
  ChevronRight, ChevronDown, Layers, Terminal, AlertCircle, Sparkles 
} from 'lucide-react';
import { SvdPeripheral, SvdRegister, SvdField } from '../types';
import { fetchSvdPeripherals, readSvdRegister, writeSvdRegister } from '../api';

interface SvdRegisterViewProps {
  target: string;
  isDebugging: boolean;
}

export const SvdRegisterView: React.FC<SvdRegisterViewProps> = ({ target, isDebugging }) => {
  const [peripherals, setPeripherals] = useState<SvdPeripheral[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedPeripheral, setSelectedPeripheral] = useState<SvdPeripheral | null>(null);
  const [selectedRegister, setSelectedRegister] = useState<SvdRegister | null>(null);
  const [registerValues, setRegisterValues] = useState<{ [addr: number]: number }>({});
  const [editingField, setEditingField] = useState<{ fieldName: string; value: string } | null>(null);
  const [actionStatus, setActionStatus] = useState<string>('');

  useEffect(() => {
    async function loadPeripherals() {
      setLoading(true);
      try {
        const list = await fetchSvdPeripherals(target);
        setPeripherals(list);
        if (list.length > 0) {
          setSelectedPeripheral(list[0]);
          if (list[0].registers.length > 0) {
            setSelectedRegister(list[0].registers[0]);
          }
        }
      } catch (err) {
        console.error('Failed to load SVD peripherals:', err);
      } finally {
        setLoading(false);
      }
    }
    loadPeripherals();
  }, [target]);

  const filteredPeripherals = peripherals.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.groupName && p.groupName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleReadRegister = async (reg: SvdRegister) => {
    if (!isDebugging) {
      setActionStatus('Live reading requires an active GDB debug session.');
      setTimeout(() => setActionStatus(''), 3000);
      return;
    }
    try {
      const res = await readSvdRegister(reg.absoluteAddress, reg.size / 8 || 4);
      if (res.success && res.value !== null) {
        setRegisterValues((prev) => ({ ...prev, [reg.absoluteAddress]: res.value! }));
        setActionStatus(`Read 0x${res.value.toString(16).toUpperCase()} from ${reg.name}`);
      } else {
        setActionStatus(`Failed to read ${reg.name}`);
      }
    } catch (err: any) {
      setActionStatus(`Error reading register: ${err.message}`);
    }
    setTimeout(() => setActionStatus(''), 3000);
  };

  const handleWriteField = async (reg: SvdRegister, field: SvdField, newVal: number) => {
    if (!isDebugging) {
      setActionStatus('Writing requires an active GDB debug session.');
      setTimeout(() => setActionStatus(''), 3000);
      return;
    }

    const currentRegVal = registerValues[reg.absoluteAddress] !== undefined ? registerValues[reg.absoluteAddress] : reg.resetValue;
    const mask = ((1 << field.bitWidth) - 1) << field.bitOffset;
    const shiftedVal = (newVal & ((1 << field.bitWidth) - 1)) << field.bitOffset;
    const updatedRegVal = ((currentRegVal & ~mask) | shiftedVal) >>> 0;

    try {
      const res = await writeSvdRegister(reg.absoluteAddress, updatedRegVal, reg.size / 8 || 4);
      if (res.success) {
        setRegisterValues((prev) => ({ ...prev, [reg.absoluteAddress]: updatedRegVal }));
        setActionStatus(`Updated ${field.name} to 0x${newVal.toString(16).toUpperCase()} (Reg: 0x${updatedRegVal.toString(16).toUpperCase()})`);
        setEditingField(null);
      } else {
        setActionStatus(`Failed to write ${field.name}`);
      }
    } catch (err: any) {
      setActionStatus(`Write error: ${err.message}`);
    }
    setTimeout(() => setActionStatus(''), 3000);
  };

  const currentVal = selectedRegister
    ? (registerValues[selectedRegister.absoluteAddress] !== undefined
        ? registerValues[selectedRegister.absoluteAddress]
        : selectedRegister.resetValue)
    : 0;

  const toBinary32 = (num: number) => {
    const bin = (num >>> 0).toString(2).padStart(32, '0');
    return `${bin.slice(0, 8)} ${bin.slice(8, 16)} ${bin.slice(16, 24)} ${bin.slice(24, 32)}`;
  };

  return (
    <div style={styles.container}>
      {/* LEFT SIDEBAR: PERIPHERAL TREE */}
      <div style={styles.periphSidebar}>
        <div style={styles.searchBox}>
          <Search size={13} color="#8b949e" style={{ marginRight: 6 }} />
          <input
            type="text"
            placeholder="Filter peripherals (e.g. GPIO, RCC)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={styles.searchInput}
          />
        </div>

        <div style={styles.periphList}>
          {loading ? (
            <div style={styles.emptyNotice}>Loading SVD peripheral maps for {target}...</div>
          ) : filteredPeripherals.length === 0 ? (
            <div style={styles.emptyNotice}>No peripherals found matching "{searchQuery}".</div>
          ) : (
            filteredPeripherals.map((p) => (
              <div
                key={p.name}
                onClick={() => {
                  setSelectedPeripheral(p);
                  if (p.registers.length > 0) setSelectedRegister(p.registers[0]);
                }}
                style={{
                  ...styles.periphItem,
                  backgroundColor: selectedPeripheral?.name === p.name ? 'var(--bg-hover)' : 'transparent',
                  borderLeft: selectedPeripheral?.name === p.name ? '3px solid var(--color-accent)' : '3px solid transparent'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Cpu size={13} color={selectedPeripheral?.name === p.name ? 'var(--color-accent)' : 'var(--text-secondary)'} />
                  <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>{p.name}</span>
                </div>
                <span style={styles.addrTag}>0x{p.baseAddress.toString(16).toUpperCase()}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* MIDDLE: REGISTERS LIST OF SELECTED PERIPHERAL */}
      <div style={styles.registerSidebar}>
        <div style={styles.regHeader}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', letterSpacing: '0.5px' }}>
            REGISTERS ({selectedPeripheral?.registers.length || 0})
          </span>
        </div>
        <div style={styles.regList}>
          {!selectedPeripheral || selectedPeripheral.registers.length === 0 ? (
            <div style={styles.emptyNotice}>Select a peripheral to view registers.</div>
          ) : (
            selectedPeripheral.registers.map((r) => (
              <div
                key={r.name}
                onClick={() => setSelectedRegister(r)}
                style={{
                  ...styles.regItem,
                  backgroundColor: selectedRegister?.name === r.name ? 'var(--bg-hover)' : 'transparent',
                  borderColor: selectedRegister?.name === r.name ? 'var(--color-accent)' : 'var(--border-subtle)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-accent)' }}>{r.name}</span>
                  <span style={{ fontSize: '10.5px', color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
                    +0x{r.addressOffset.toString(16).toUpperCase().padStart(2, '0')}
                  </span>
                </div>
                <div style={{ fontSize: '10.5px', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2 }}>
                  {r.description || 'Hardware Register'}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* RIGHT MAIN PANEL: BITFIELD INSPECTOR & VALUE VIEWER */}
      <div style={styles.inspectorPanel}>
        {!selectedRegister ? (
          <div style={styles.emptyNotice}>Select a register to inspect bitfields.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            {/* Top Register Metadata Bar */}
            <div style={styles.inspectorTop}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {selectedPeripheral?.name}-&gt;{selectedRegister.name}
                  </h3>
                  <span style={styles.accessBadge}>{selectedRegister.access}</span>
                  <span style={styles.addrBadge}>0x{selectedRegister.absoluteAddress.toString(16).toUpperCase()}</span>
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: 4 }}>
                  {selectedRegister.description || 'Hardware Peripheral Register'}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  onClick={() => handleReadRegister(selectedRegister)}
                  style={styles.actionBtn}
                  title="Read current register value over GDB"
                >
                  <RefreshCw size={12} style={{ marginRight: 4 }} /> Read Register
                </button>
              </div>
            </div>

            {/* Action status message */}
            {actionStatus && <div style={styles.statusToast}>{actionStatus}</div>}

            {/* Live Value Display Box */}
            <div style={styles.valueRow}>
              <div style={styles.valBox}>
                <span style={styles.valLabel}>Hexadecimal</span>
                <span style={styles.valHex}>0x{currentVal.toString(16).toUpperCase().padStart(8, '0')}</span>
              </div>

              <div style={styles.valBox}>
                <span style={styles.valLabel}>Decimal</span>
                <span style={styles.valDec}>{currentVal}</span>
              </div>

              <div style={{ ...styles.valBox, flex: 2 }}>
                <span style={styles.valLabel}>Binary (Bits 31..0)</span>
                <span style={styles.valBin}>{toBinary32(currentVal)}</span>
              </div>
            </div>

            {/* Bitfields Table */}
            <div style={styles.bitfieldTableContainer}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>
                BITFIELD BREAKDOWN ({selectedRegister.fields.length} fields)
              </div>

              {selectedRegister.fields.length === 0 ? (
                <div style={styles.emptyNotice}>No bitfield definitions in SVD description. Register acts as standard 32-bit word.</div>
              ) : (
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>Bits</th>
                      <th style={styles.th}>Field Name</th>
                      <th style={styles.th}>Value (Hex / Dec)</th>
                      <th style={styles.th}>Description</th>
                      <th style={styles.th}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedRegister.fields.map((f) => {
                      const mask = (1 << f.bitWidth) - 1;
                      const fieldVal = (currentVal >> f.bitOffset) & mask;
                      const isEditing = editingField?.fieldName === f.name;

                      return (
                        <tr key={f.name} style={styles.tr}>
                          <td style={{ ...styles.td, fontFamily: 'monospace', color: '#d29922', fontWeight: 700 }}>
                            {f.bitWidth > 1 ? `[${f.bitOffset + f.bitWidth - 1}:${f.bitOffset}]` : `[${f.bitOffset}]`}
                          </td>
                          <td style={{ ...styles.td, color: 'var(--color-accent)', fontWeight: 600 }}>{f.name}</td>
                          <td style={{ ...styles.td, fontFamily: 'monospace', color: '#2da44e' }}>
                            {isEditing ? (
                              <input
                                type="text"
                                value={editingField.value}
                                onChange={(e) => setEditingField({ fieldName: f.name, value: e.target.value })}
                                style={styles.fieldInput}
                                autoFocus
                              />
                            ) : (
                              <span>0x{fieldVal.toString(16).toUpperCase()} ({fieldVal})</span>
                            )}
                          </td>
                          <td style={{ ...styles.td, color: 'var(--text-secondary)', fontSize: '11px' }}>{f.description || '—'}</td>
                          <td style={styles.td}>
                            {selectedRegister.access !== 'read-only' && (
                              isEditing ? (
                                <div style={{ display: 'flex', gap: 4 }}>
                                  <button
                                    onClick={() => handleWriteField(selectedRegister, f, parseInt(editingField.value, 16) || 0)}
                                    style={styles.miniSaveBtn}
                                    title="Write to hardware"
                                  >
                                    <Check size={11} />
                                  </button>
                                  <button
                                    onClick={() => setEditingField(null)}
                                    style={styles.miniCancelBtn}
                                    title="Cancel"
                                  >
                                    <X size={11} />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => setEditingField({ fieldName: f.name, value: fieldVal.toString(16) })}
                                  style={styles.miniEditBtn}
                                  title="Edit bitfield value"
                                >
                                  <Edit3 size={11} />
                                </button>
                              )
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    display: 'flex',
    height: '100%',
    backgroundColor: 'var(--bg-app)',
    overflow: 'hidden'
  },
  periphSidebar: {
    width: '220px',
    borderRight: '1px solid var(--border-color)',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--bg-surface)'
  },
  searchBox: {
    padding: '8px 10px',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'var(--bg-app)'
  },
  searchInput: {
    flex: 1,
    backgroundColor: 'transparent',
    border: 'none',
    color: 'var(--text-primary)',
    fontSize: '11px',
    outline: 'none'
  },
  periphList: {
    flex: 1,
    overflowY: 'auto'
  },
  periphItem: {
    padding: '7px 12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    cursor: 'pointer',
    transition: 'background-color 0.1s ease',
    borderBottom: '1px solid var(--border-subtle)'
  },
  addrTag: {
    fontSize: '9.5px',
    color: 'var(--text-secondary)',
    fontFamily: 'monospace'
  },
  registerSidebar: {
    width: '200px',
    borderRight: '1px solid var(--border-color)',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--bg-app)'
  },
  regHeader: {
    padding: '8px 12px',
    borderBottom: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-surface)'
  },
  regList: {
    flex: 1,
    overflowY: 'auto',
    padding: '6px'
  },
  regItem: {
    padding: '6px 10px',
    borderRadius: '5px',
    border: '1px solid var(--border-subtle)',
    marginBottom: '4px',
    cursor: 'pointer',
    transition: 'all 0.1s ease'
  },
  inspectorPanel: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--bg-app)',
    padding: '12px 18px',
    overflowY: 'auto'
  },
  inspectorTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '10px',
    marginBottom: '12px'
  },
  accessBadge: {
    fontSize: '10px',
    fontWeight: 600,
    color: '#2da44e',
    backgroundColor: 'rgba(45, 164, 78, 0.15)',
    border: '1px solid rgba(45, 164, 78, 0.3)',
    borderRadius: '4px',
    padding: '1px 6px'
  },
  addrBadge: {
    fontSize: '10.5px',
    fontFamily: 'monospace',
    color: '#d29922',
    backgroundColor: 'rgba(210, 153, 34, 0.15)',
    border: '1px solid rgba(210, 153, 34, 0.3)',
    borderRadius: '4px',
    padding: '1px 6px'
  },
  actionBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'var(--bg-surface-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    color: 'var(--text-primary)',
    fontSize: '11px',
    fontWeight: 600,
    padding: '4px 10px',
    cursor: 'pointer'
  },
  statusToast: {
    fontSize: '11px',
    color: '#ffc53d',
    backgroundColor: 'rgba(255, 197, 61, 0.1)',
    border: '1px solid rgba(255, 197, 61, 0.3)',
    padding: '4px 10px',
    borderRadius: '4px',
    marginBottom: '10px'
  },
  valueRow: {
    display: 'flex',
    gap: '10px',
    marginBottom: '14px'
  },
  valBox: {
    flex: 1,
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '6px',
    padding: '8px 12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  valLabel: {
    fontSize: '10px',
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    fontWeight: 600
  },
  valHex: {
    fontFamily: 'monospace',
    fontSize: '13px',
    color: 'var(--color-accent)',
    fontWeight: 700
  },
  valDec: {
    fontFamily: 'monospace',
    fontSize: '13px',
    color: '#2da44e',
    fontWeight: 700
  },
  valBin: {
    fontFamily: 'monospace',
    fontSize: '12px',
    color: '#d29922',
    letterSpacing: '1px'
  },
  bitfieldTableContainer: {
    flex: 1,
    overflowY: 'auto'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '12px'
  },
  th: {
    textAlign: 'left',
    color: 'var(--text-secondary)',
    padding: '6px 10px',
    borderBottom: '1px solid var(--border-color)',
    fontSize: '11px',
    fontWeight: 600
  },
  tr: {
    borderBottom: '1px solid var(--border-subtle)'
  },
  td: {
    padding: '6px 10px'
  },
  fieldInput: {
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--color-accent)',
    borderRadius: '3px',
    color: 'var(--text-primary)',
    fontSize: '11px',
    fontFamily: 'monospace',
    padding: '2px 6px',
    width: '60px',
    outline: 'none'
  },
  miniEditBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    padding: '2px'
  },
  miniSaveBtn: {
    backgroundColor: '#238636',
    border: 'none',
    color: '#ffffff',
    cursor: 'pointer',
    borderRadius: '3px',
    padding: '2px 5px'
  },
  miniCancelBtn: {
    backgroundColor: 'var(--bg-surface-secondary)',
    border: '1px solid var(--border-color)',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    borderRadius: '3px',
    padding: '2px 5px'
  },
  emptyNotice: {
    color: 'var(--text-secondary)',
    fontSize: '11.5px',
    fontStyle: 'italic',
    padding: '16px 0',
    textAlign: 'center'
  }
};
