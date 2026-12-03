import React, { useState, useMemo, useEffect } from 'react';
import { 
  X, BookOpen, Search, Cpu, Check, FolderPlus, Code, 
  Layers, Zap, Terminal, CheckCircle, Copy, ArrowRight,
  Filter, Sparkles, FileCode, CheckCircle2, RotateCcw
} from 'lucide-react';
import { MBED_EXAMPLES, MbedExample } from '../examples';
import { FrameworkType, MbedTarget } from '../types';

interface ExampleGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectExample: (example: MbedExample, selectedBoard?: string, selectedFramework?: FrameworkType) => void;
  activeTarget?: string;
  activeFramework?: FrameworkType;
  targets?: MbedTarget[];
}

export const ExampleGalleryModal: React.FC<ExampleGalleryModalProps> = ({
  isOpen,
  onClose,
  onSelectExample,
  activeTarget,
  activeFramework,
  targets = []
}) => {
  if (!isOpen) return null;

  // Smart defaults: initialize with active project's target and framework
  const [selectedBoard, setSelectedBoard] = useState<string>(activeTarget || 'ALL');
  const [selectedFramework, setSelectedFramework] = useState<string>(activeFramework || 'ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  // Flatten all examples with resolved framework and target hints
  const allExamples = useMemo(() => {
    return MBED_EXAMPLES.flatMap((cat) => cat.examples.map(ex => ({
      ...ex,
      framework: ex.framework || cat.framework || 'mbed',
      targetHint: ex.targetHint || cat.targetHint || ''
    })));
  }, []);

  // Filtered examples matrix with STRICT Target & Framework Isolation
  const filteredExamples = useMemo(() => {
    return allExamples.filter((ex) => {
      // 1. Framework filtering (Strict isolation!)
      if (selectedFramework !== 'ALL') {
        const fLower = selectedFramework.toLowerCase();
        const exFw = (ex.framework || '').toLowerCase();
        if (fLower === 'cmsis' || fLower === 'baremetal') {
          if (exFw !== 'cmsis' && exFw !== 'baremetal') return false;
        } else if (exFw !== fLower) {
          return false;
        }
      }

      // 2. Hardware Board filtering (Strict isolation!)
      if (selectedBoard !== 'ALL') {
        const bUpper = selectedBoard.toUpperCase();
        const exTarget = (ex.target || '').toUpperCase();
        const hint = (ex.targetHint || '').toUpperCase();
        const cat = ex.category.toUpperCase();

        const isEsp8266 = bUpper.includes('ESP8266') || bUpper.includes('NODEMCU');
        const isEsp32 = (bUpper.includes('ESP32') || bUpper.includes('ESP_')) && !isEsp8266;
        const isAvr = bUpper.startsWith('ARDUINO_');
        const isStm32 = bUpper.includes('F401') || bUpper.includes('F429') || bUpper.includes('F407') || bUpper.includes('NUCLEO') || bUpper.includes('DISCO');
        const isKl = bUpper.includes('KL25') || bUpper.includes('KL27') || bUpper.includes('FRDM');
        const isPico = bUpper.includes('RP2040') || bUpper.includes('PICO');
        const isLpc = bUpper.includes('LPC1768') || bUpper.includes('LPC');

        if (isEsp8266) {
          // ESP8266 matches ONLY ESP8266 examples
          const matches = exTarget.includes('ESP8266') || exTarget.includes('NODEMCU') || hint.includes('ESP8266') || cat.includes('ESP8266');
          if (!matches) return false;
        } else if (isEsp32) {
          // ESP32 matches ONLY ESP32 examples (not ESP8266)
          const isEsp8266Ex = exTarget.includes('ESP8266') || hint.includes('ESP8266') || cat.includes('ESP8266');
          const matches = (exTarget.includes('ESP32') || hint.includes('ESP32') || cat.includes('ESP32')) && !isEsp8266Ex;
          if (!matches) return false;
        } else if (isAvr) {
          // AVR matches ONLY Arduino Uno / Nano / Mega examples
          const matches = exTarget.startsWith('ARDUINO_') || hint.includes('AVR') || cat.includes('ARDUINO AVR');
          if (!matches) return false;
        } else if (isStm32) {
          // STM32 matches STM32 specials + universal ARM Mbed examples
          const isEsp = exTarget.includes('ESP') || hint.includes('ESP') || cat.includes('ESP');
          const isAvrEx = exTarget.startsWith('ARDUINO_') || cat.includes('ARDUINO AVR');
          if (isEsp || isAvrEx) return false;

          const matches = exTarget.includes('NUCLEO') || exTarget.includes('DISCO') || exTarget.includes('F401') || exTarget.includes('F429') || hint.includes('STM32') || hint.includes('ARM');
          if (!matches) return false;
        } else if (isKl) {
          // NXP Freedom matches KL specials + universal ARM Mbed examples
          const isEsp = exTarget.includes('ESP') || hint.includes('ESP') || cat.includes('ESP');
          const isAvrEx = exTarget.startsWith('ARDUINO_') || cat.includes('ARDUINO AVR');
          if (isEsp || isAvrEx) return false;

          const matches = exTarget.includes('KL25') || exTarget.includes('KL27') || exTarget.includes('FRDM') || hint.includes('KL') || hint.includes('ARM');
          if (!matches) return false;
        } else if (isPico) {
          // RP2040 matches Pico specials + universal ARM Mbed examples
          const isEsp = exTarget.includes('ESP') || hint.includes('ESP') || cat.includes('ESP');
          const isAvrEx = exTarget.startsWith('ARDUINO_') || cat.includes('ARDUINO AVR');
          if (isEsp || isAvrEx) return false;

          const matches = exTarget.includes('RP2040') || exTarget.includes('PICO') || hint.includes('RP2040') || hint.includes('ARM');
          if (!matches) return false;
        } else if (isLpc) {
          // LPC1768 matches LPC specials + universal ARM Mbed examples
          const isEsp = exTarget.includes('ESP') || hint.includes('ESP') || cat.includes('ESP');
          const isAvrEx = exTarget.startsWith('ARDUINO_') || cat.includes('ARDUINO AVR');
          if (isEsp || isAvrEx) return false;

          const matches = exTarget.includes('LPC') || hint.includes('LPC') || hint.includes('ARM');
          if (!matches) return false;
        }
      }

      // 3. Search query filtering
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inTitle = ex.title.toLowerCase().includes(q);
        const inDesc = ex.description.toLowerCase().includes(q);
        const inCategory = ex.category.toLowerCase().includes(q);
        const inTarget = (ex.target || '').toLowerCase().includes(q);
        if (!inTitle && !inDesc && !inCategory && !inTarget) {
          return false;
        }
      }

      return true;
    });
  }, [allExamples, selectedBoard, selectedFramework, searchQuery]);

  const [previewExample, setPreviewExample] = useState<MbedExample>(filteredExamples[0] || allExamples[0]);

  // Update preview example if current preview is filtered out
  useEffect(() => {
    if (filteredExamples.length > 0 && !filteredExamples.some(e => e.id === previewExample?.id)) {
      setPreviewExample(filteredExamples[0]);
    }
  }, [filteredExamples, previewExample]);

  const handleCopyCode = () => {
    if (previewExample?.code) {
      navigator.clipboard.writeText(previewExample.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleOpen = (ex: MbedExample) => {
    const board = selectedBoard !== 'ALL' ? selectedBoard : (ex.target || activeTarget);
    const fw = (selectedFramework !== 'ALL' ? selectedFramework : (ex.framework || activeFramework)) as FrameworkType;
    onSelectExample(ex, board, fw);
    onClose();
  };

  const getFrameworkBadge = (framework?: string) => {
    switch (framework) {
      case 'arduino':
        return { label: 'Arduino Core', color: '#4ade80', border: '#22c55e', bg: 'rgba(34, 197, 94, 0.2)' };
      case 'esp-idf':
        return { label: 'ESP-IDF FreeRTOS', color: '#ff6b6b', border: '#ef4444', bg: 'rgba(239, 68, 68, 0.2)' };
      case 'cmsis':
      case 'baremetal':
        return { label: 'CMSIS Bare-Metal', color: '#fbbf24', border: '#f59e0b', bg: 'rgba(245, 158, 11, 0.2)' };
      case 'micropython':
        return { label: 'MicroPython', color: '#34d399', border: '#10b981', bg: 'rgba(16, 185, 129, 0.2)' };
      case 'mbed':
      default:
        return { label: 'Mbed-CE (C++)', color: '#38bdf8', border: '#0284c7', bg: 'rgba(14, 165, 233, 0.2)' };
    }
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={styles.headerIconWrapper}>
              <BookOpen size={20} color="#38bdf8" />
            </div>
            <div>
              <div style={styles.title}>Hardware &amp; Framework Examples Gallery</div>
              <div style={styles.subtitle}>
                Filtered verified embedded microcode matching your target platform &amp; architecture
              </div>
            </div>
          </div>
          <button style={styles.closeBtn} onClick={onClose} title="Close Modal">
            <X size={18} color="#cbd5e1" />
          </button>
        </div>

        {/* Filter Bar */}
        <div style={styles.filterBar}>
          {/* Search Box */}
          <div style={styles.searchWrapper}>
            <Search size={15} color="#94a3b8" style={{ marginRight: 8, flexShrink: 0 }} />
            <input
              type="text"
              placeholder="Search verified examples (e.g. WiFi, PWM, I2C, ADC, Deep Sleep)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={styles.searchInput}
              autoFocus
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                style={styles.clearSearchBtn}
              >
                <X size={12} color="#94a3b8" />
              </button>
            )}
          </div>

          {/* Filter Dropdowns */}
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            {/* Board Selector */}
            <div style={styles.selectWrapper}>
              <Cpu size={14} color="#38bdf8" style={{ flexShrink: 0 }} />
              <select
                value={selectedBoard}
                onChange={(e) => setSelectedBoard(e.target.value)}
                style={styles.selectInput}
              >
                <option value="ALL" style={styles.optionItem}>🎯 All Hardware Boards</option>
                <optgroup label="Espressif (ESP8266 &amp; ESP32)" style={styles.optgroupItem}>
                  <option value="ESP8266_NODEMCU" style={styles.optionItem}>ESP8266 NodeMCU</option>
                  <option value="ESP32_WROOM_32" style={styles.optionItem}>ESP32-WROOM-32</option>
                  <option value="ESP32_CAM" style={styles.optionItem}>ESP32-CAM (AI-Thinker)</option>
                  <option value="ESP32_S3_DEVKITC" style={styles.optionItem}>ESP32-S3 DevKitC</option>
                </optgroup>
                <optgroup label="Arduino AVR" style={styles.optgroupItem}>
                  <option value="ARDUINO_UNO" style={styles.optionItem}>Arduino Uno R3 (ATmega328P)</option>
                  <option value="ARDUINO_NANO" style={styles.optionItem}>Arduino Nano (ATmega328P)</option>
                  <option value="ARDUINO_MEGA" style={styles.optionItem}>Arduino Mega 2560</option>
                </optgroup>
                <optgroup label="STMicroelectronics (ARM Cortex-M)" style={styles.optgroupItem}>
                  <option value="NUCLEO_F401RE" style={styles.optionItem}>ST Nucleo F401RE</option>
                  <option value="NUCLEO_F429ZI" style={styles.optionItem}>ST Nucleo F429ZI</option>
                  <option value="DISCO_F407VG" style={styles.optionItem}>ST Discovery F407VG</option>
                </optgroup>
                <optgroup label="NXP Semiconductors" style={styles.optgroupItem}>
                  <option value="FRDM_KL25Z" style={styles.optionItem}>NXP FRDM-KL25Z</option>
                  <option value="FRDM_KL27Z" style={styles.optionItem}>NXP FRDM-KL27Z</option>
                  <option value="LPC1768" style={styles.optionItem}>NXP LPC1768</option>
                </optgroup>
                <optgroup label="Raspberry Pi" style={styles.optgroupItem}>
                  <option value="RP2040" style={styles.optionItem}>Raspberry Pi Pico (RP2040)</option>
                </optgroup>
              </select>
            </div>

            {/* Framework Selector */}
            <div style={styles.selectWrapper}>
              <Layers size={14} color="#4ade80" style={{ flexShrink: 0 }} />
              <select
                value={selectedFramework}
                onChange={(e) => setSelectedFramework(e.target.value)}
                style={styles.selectInput}
              >
                <option value="ALL" style={styles.optionItem}>⚡ All Frameworks</option>
                <option value="arduino" style={styles.optionItem}>Arduino Core (C++)</option>
                <option value="mbed" style={styles.optionItem}>Mbed-CE / Mbed OS (C++)</option>
                <option value="esp-idf" style={styles.optionItem}>ESP-IDF FreeRTOS (C)</option>
                <option value="cmsis" style={styles.optionItem}>CMSIS Bare-Metal (C)</option>
                <option value="micropython" style={styles.optionItem}>MicroPython (Python 3)</option>
              </select>
            </div>

            {/* Clear Filters */}
            {(selectedBoard !== 'ALL' || selectedFramework !== 'ALL' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedBoard('ALL');
                  setSelectedFramework('ALL');
                  setSearchQuery('');
                }}
                style={styles.clearBtn}
                title="Reset all filters"
              >
                <RotateCcw size={12} style={{ marginRight: 4 }} /> Reset
              </button>
            )}
          </div>
        </div>

        {/* Content Body: Left List + Right Code Preview */}
        <div style={styles.contentBody}>
          {/* Left Column: List of Filtered Examples */}
          <div style={styles.examplesList}>
            <div style={styles.listHeader}>
              <span style={{ fontWeight: 700, color: '#f8fafc' }}>
                {filteredExamples.length} Example{filteredExamples.length === 1 ? '' : 's'} Available
              </span>
              {selectedBoard !== 'ALL' && (
                <span style={styles.activeFilterChip}>Board: {selectedBoard}</span>
              )}
            </div>

            {filteredExamples.length === 0 ? (
              <div style={styles.emptyState}>
                <Filter size={36} color="#64748b" style={{ marginBottom: 12 }} />
                <div style={{ fontSize: 14, fontWeight: 700, color: '#f8fafc' }}>No matching examples</div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 6, lineHeight: 1.4 }}>
                  No verified examples match the combination of <strong>{selectedBoard}</strong> and <strong>{selectedFramework}</strong>.
                </div>
                <button
                  type="button"
                  onClick={() => { setSelectedBoard('ALL'); setSelectedFramework('ALL'); }}
                  style={styles.resetSearchBtn}
                >
                  Show All Examples
                </button>
              </div>
            ) : (
              filteredExamples.map((ex) => {
                const isSelected = previewExample?.id === ex.id;
                const fwBadge = getFrameworkBadge(ex.framework);

                return (
                  <div
                    key={ex.id}
                    onClick={() => setPreviewExample(ex)}
                    style={{
                      ...styles.exampleCard,
                      backgroundColor: isSelected ? 'rgba(31, 111, 235, 0.22)' : '#161b22',
                      borderColor: isSelected ? '#58a6ff' : '#30363d',
                      boxShadow: isSelected ? '0 0 0 1px #58a6ff, 0 4px 12px rgba(88, 166, 255, 0.25)' : 'none'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: '#ffffff', letterSpacing: '0.1px', lineHeight: 1.3 }}>
                        {ex.title}
                      </div>
                      <span
                        style={{
                          fontSize: 10.5,
                          fontWeight: 800,
                          padding: '2px 8px',
                          borderRadius: 12,
                          backgroundColor: fwBadge.bg,
                          color: fwBadge.color,
                          border: `1.5px solid ${fwBadge.border}`,
                          whiteSpace: 'nowrap',
                          marginLeft: 6
                        }}
                      >
                        {fwBadge.label}
                      </span>
                    </div>

                    <div style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.45, marginBottom: 10, fontWeight: 500 }}>
                      {ex.description}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 11, color: '#4ade80', display: 'flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                        <CheckCircle2 size={12} color="#4ade80" /> Tested &amp; Verified
                      </span>
                      {ex.target && (
                        <span style={styles.targetPill}>
                          {ex.target}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Right Column: Code Preview & Action Pane */}
          {previewExample && (
            <div style={styles.previewPane}>
              {/* Preview Header */}
              <div style={styles.previewPaneHeader}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <h4 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, color: '#ffffff' }}>
                      {previewExample.title}
                    </h4>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#4ade80', background: 'rgba(34, 197, 94, 0.2)', padding: '3px 10px', borderRadius: 14, border: '1.5px solid #22c55e' }}>
                      ✓ Verified Microcode
                    </span>
                  </div>
                  <div style={{ fontSize: 12.5, color: '#cbd5e1', marginTop: 5, fontWeight: 500 }}>
                    {previewExample.description}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    style={styles.actionBtn}
                    title="Copy code to clipboard"
                  >
                    {copied ? <Check size={14} color="#4ade80" /> : <Copy size={14} color="#cbd5e1" />}
                    <span>{copied ? 'Copied!' : 'Copy Code'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpen(previewExample)}
                    style={styles.loadBtn}
                  >
                    <FolderPlus size={15} style={{ marginRight: 6 }} /> Load into Workspace
                  </button>
                </div>
              </div>

              {/* Code Box */}
              <div style={styles.codeContainer}>
                <pre style={styles.codeText}>
                  <code>{previewExample.code}</code>
                </pre>
              </div>
            </div>
          )}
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
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    backdropFilter: 'blur(6px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000
  },
  modal: {
    backgroundColor: '#0d1117',
    border: '2px solid #30363d',
    borderRadius: 12,
    width: '1120px',
    maxWidth: '96vw',
    height: '86vh',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 24px 64px rgba(0,0,0,0.85)',
    overflow: 'hidden'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 22px',
    borderBottom: '1px solid #30363d',
    backgroundColor: '#161b22'
  },
  headerIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(14, 165, 233, 0.2)',
    border: '1.5px solid #0284c7',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: {
    fontSize: '16px',
    fontWeight: 700,
    color: '#ffffff',
    letterSpacing: '0.2px'
  },
  subtitle: {
    fontSize: '12px',
    color: '#cbd5e1',
    marginTop: 2,
    fontWeight: 500
  },
  closeBtn: {
    background: '#21262d',
    border: '1px solid #30363d',
    borderRadius: 6,
    cursor: 'pointer',
    padding: '6px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.15s ease'
  },
  filterBar: {
    padding: '12px 22px',
    borderBottom: '1px solid #30363d',
    backgroundColor: '#0f172a',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap'
  },
  searchWrapper: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    border: '1.5px solid #334155',
    borderRadius: 8,
    padding: '7px 12px',
    flex: 1,
    minWidth: '280px'
  },
  searchInput: {
    background: 'transparent',
    border: 'none',
    outline: 'none',
    color: '#ffffff',
    fontSize: '13.5px',
    fontWeight: 500,
    width: '100%'
  },
  clearSearchBtn: {
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: 2,
    display: 'flex',
    alignItems: 'center'
  },
  selectWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#1e293b',
    border: '1.5px solid #334155',
    borderRadius: 8,
    padding: '6px 12px'
  },
  selectInput: {
    backgroundColor: '#1e293b',
    colorScheme: 'dark',
    border: 'none',
    outline: 'none',
    color: '#ffffff',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  optionItem: {
    backgroundColor: '#161b22',
    color: '#f0f6fc',
    fontSize: '13px',
    padding: '8px 12px'
  },
  optgroupItem: {
    backgroundColor: '#0d1117',
    color: '#38bdf8',
    fontWeight: 700,
    fontSize: '12px'
  },
  clearBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#334155',
    border: '1px solid #475569',
    color: '#f8fafc',
    fontSize: '12px',
    fontWeight: 600,
    padding: '6px 12px',
    borderRadius: 8,
    cursor: 'pointer'
  },
  contentBody: {
    display: 'flex',
    flex: 1,
    overflow: 'hidden'
  },
  examplesList: {
    width: '400px',
    borderRight: '1px solid #30363d',
    display: 'flex',
    flexDirection: 'column',
    overflowY: 'auto',
    backgroundColor: '#0d1117',
    padding: '14px'
  },
  listHeader: {
    fontSize: '12px',
    color: '#94a3b8',
    marginBottom: 12,
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  activeFilterChip: {
    backgroundColor: 'rgba(56, 189, 248, 0.18)',
    border: '1px solid #0284c7',
    padding: '3px 10px',
    borderRadius: 12,
    fontSize: '11px',
    fontWeight: 700,
    color: '#38bdf8'
  },
  exampleCard: {
    padding: '14px 16px',
    borderRadius: 8,
    border: '1.5px solid #30363d',
    marginBottom: 10,
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  targetPill: {
    fontSize: '11px',
    fontWeight: 600,
    color: '#94a3b8',
    backgroundColor: '#1e293b',
    border: '1px solid #334155',
    padding: '2px 8px',
    borderRadius: 6
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '50px 20px',
    textAlign: 'center'
  },
  resetSearchBtn: {
    marginTop: 14,
    backgroundColor: '#1f6feb',
    color: '#ffffff',
    border: 'none',
    padding: '6px 14px',
    borderRadius: 6,
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  previewPane: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#090d13',
    overflow: 'hidden'
  },
  previewPaneHeader: {
    padding: '16px 22px',
    borderBottom: '1px solid #30363d',
    backgroundColor: '#161b22',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16
  },
  actionBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#21262d',
    border: '1.5px solid #30363d',
    color: '#ffffff',
    padding: '8px 14px',
    borderRadius: 6,
    fontSize: '12.5px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  loadBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#238636',
    color: '#ffffff',
    border: 'none',
    borderRadius: 6,
    padding: '8px 18px',
    fontSize: '13px',
    fontWeight: 700,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    boxShadow: '0 2px 10px rgba(35, 134, 54, 0.4)'
  },
  codeContainer: {
    flex: 1,
    padding: '18px',
    overflow: 'auto',
    backgroundColor: '#090d13',
    fontFamily: 'Consolas, Monaco, "Courier New", monospace'
  },
  codeText: {
    margin: 0,
    fontSize: '12.5px',
    color: '#f8fafc',
    lineHeight: 1.55,
    whiteSpace: 'pre'
  }
};
