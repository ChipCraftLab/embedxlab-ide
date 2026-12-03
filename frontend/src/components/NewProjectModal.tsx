import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, Cpu, Plus, BookOpen, FileCode, Sparkles, Layers, 
  Terminal, Zap, Search, ChevronRight, ArrowLeft, CheckCircle2, Code
} from 'lucide-react';
import { MbedTarget, FrameworkType } from '../types';
import { BoardSelectCard } from './UI/BoardSelectCard';
import { FrameworkBadge } from './UI/FrameworkBadge';

interface NewProjectModalProps {
  targets: MbedTarget[];
  onClose: () => void;
  onCreate: (
    name: string,
    target: string,
    buildType: 'Develop' | 'Debug' | 'Release',
    framework?: FrameworkType,
    templateType?: 'standard' | 'empty'
  ) => void;
  onOpenExamples?: () => void;
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({
  targets,
  onClose,
  onCreate,
  onOpenExamples
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVendor, setSelectedVendor] = useState<string>('all');
  
  const [target, setTarget] = useState(targets[0]?.id || 'NUCLEO_F401RE');
  const [framework, setFramework] = useState<FrameworkType>('mbed');
  const [name, setName] = useState('');
  const [buildType, setBuildType] = useState<'Develop' | 'Debug' | 'Release'>('Develop');
  const [templateChoice, setTemplateChoice] = useState<'standard' | 'empty'>('standard');
  const [previewData, setPreviewData] = useState<{ filename: string; language: string; content: string; description: string } | null>(null);

  // Derive vendor list
  const vendors = useMemo(() => {
    const list = Array.from(new Set(targets.map(t => t.vendor))).filter(Boolean);
    return ['all', ...list];
  }, [targets]);

  // Determine compatible frameworks for currently selected target
  const compatibleFrameworks = useMemo((): FrameworkType[] => {
    const t = target.toUpperCase();
    if (t.includes('ESP8266') || t.includes('NODEMCU')) {
      return ['arduino', 'micropython'];
    }
    if (t.includes('ESP32')) {
      return ['esp-idf', 'arduino', 'baremetal', 'micropython'];
    }
    if (t.startsWith('ARDUINO_')) {
      return ['arduino', 'baremetal'];
    }
    if (t.includes('RP2040') || t.includes('PICO')) {
      return ['mbed', 'cmsis', 'micropython'];
    }
    return ['mbed', 'cmsis', 'hal', 'micropython'];
  }, [target]);

  // Filter targets for Step 1
  const filteredTargets = useMemo(() => {
    return targets.filter(t => {
      const matchesVendor = selectedVendor === 'all' || t.vendor.toLowerCase() === selectedVendor.toLowerCase();
      const matchesSearch = !searchQuery || 
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.mcu.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.vendor.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesVendor && matchesSearch;
    });
  }, [targets, selectedVendor, searchQuery]);

  // When target changes, auto-select the best default framework
  const handleSelectBoard = (boardId: string) => {
    setTarget(boardId);
    const t = boardId.toUpperCase();
    let defaultFramework: FrameworkType = 'mbed';

    if (t.includes('ESP8266') || t.includes('NODEMCU') || t.startsWith('ARDUINO_')) {
      defaultFramework = 'arduino';
    } else if (t.includes('ESP32')) {
      defaultFramework = 'esp-idf';
    } else {
      defaultFramework = 'mbed';
    }

    setFramework(defaultFramework);

    // Set intelligent default project name
    const cleanBoardName = boardId.toLowerCase().replace(/[^a-z0-9]/g, '_');
    setName(`app_${cleanBoardName}_${defaultFramework}`);
  };

  // When framework changes, update suggested project name
  const handleSelectFramework = (f: FrameworkType) => {
    setFramework(f);
    const cleanBoardName = target.toLowerCase().replace(/[^a-z0-9]/g, '_');
    setName(`app_${cleanBoardName}_${f}`);
  };

  // Fetch live boilerplate preview
  useEffect(() => {
    let isCancelled = false;
    async function loadPreview() {
      try {
        const res = await fetch(`/api/templates/preview?target=${encodeURIComponent(target)}&framework=${encodeURIComponent(framework)}&templateChoice=${templateChoice}`);
        if (res.ok) {
          const data = await res.json();
          if (!isCancelled) setPreviewData(data);
        }
      } catch (err) {
        console.error('Failed to load template preview:', err);
      }
    }
    loadPreview();
    return () => { isCancelled = true; };
  }, [target, framework, templateChoice]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreate(name.trim(), target, buildType, framework, templateChoice);
    onClose();
  };

  const selectedTargetObj = targets.find(t => t.id === target) || targets[0];

  const allFrameworks: FrameworkType[] = ['mbed', 'arduino', 'esp-idf', 'cmsis', 'hal', 'micropython'];

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {step === 2 && (
              <button 
                onClick={() => setStep(1)} 
                style={styles.backBtn}
                title="Back to Board Selection"
              >
                <ArrowLeft size={16} color="#8b949e" />
              </button>
            )}
            <Cpu size={20} color="#58a6ff" />
            <div>
              <h3 style={styles.title}>
                {step === 1 ? 'Step 1: Choose Microcontroller Board' : 'Step 2: Select Framework & Project Name'}
              </h3>
              <div style={styles.subtitle}>
                {step === 1 
                  ? 'Select your target hardware platform with isolated vendor drivers & microcode'
                  : `Configuring workspace for ${selectedTargetObj?.name || target}`
                }
              </div>
            </div>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {onOpenExamples && (
              <button
                type="button"
                onClick={() => { onClose(); onOpenExamples(); }}
                style={styles.examplesBtn}
                title="Browse tested hardware examples"
              >
                <BookOpen size={13} style={{ marginRight: 5 }} /> Browse Examples
              </button>
            )}
            <button onClick={onClose} style={styles.closeBtn}>
              <X size={16} color="#8b949e" />
            </button>
          </div>
        </div>

        {/* STEP 1: BOARD SELECTION */}
        {step === 1 && (
          <div style={styles.stepContainer}>
            {/* Search & Vendor Filter Tabs */}
            <div style={styles.filterBar}>
              <div style={styles.searchWrapper}>
                <Search size={14} color="#8b949e" style={{ marginRight: 6 }} />
                <input
                  type="text"
                  placeholder="Search boards (e.g. ESP8266, STM32, Arduino Uno, Pico)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={styles.searchInput}
                  autoFocus
                />
              </div>

              <div style={styles.vendorChips}>
                {vendors.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setSelectedVendor(v)}
                    style={{
                      ...styles.chip,
                      backgroundColor: selectedVendor === v ? '#1f6feb' : '#21262d',
                      color: selectedVendor === v ? '#ffffff' : '#8b949e',
                      borderColor: selectedVendor === v ? '#388bfd' : '#30363d'
                    }}
                  >
                    {v === 'all' ? 'All Vendors' : v}
                  </button>
                ))}
              </div>
            </div>

            {/* Board Cards Grid */}
            <div style={styles.boardGrid}>
              {filteredTargets.map(t => (
                <BoardSelectCard
                  key={t.id}
                  target={t}
                  isSelected={target === t.id}
                  onSelect={(id) => {
                    handleSelectBoard(id);
                  }}
                />
              ))}
            </div>

            {/* Step 1 Footer */}
            <div style={styles.stepFooter}>
              <div style={{ color: '#cbd5e1', fontSize: 13, fontWeight: 500 }}>
                Selected Board: <strong style={{ color: '#ffffff', fontWeight: 700 }}>{selectedTargetObj?.name}</strong> <span style={{ color: '#38bdf8', fontWeight: 600 }}>({selectedTargetObj?.vendor})</span>
              </div>

              <button
                type="button"
                onClick={() => setStep(2)}
                style={styles.nextBtn}
              >
                Next: Select Framework <ChevronRight size={15} style={{ marginLeft: 4 }} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: FRAMEWORK & PROJECT CONFIGURATION */}
        {step === 2 && (
          <form onSubmit={handleSubmit} style={styles.stepContainer}>
            <div style={styles.step2Layout}>
              {/* Left Column: Framework Selection & Project Name */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
                
                {/* Target Board Summary Banner */}
                <div style={styles.targetBanner}>
                  <div>
                    <div style={{ fontSize: 11, color: '#38bdf8', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Target Hardware Platform</div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#ffffff', marginTop: 2 }}>{selectedTargetObj?.name}</div>
                    <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 1, fontWeight: 500 }}>{selectedTargetObj?.mcu} ({selectedTargetObj?.vendor})</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    style={styles.changeBoardBtn}
                  >
                    Change Board
                  </button>
                </div>

                {/* Project Name Field */}
                <div>
                  <label style={styles.label}>Project Name</label>
                  <input
                    type="text"
                    placeholder="e.g. My_Embedded_Application"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    style={styles.input}
                    autoFocus
                    required
                  />
                </div>

                {/* Framework Selection List */}
                <div>
                  <label style={styles.label}>Select Framework Architecture</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
                    {allFrameworks.map(f => {
                      const isAvailable = compatibleFrameworks.includes(f);
                      return (
                        <FrameworkBadge
                          key={f}
                          framework={f}
                          isSelected={framework === f}
                          isAvailable={isAvailable}
                          onClick={() => handleSelectFramework(f)}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Template Option */}
                <div>
                  <label style={styles.label}>Starter Code Template</label>
                  <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                    <button
                      type="button"
                      onClick={() => setTemplateChoice('standard')}
                      style={{
                        ...styles.templateBtn,
                        borderColor: templateChoice === 'standard' ? '#58a6ff' : '#30363d',
                        backgroundColor: templateChoice === 'standard' ? 'rgba(88, 166, 255, 0.1)' : '#161b22',
                        color: templateChoice === 'standard' ? '#f0f6fc' : '#8b949e'
                      }}
                    >
                      <Sparkles size={14} color={templateChoice === 'standard' ? '#58a6ff' : '#8b949e'} />
                      <span>Standard Verified Boilerplate</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTemplateChoice('empty')}
                      style={{
                        ...styles.templateBtn,
                        borderColor: templateChoice === 'empty' ? '#58a6ff' : '#30363d',
                        backgroundColor: templateChoice === 'empty' ? 'rgba(88, 166, 255, 0.1)' : '#161b22',
                        color: templateChoice === 'empty' ? '#f0f6fc' : '#8b949e'
                      }}
                    >
                      <FileCode size={14} color={templateChoice === 'empty' ? '#58a6ff' : '#8b949e'} />
                      <span>Empty Starter File</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: Live Code Preview Box */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <div style={styles.previewHeader}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Code size={14} color="#58a6ff" />
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#f0f6fc' }}>
                      {previewData?.filename || 'main.cpp'}
                    </span>
                  </div>
                  <span style={{ fontSize: 11, color: '#8b949e' }}>
                    {previewData?.description || 'Starter code preview'}
                  </span>
                </div>

                <div style={styles.previewCodeBox}>
                  <pre style={styles.codeContent}>
                    <code>{previewData?.content || '// Loading starter template...'}</code>
                  </pre>
                </div>
              </div>
            </div>

            {/* Step 2 Footer */}
            <div style={styles.stepFooter}>
              <button
                type="button"
                onClick={() => setStep(1)}
                style={styles.backFooterBtn}
              >
                ← Back
              </button>

              <button
                type="submit"
                disabled={!name.trim()}
                style={{
                  ...styles.submitBtn,
                  opacity: name.trim() ? 1 : 0.5,
                  cursor: name.trim() ? 'pointer' : 'not-allowed'
                }}
              >
                <Plus size={16} style={{ marginRight: 6 }} /> Create Isolated Project
              </button>
            </div>
          </form>
        )}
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
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000
  },
  modal: {
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: 12,
    width: '920px',
    maxWidth: '96vw',
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 20px 48px rgba(0,0,0,0.6)',
    overflow: 'hidden'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 20px',
    borderBottom: '1px solid #21262d',
    backgroundColor: '#161b22'
  },
  title: {
    margin: 0,
    fontSize: '15px',
    fontWeight: 600,
    color: '#f0f6fc'
  },
  subtitle: {
    fontSize: '11.5px',
    color: '#8b949e',
    marginTop: 2
  },
  backBtn: {
    background: '#21262d',
    border: '1px solid #30363d',
    borderRadius: 6,
    padding: '6px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  examplesBtn: {
    display: 'flex',
    alignItems: 'center',
    background: 'rgba(88, 166, 255, 0.1)',
    border: '1px solid rgba(88, 166, 255, 0.3)',
    borderRadius: 6,
    color: '#58a6ff',
    padding: '5px 10px',
    fontSize: '12px',
    fontWeight: 500,
    cursor: 'pointer'
  },
  closeBtn: {
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: 4,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepContainer: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    overflow: 'hidden'
  },
  filterBar: {
    padding: '12px 20px',
    borderBottom: '1px solid #21262d',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    backgroundColor: '#0d1117'
  },
  searchWrapper: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: 6,
    padding: '6px 10px'
  },
  searchInput: {
    background: 'transparent',
    border: 'none',
    outline: 'none',
    color: '#f0f6fc',
    fontSize: '13px',
    width: '100%'
  },
  vendorChips: {
    display: 'flex',
    gap: 6,
    overflowX: 'auto',
    paddingBottom: 2
  },
  chip: {
    padding: '4px 10px',
    fontSize: '11.5px',
    fontWeight: 500,
    borderRadius: 14,
    border: '1px solid #30363d',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'all 0.15s ease'
  },
  boardGrid: {
    flex: 1,
    padding: '16px 20px',
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
    gap: 12,
    overflowY: 'auto',
    maxHeight: '480px'
  },
  stepFooter: {
    padding: '14px 20px',
    borderTop: '1px solid #21262d',
    backgroundColor: '#161b22',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  nextBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#238636',
    color: '#ffffff',
    border: 'none',
    borderRadius: 6,
    padding: '8px 16px',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  step2Layout: {
    display: 'flex',
    gap: 20,
    padding: '16px 20px',
    overflowY: 'auto',
    maxHeight: '520px'
  },
  targetBanner: {
    padding: '12px 14px',
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: 8,
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  changeBoardBtn: {
    backgroundColor: '#21262d',
    border: '1px solid #30363d',
    color: '#58a6ff',
    padding: '4px 10px',
    borderRadius: 6,
    fontSize: '12px',
    cursor: 'pointer'
  },
  label: {
    display: 'block',
    fontSize: '12px',
    fontWeight: 600,
    color: '#8b949e',
    marginBottom: 4
  },
  input: {
    width: '100%',
    padding: '8px 12px',
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: 6,
    color: '#f0f6fc',
    fontSize: '13px',
    outline: 'none',
    boxSizing: 'border-box'
  },
  templateBtn: {
    flex: 1,
    padding: '10px 12px',
    borderRadius: 6,
    border: '1px solid #30363d',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    fontSize: '12px',
    fontWeight: 500,
    cursor: 'pointer',
    textAlign: 'left'
  },
  previewHeader: {
    padding: '8px 12px',
    backgroundColor: '#161b22',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    border: '1px solid #30363d',
    borderBottom: 'none',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  previewCodeBox: {
    flex: 1,
    backgroundColor: '#090d13',
    border: '1px solid #30363d',
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    padding: '12px',
    overflow: 'auto',
    maxHeight: '400px',
    fontFamily: 'Consolas, Monaco, "Courier New", monospace'
  },
  codeContent: {
    margin: 0,
    fontSize: '11.5px',
    color: '#e6edf3',
    lineHeight: 1.5,
    whiteSpace: 'pre'
  },
  backFooterBtn: {
    backgroundColor: '#21262d',
    border: '1px solid #30363d',
    color: '#8b949e',
    borderRadius: 6,
    padding: '8px 14px',
    fontSize: '13px',
    cursor: 'pointer'
  },
  submitBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#238636',
    color: '#ffffff',
    border: 'none',
    borderRadius: 6,
    padding: '8px 18px',
    fontSize: '13px',
    fontWeight: 600
  }
};
