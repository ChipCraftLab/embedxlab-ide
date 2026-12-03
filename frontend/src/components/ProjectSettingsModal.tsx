import React, { useState, useEffect } from 'react';
import { 
  X, Settings, Cpu, Code, Link2, Bug, Terminal, Check, RotateCcw, 
  AlertCircle, HardDrive, Plus
} from 'lucide-react';
import { ProjectMetadata, ProjectSettings, MbedTarget, FrameworkType } from '../types';
import { fetchProjectSettings, updateProjectSettings, fetchTargetSpecs } from '../api';

interface ProjectSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeProject: ProjectMetadata | null;
  targets: MbedTarget[];
  onSettingsSaved?: (updatedMeta: ProjectMetadata) => void;
  onRebuildProject?: () => void;
}

type TabType = 'target' | 'cpp' | 'linker' | 'debugger' | 'user';

export const ProjectSettingsModal: React.FC<ProjectSettingsModalProps> = ({
  isOpen,
  onClose,
  activeProject,
  targets,
  onSettingsSaved,
  onRebuildProject
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('target');
  const [settings, setSettings] = useState<ProjectSettings | null>(null);
  const [selectedFramework, setSelectedFramework] = useState<FrameworkType>(activeProject?.framework || 'mbed');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [newDefine, setNewDefine] = useState('');
  const [newInclude, setNewInclude] = useState('');

  useEffect(() => {
    if (isOpen && activeProject) {
      setSelectedFramework(activeProject.framework || 'mbed');
      loadSettings();
    }
  }, [isOpen, activeProject?.id]);

  const loadSettings = async () => {
    if (!activeProject) return;
    setIsLoading(true);
    setStatusMessage(null);
    try {
      const data = await fetchProjectSettings(activeProject.id);
      setSettings(data);
    } catch (err: any) {
      console.error('Failed to load project settings:', err);
      try {
        const specs = await fetchTargetSpecs(activeProject.target);
        setSettings(specs.defaults);
      } catch (_) {
        setStatusMessage('Error loading settings. Defaults applied.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleTargetChange = async (newTargetId: string) => {
    if (!settings) return;
    try {
      const { spec, defaults } = await fetchTargetSpecs(newTargetId);
      setSettings(prev => {
        if (!prev) return defaults;
        return {
          ...prev,
          target: {
            ...defaults.target,
            target: newTargetId
          },
          debugger: {
            ...prev.debugger,
            probeType: spec.defaultProbe,
            gdbPort: spec.gdbPort,
            svdFile: spec.svdFile
          }
        };
      });
    } catch (err) {
      console.error('Error fetching target specs:', err);
    }
  };

  const handleResetDefaults = async () => {
    if (!activeProject || !settings) return;
    try {
      const { defaults } = await fetchTargetSpecs(settings.target.target || activeProject.target);
      setSettings(defaults);
      setStatusMessage('Restored standard default options for target.');
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err: any) {
      setStatusMessage(`Failed to reset defaults: ${err.message}`);
    }
  };

  const handleSave = async (andRebuild = false) => {
    if (!activeProject || !settings) return;
    setIsSaving(true);
    setStatusMessage(null);
    try {
      const updatedMeta = await updateProjectSettings(activeProject.id, { ...settings, framework: selectedFramework } as any);
      setSaveSuccess(true);
      if (onSettingsSaved) onSettingsSaved(updatedMeta);
      setTimeout(() => {
        setSaveSuccess(false);
        onClose();
        if (andRebuild && onRebuildProject) {
          onRebuildProject();
        }
      }, 400);
    } catch (err: any) {
      setStatusMessage(`Error saving settings: ${err.message}`);
      setIsSaving(false);
    }
  };

  const handleAddDefine = () => {
    const val = newDefine.trim().replace(/^-D/, '');
    if (!val || !settings) return;
    if (!settings.cpp.defines.includes(val)) {
      setSettings({
        ...settings,
        cpp: {
          ...settings.cpp,
          defines: [...settings.cpp.defines, val]
        }
      });
    }
    setNewDefine('');
  };

  const handleRemoveDefine = (def: string) => {
    if (!settings) return;
    setSettings({
      ...settings,
      cpp: {
        ...settings.cpp,
        defines: settings.cpp.defines.filter(d => d !== def)
      }
    });
  };

  const handleAddInclude = () => {
    const val = newInclude.trim().replace(/^-I/, '');
    if (!val || !settings) return;
    if (!settings.cpp.includePaths.includes(val)) {
      setSettings({
        ...settings,
        cpp: {
          ...settings.cpp,
          includePaths: [...settings.cpp.includePaths, val]
        }
      });
    }
    setNewInclude('');
  };

  const handleRemoveInclude = (inc: string) => {
    if (!settings) return;
    setSettings({
      ...settings,
      cpp: {
        ...settings.cpp,
        includePaths: settings.cpp.includePaths.filter(i => i !== inc)
      }
    });
  };

  if (!isOpen || !activeProject) return null;

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={styles.headerIcon}>
              <Settings size={20} color="#58a6ff" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={styles.title}>Options for Target '{activeProject.name}'</h3>
                <span style={styles.targetBadge}>{settings?.target.mcu || activeProject.target}</span>
              </div>
              <p style={styles.subtitle}>
                Configure target hardware, compiler optimization, memory mapping, and debug probe parameters.
              </p>
            </div>
          </div>
          <button onClick={onClose} style={styles.closeBtn} title="Close (Esc)">
            <X size={18} />
          </button>
        </div>

        {/* Modal Container with Sidebar and Content */}
        <div style={styles.container}>
          {/* Sidebar Tabs */}
          <div style={styles.sidebar}>
            {[
              { id: 'target', label: 'Target & Device', icon: Cpu, desc: 'MCU, Clock, FPU, Memory Map' },
              { id: 'cpp', label: 'C/C++ Compiler', icon: Code, desc: 'Optimization, Standards, Defines' },
              { id: 'linker', label: 'Linker & Memory', icon: Link2, desc: 'Linker Script, Sections, Libs' },
              { id: 'debugger', label: 'Hardware Debugger', icon: Bug, desc: 'Probe, GDB Port, Reset, SVD' },
              { id: 'user', label: 'User & Build Steps', icon: Terminal, desc: 'Post-build, Bin/Hex, Flags' }
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as TabType)}
                  style={{
                    ...styles.tabButton,
                    backgroundColor: isActive ? 'rgba(88, 166, 255, 0.12)' : 'transparent',
                    borderLeft: isActive ? '3px solid #58a6ff' : '3px solid transparent',
                    color: isActive ? '#f0f6fc' : '#8b949e'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Icon size={16} color={isActive ? '#58a6ff' : '#8b949e'} />
                    <span style={{ fontWeight: isActive ? 600 : 500 }}>{tab.label}</span>
                  </div>
                  <span style={styles.tabDesc}>{tab.desc}</span>
                </button>
              );
            })}

            <div style={{ marginTop: 'auto', padding: '12px' }}>
              <button
                type="button"
                onClick={handleResetDefaults}
                style={styles.resetBtn}
                title="Reset all settings on this tab to default target values"
              >
                <RotateCcw size={12} style={{ marginRight: 6 }} /> Reset Target Defaults
              </button>
            </div>
          </div>

          {/* Tab Content Panel */}
          <div style={styles.content}>
            {isLoading || !settings ? (
              <div style={styles.loadingWrapper}>
                <div style={styles.spinner} />
                <span>Loading configuration schema...</span>
              </div>
            ) : (
              <>
                {/* 1. TARGET TAB */}
                {activeTab === 'target' && (
                  <div style={styles.tabPane}>
                    <div style={styles.sectionTitle}>
                      <Cpu size={15} color="#58a6ff" />
                      <span>Target Microcontroller &amp; Hardware Profile</span>
                    </div>

                    <div style={styles.grid2}>
                      <div style={styles.formGroup}>
                        <label style={styles.label}>Target Hardware Board</label>
                        <select
                          value={settings.target.target}
                          onChange={e => handleTargetChange(e.target.value)}
                          style={styles.select}
                        >
                          {targets.map(t => (
                            <option key={t.id} value={t.id}>
                              {t.name} ({t.vendor})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div style={styles.formGroup}>
                        <label style={styles.label}>Embedded Framework Paradigm</label>
                        <select
                          value={selectedFramework}
                          onChange={e => setSelectedFramework(e.target.value as FrameworkType)}
                          style={styles.select}
                        >
                          {((settings.target.target || '').toUpperCase().includes('ESP32') || (settings.target.target || '').toUpperCase().includes('ESP8266')) ? (
                            <>
                              <option value="esp-idf">ESP-IDF (Official FreeRTOS C/C++)</option>
                              <option value="arduino">Arduino-ESP32 Core (C++)</option>
                              <option value="baremetal">Bare-Metal Direct Registers (Pure C)</option>
                              <option value="micropython">MicroPython Embedded Runtime (Python)</option>
                            </>
                          ) : (
                            <>
                              <option value="mbed">Mbed-CE (C++ Object-Oriented Framework)</option>
                              <option value="cmsis">Bare-Metal CMSIS (Direct Register Control)</option>
                              <option value="hal">Vendor HAL / LL Driver SDK</option>
                              <option value="micropython">MicroPython Embedded Runtime (Python)</option>
                            </>
                          )}
                        </select>
                      </div>
                    </div>

                    <div style={styles.grid2}>
                      <div style={styles.formGroup}>
                        <label style={styles.label}>Silicon Provider / Vendor</label>
                        <input
                          type="text"
                          value={settings.target.vendor}
                          onChange={e => setSettings({ ...settings, target: { ...settings.target, vendor: e.target.value } })}
                          style={styles.input}
                        />
                      </div>

                      <div style={styles.formGroup}>
                        <label style={styles.label}>Instruction Set Architecture</label>
                        <input
                          type="text"
                          value={settings.target.instructionSet}
                          onChange={e => setSettings({ ...settings, target: { ...settings.target, instructionSet: e.target.value as any } })}
                          style={styles.input}
                        />
                      </div>
                    </div>

                    <div style={styles.grid3}>
                      <div style={styles.formGroup}>
                        <label style={styles.label}>MCU Part Number</label>
                        <input
                          type="text"
                          value={settings.target.mcu}
                          onChange={e => setSettings({ ...settings, target: { ...settings.target, mcu: e.target.value } })}
                          style={styles.input}
                        />
                      </div>

                      <div style={styles.formGroup}>
                        <label style={styles.label}>ARM Core Architecture</label>
                        <input
                          type="text"
                          value={settings.target.core}
                          onChange={e => setSettings({ ...settings, target: { ...settings.target, core: e.target.value } })}
                          style={styles.input}
                        />
                      </div>

                      <div style={styles.formGroup}>
                        <label style={styles.label}>Core Clock Speed (MHz)</label>
                        <input
                          type="number"
                          value={settings.target.clockSpeedMhz}
                          onChange={e => setSettings({ ...settings, target: { ...settings.target, clockSpeedMhz: parseInt(e.target.value) || 84 } })}
                          style={styles.input}
                        />
                      </div>
                    </div>

                    <div style={styles.grid3}>
                      <div style={styles.formGroup}>
                        <label style={styles.label}>Floating Point Hardware (FPU)</label>
                        <select
                          value={settings.target.fpuType}
                          onChange={e => setSettings({ ...settings, target: { ...settings.target, fpuType: e.target.value as any } })}
                          style={styles.select}
                        >
                          <option value="none">None (Software Emulation / SoftFP)</option>
                          <option value="fpv4-sp-d16">FPv4-SP-D16 (Cortex-M4 Single Prec)</option>
                          <option value="fpv5-d16">FPv5-D16 (Cortex-M7/M33 Single/Double)</option>
                          <option value="softfp">SoftFP (Hardware regs, Soft calling)</option>
                          <option value="hardfp">HardFP (Pure VFP registers)</option>
                        </select>
                      </div>

                      <div style={styles.formGroup}>
                        <label style={styles.label}>Instruction Set</label>
                        <select
                          value={settings.target.instructionSet}
                          onChange={e => setSettings({ ...settings, target: { ...settings.target, instructionSet: e.target.value as any } })}
                          style={styles.select}
                        >
                          <option value="thumb">Thumb-2 / 16-bit Thumb Mode</option>
                          <option value="arm">ARM 32-bit Native Mode</option>
                        </select>
                      </div>

                      <div style={styles.formGroup}>
                        <label style={styles.label}>Endianness</label>
                        <select
                          value={settings.target.endianness}
                          onChange={e => setSettings({ ...settings, target: { ...settings.target, endianness: e.target.value as any } })}
                          style={styles.select}
                        >
                          <option value="little">Little-Endian (Standard ARM)</option>
                          <option value="big">Big-Endian</option>
                        </select>
                      </div>
                    </div>

                    {/* Memory Layout Card */}
                    <div style={styles.memoryCard}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                        <HardDrive size={15} color="#7ee787" />
                        <span style={{ fontWeight: 600, color: '#f0f6fc', fontSize: '12.5px' }}>Device Memory Map &amp; On-Chip Partitions</span>
                      </div>

                      <div style={styles.grid2}>
                        <div style={styles.memBox}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                            <span style={{ fontWeight: 600, color: '#58a6ff' }}>ROM / Flash Memory</span>
                            <span style={{ color: '#8b949e', fontSize: '11px' }}>Base: {settings.target.flashBaseAddress}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <input
                              type="number"
                              value={settings.target.flashSizeKb}
                              onChange={e => setSettings({ ...settings, target: { ...settings.target, flashSizeKb: parseInt(e.target.value) || 512 } })}
                              style={{ ...styles.input, width: '120px' }}
                            />
                            <span style={{ fontSize: '12px', color: '#8b949e' }}>KB Flash</span>
                          </div>
                        </div>

                        <div style={styles.memBox}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                            <span style={{ fontWeight: 600, color: '#7ee787' }}>SRAM Data Memory</span>
                            <span style={{ color: '#8b949e', fontSize: '11px' }}>Base: {settings.target.ramBaseAddress}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <input
                              type="number"
                              value={settings.target.ramSizeKb}
                              onChange={e => setSettings({ ...settings, target: { ...settings.target, ramSizeKb: parseInt(e.target.value) || 96 } })}
                              style={{ ...styles.input, width: '120px' }}
                            />
                            <span style={{ fontSize: '12px', color: '#8b949e' }}>KB SRAM</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. C/C++ COMPILER TAB */}
                {activeTab === 'cpp' && (
                  <div style={styles.tabPane}>
                    <div style={styles.sectionTitle}>
                      <Code size={15} color="#58a6ff" />
                      <span>Compiler Standards, Optimization &amp; Preprocessor</span>
                    </div>

                    <div style={styles.grid3}>
                      <div style={styles.formGroup}>
                        <label style={styles.label}>Optimization Level</label>
                        <select
                          value={settings.cpp.optimizationLevel}
                          onChange={e => setSettings({ ...settings, cpp: { ...settings.cpp, optimizationLevel: e.target.value as any } })}
                          style={styles.select}
                        >
                          <option value="-Og">-Og (Debug-Friendly / Fast Compile)</option>
                          <option value="-O0">-O0 (None / No Optimization)</option>
                          <option value="-Os">-Os (Optimize for Size / Embedded Rec.)</option>
                          <option value="-O1">-O1 (Moderate Optimization)</option>
                          <option value="-O2">-O2 (Speed Optimization)</option>
                          <option value="-O3">-O3 (Aggressive / Maximum Speed)</option>
                        </select>
                      </div>

                      <div style={styles.formGroup}>
                        <label style={styles.label}>C Language Standard</label>
                        <select
                          value={settings.cpp.cStandard}
                          onChange={e => setSettings({ ...settings, cpp: { ...settings.cpp, cStandard: e.target.value as any } })}
                          style={styles.select}
                        >
                          <option value="c99">ISO C99</option>
                          <option value="c11">ISO C11 (Default)</option>
                          <option value="c17">ISO C17</option>
                          <option value="gnu99">GNU C99</option>
                          <option value="gnu11">GNU C11</option>
                        </select>
                      </div>

                      <div style={styles.formGroup}>
                        <label style={styles.label}>C++ Language Standard</label>
                        <select
                          value={settings.cpp.cppStandard}
                          onChange={e => setSettings({ ...settings, cpp: { ...settings.cpp, cppStandard: e.target.value as any } })}
                          style={styles.select}
                        >
                          <option value="c++11">ISO C++11</option>
                          <option value="c++14">ISO C++14 (Default)</option>
                          <option value="c++17">ISO C++17</option>
                          <option value="c++20">ISO C++20</option>
                          <option value="gnu++14">GNU C++14</option>
                          <option value="gnu++17">GNU C++17</option>
                        </select>
                      </div>
                    </div>

                    {/* Preprocessor Defines Tag Editor */}
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Preprocessor Defines (-D symbols)</label>
                      <div style={styles.tagInputContainer}>
                        <input
                          type="text"
                          placeholder="e.g. DEBUG=1 or TARGET_STM32F4 (Press Enter)"
                          value={newDefine}
                          onChange={e => setNewDefine(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddDefine())}
                          style={{ ...styles.input, flex: 1 }}
                        />
                        <button type="button" onClick={handleAddDefine} style={styles.addBtn}>
                          <Plus size={13} /> Add
                        </button>
                      </div>

                      <div style={styles.tagList}>
                        {settings.cpp.defines.map(def => (
                          <span key={def} style={styles.tag}>
                            <code>-D{def}</code>
                            <button type="button" onClick={() => handleRemoveDefine(def)} style={styles.tagRemoveBtn}>
                              <X size={11} />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Include Paths Tag Editor */}
                    <div style={styles.formGroup}>
                      <label style={styles.label}>User Include Directories (-I paths)</label>
                      <div style={styles.tagInputContainer}>
                        <input
                          type="text"
                          placeholder="e.g. include or drivers/sensors (Press Enter)"
                          value={newInclude}
                          onChange={e => setNewInclude(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAddInclude())}
                          style={{ ...styles.input, flex: 1 }}
                        />
                        <button type="button" onClick={handleAddInclude} style={styles.addBtn}>
                          <Plus size={13} /> Add
                        </button>
                      </div>

                      <div style={styles.tagList}>
                        {settings.cpp.includePaths.map(inc => (
                          <span key={inc} style={{ ...styles.tag, borderColor: 'rgba(126, 231, 135, 0.3)', backgroundColor: 'rgba(126, 231, 135, 0.08)' }}>
                            <code>-I{inc}</code>
                            <button type="button" onClick={() => handleRemoveInclude(inc)} style={styles.tagRemoveBtn}>
                              <X size={11} />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Compiler Warning Toggles */}
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Diagnostic Warnings &amp; Quality Checks</label>
                      <div style={styles.checkboxGrid}>
                        {[
                          { key: 'all', label: 'All Warnings (-Wall)', desc: 'Standard compiler warnings' },
                          { key: 'extra', label: 'Extra Warnings (-Wextra)', desc: 'Additional rigorous checks' },
                          { key: 'error', label: 'Warnings as Errors (-Werror)', desc: 'Fail build on any warning' },
                          { key: 'pedantic', label: 'Pedantic Warnings (-Wpedantic)', desc: 'Strict standard conformance' },
                          { key: 'shadow', label: 'Shadowed Variables (-Wshadow)', desc: 'Warn on variable shadowing' }
                        ].map(item => (
                          <label key={item.key} style={styles.checkboxLabel}>
                            <input
                              type="checkbox"
                              checked={(settings.cpp.warnings as any)[item.key]}
                              onChange={e => setSettings({
                                ...settings,
                                cpp: {
                                  ...settings.cpp,
                                  warnings: {
                                    ...settings.cpp.warnings,
                                    [item.key]: e.target.checked
                                  }
                                }
                              })}
                              style={{ marginRight: 8 }}
                            />
                            <div>
                              <div style={{ fontSize: '12px', fontWeight: 600, color: '#f0f6fc' }}>{item.label}</div>
                              <div style={{ fontSize: '10.5px', color: '#8b949e' }}>{item.desc}</div>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Language Feature Toggles */}
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Runtime &amp; Code Generation Features</label>
                      <div style={styles.checkboxGrid}>
                        <label style={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={settings.cpp.floatPrintf}
                            onChange={e => setSettings({ ...settings, cpp: { ...settings.cpp, floatPrintf: e.target.checked } })}
                            style={{ marginRight: 8 }}
                          />
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#f0f6fc' }}>Floating Point printf (-u _printf_float)</div>
                            <div style={{ fontSize: '10.5px', color: '#8b949e' }}>Enables %f and %lf formatting in printf/sprintf</div>
                          </div>
                        </label>

                        <label style={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={settings.cpp.strictIso}
                            onChange={e => setSettings({ ...settings, cpp: { ...settings.cpp, strictIso: e.target.checked } })}
                            style={{ marginRight: 8 }}
                          />
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#f0f6fc' }}>Strict Volatile Bitfields</div>
                            <div style={{ fontSize: '10.5px', color: '#8b949e' }}>Hardware register bitfield atomic access rules</div>
                          </div>
                        </label>

                        <label style={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={settings.cpp.enableExceptions}
                            onChange={e => setSettings({ ...settings, cpp: { ...settings.cpp, enableExceptions: e.target.checked } })}
                            style={{ marginRight: 8 }}
                          />
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#f0f6fc' }}>C++ Exceptions (-fexceptions)</div>
                            <div style={{ fontSize: '10.5px', color: '#8b949e' }}>Disabled by default on microcontrollers to save RAM</div>
                          </div>
                        </label>

                        <label style={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={settings.cpp.charIsSigned}
                            onChange={e => setSettings({ ...settings, cpp: { ...settings.cpp, charIsSigned: e.target.checked } })}
                            style={{ marginRight: 8 }}
                          />
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#f0f6fc' }}>Signed 'char' Type (-fsigned-char)</div>
                            <div style={{ fontSize: '10.5px', color: '#8b949e' }}>Treat plain char as signed (-128 to 127)</div>
                          </div>
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. LINKER TAB */}
                {activeTab === 'linker' && (
                  <div style={styles.tabPane}>
                    <div style={styles.sectionTitle}>
                      <Link2 size={15} color="#58a6ff" />
                      <span>Linker Scripts, Garbage Collection &amp; Memory Layout</span>
                    </div>

                    <div style={styles.formGroup}>
                      <label style={styles.label}>Linker Script Selection</label>
                      <div style={{ display: 'flex', gap: '16px', marginBottom: '10px' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: '#f0f6fc', cursor: 'pointer' }}>
                          <input
                            type="radio"
                            name="linkerScriptMode"
                            checked={settings.linker.linkerScriptMode === 'auto'}
                            onChange={() => setSettings({ ...settings, linker: { ...settings.linker, linkerScriptMode: 'auto' } })}
                          />
                          Auto-Select for Target Architecture (Mbed CE Core LD)
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: '#f0f6fc', cursor: 'pointer' }}>
                          <input
                            type="radio"
                            name="linkerScriptMode"
                            checked={settings.linker.linkerScriptMode === 'custom'}
                            onChange={() => setSettings({ ...settings, linker: { ...settings.linker, linkerScriptMode: 'custom' } })}
                          />
                          Custom Linker Script File (.ld)
                        </label>
                      </div>

                      {settings.linker.linkerScriptMode === 'custom' && (
                        <input
                          type="text"
                          placeholder="e.g. ${CMAKE_CURRENT_SOURCE_DIR}/custom_stm32f401.ld"
                          value={settings.linker.customLinkerScript}
                          onChange={e => setSettings({ ...settings, linker: { ...settings.linker, customLinkerScript: e.target.value } })}
                          style={styles.input}
                        />
                      )}
                    </div>

                    <div style={styles.formGroup}>
                      <label style={styles.label}>Linker Optimizations &amp; Diagnostics</label>
                      <div style={styles.checkboxGrid}>
                        <label style={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={settings.linker.garbageCollectSections}
                            onChange={e => setSettings({ ...settings, linker: { ...settings.linker, garbageCollectSections: e.target.checked } })}
                            style={{ marginRight: 8 }}
                          />
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#f0f6fc' }}>Unused Section Garbage Collection (-Wl,--gc-sections)</div>
                            <div style={{ fontSize: '10.5px', color: '#8b949e' }}>Strips unreferenced functions/data, greatly reducing Flash usage</div>
                          </div>
                        </label>

                        <label style={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={settings.linker.generateMapFile}
                            onChange={e => setSettings({ ...settings, linker: { ...settings.linker, generateMapFile: e.target.checked } })}
                            style={{ marginRight: 8 }}
                          />
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#f0f6fc' }}>Generate Map File (-Wl,-Map=mbed_app.map)</div>
                            <div style={{ fontSize: '10.5px', color: '#8b949e' }}>Enables in-IDE Memory Map Visualizer and section inspection</div>
                          </div>
                        </label>

                        <label style={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={settings.linker.printMemoryUsage}
                            onChange={e => setSettings({ ...settings, linker: { ...settings.linker, printMemoryUsage: e.target.checked } })}
                            style={{ marginRight: 8 }}
                          />
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#f0f6fc' }}>Print Memory Usage (-Wl,--print-memory-usage)</div>
                            <div style={{ fontSize: '10.5px', color: '#8b949e' }}>Prints exact Flash and RAM partition stats into build log</div>
                          </div>
                        </label>

                        <label style={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={settings.linker.nanoSpecs}
                            onChange={e => setSettings({ ...settings, linker: { ...settings.linker, nanoSpecs: e.target.checked } })}
                            style={{ marginRight: 8 }}
                          />
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#f0f6fc' }}>Use Newlib Nano Runtime (--specs=nano.specs)</div>
                            <div style={{ fontSize: '10.5px', color: '#8b949e' }}>Compact C standard library optimized for embedded microcontrollers</div>
                          </div>
                        </label>

                        <label style={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={settings.linker.linkMathLib}
                            onChange={e => setSettings({ ...settings, linker: { ...settings.linker, linkMathLib: e.target.checked } })}
                            style={{ marginRight: 8 }}
                          />
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#f0f6fc' }}>Link Standard Math Library (-lm)</div>
                            <div style={{ fontSize: '10.5px', color: '#8b949e' }}>Includes sin, cos, sqrt, pow, atan2 and trigonometric functions</div>
                          </div>
                        </label>

                        <label style={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={settings.linker.enableSemihosting}
                            onChange={e => setSettings({ ...settings, linker: { ...settings.linker, enableSemihosting: e.target.checked } })}
                            style={{ marginRight: 8 }}
                          />
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#f0f6fc' }}>ARM Semihosting (--specs=rdimon.specs)</div>
                            <div style={{ fontSize: '10.5px', color: '#8b949e' }}>Route I/O directly through GDB debugger console (halt-on-print)</div>
                          </div>
                        </label>
                      </div>
                    </div>

                    <div style={styles.formGroup}>
                      <label style={styles.label}>Additional Linker Flags</label>
                      <input
                        type="text"
                        placeholder="e.g. -Wl,--wrap=malloc"
                        value={settings.linker.customLinkerFlags}
                        onChange={e => setSettings({ ...settings, linker: { ...settings.linker, customLinkerFlags: e.target.value } })}
                        style={styles.input}
                      />
                    </div>
                  </div>
                )}

                {/* 4. HARDWARE DEBUGGER TAB */}
                {activeTab === 'debugger' && (
                  <div style={styles.tabPane}>
                    <div style={styles.sectionTitle}>
                      <Bug size={15} color="#58a6ff" />
                      <span>Hardware In-Circuit Debugger &amp; Probe Configuration</span>
                    </div>

                    <div style={styles.grid2}>
                      <div style={styles.formGroup}>
                        <label style={styles.label}>Hardware Debug Probe</label>
                        <select
                          value={settings.debugger.probeType}
                          onChange={e => setSettings({ ...settings, debugger: { ...settings.debugger, probeType: e.target.value as any } })}
                          style={styles.select}
                        >
                          <option value="stlink">ST-LINK (V2 / V2.1 / V3 On-board &amp; External)</option>
                          <option value="cmsis-dap">CMSIS-DAP / DAPLink (NXP, RP2040, Keil)</option>
                          <option value="jlink">SEGGER J-Link / J-Trace</option>
                          <option value="openocd">OpenOCD Universal Hardware Bridge</option>
                          <option value="pyocd">pyOCD Python CMSIS-DAP Server</option>
                        </select>
                      </div>

                      <div style={styles.formGroup}>
                        <label style={styles.label}>GDB Server TCP Port</label>
                        <input
                          type="number"
                          value={settings.debugger.gdbPort}
                          onChange={e => setSettings({ ...settings, debugger: { ...settings.debugger, gdbPort: parseInt(e.target.value) || 3333 } })}
                          style={styles.input}
                        />
                      </div>
                    </div>

                    <div style={styles.grid3}>
                      <div style={styles.formGroup}>
                        <label style={styles.label}>Interface Clock (kHz)</label>
                        <input
                          type="number"
                          value={settings.debugger.interfaceSpeedKhz}
                          onChange={e => setSettings({ ...settings, debugger: { ...settings.debugger, interfaceSpeedKhz: parseInt(e.target.value) || 4000 } })}
                          style={styles.input}
                        />
                      </div>

                      <div style={styles.formGroup}>
                        <label style={styles.label}>Reset &amp; Halt Strategy</label>
                        <select
                          value={settings.debugger.resetType}
                          onChange={e => setSettings({ ...settings, debugger: { ...settings.debugger, resetType: e.target.value as any } })}
                          style={styles.select}
                        >
                          <option value="sysresetreq">SYSRESETREQ (Core System Reset)</option>
                          <option value="vectreset">VECTRESET (CPU Core Only Reset)</option>
                          <option value="hardware">Hardware Pin (NRST)</option>
                          <option value="software">Software Soft-Halt</option>
                        </select>
                      </div>

                      <div style={styles.formGroup}>
                        <label style={styles.label}>CMSIS-SVD Register Spec File</label>
                        <input
                          type="text"
                          value={settings.debugger.svdFile}
                          onChange={e => setSettings({ ...settings, debugger: { ...settings.debugger, svdFile: e.target.value } })}
                          style={styles.input}
                        />
                      </div>
                    </div>

                    <div style={styles.formGroup}>
                      <label style={styles.label}>Flash Programming &amp; Execution Control</label>
                      <div style={styles.checkboxGrid}>
                        <label style={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={settings.debugger.verifyFlash}
                            onChange={e => setSettings({ ...settings, debugger: { ...settings.debugger, verifyFlash: e.target.checked } })}
                            style={{ marginRight: 8 }}
                          />
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#f0f6fc' }}>Verify Flash on Write</div>
                            <div style={{ fontSize: '10.5px', color: '#8b949e' }}>Reads back written bytes to ensure zero bit flips</div>
                          </div>
                        </label>

                        <label style={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={settings.debugger.runToMainOnHalt}
                            onChange={e => setSettings({ ...settings, debugger: { ...settings.debugger, runToMainOnHalt: e.target.checked } })}
                            style={{ marginRight: 8 }}
                          />
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#f0f6fc' }}>Run to main() on Launch</div>
                            <div style={{ fontSize: '10.5px', color: '#8b949e' }}>Automatically skips Reset_Handler and halts at main() entry</div>
                          </div>
                        </label>

                        <label style={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={settings.debugger.enableRttLogging}
                            onChange={e => setSettings({ ...settings, debugger: { ...settings.debugger, enableRttLogging: e.target.checked } })}
                            style={{ marginRight: 8 }}
                          />
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#f0f6fc' }}>Enable SEGGER RTT Console</div>
                            <div style={{ fontSize: '10.5px', color: '#8b949e' }}>Zero-overhead real-time telemetry buffer</div>
                          </div>
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                {/* 5. USER & BUILD STEPS TAB */}
                {activeTab === 'user' && (
                  <div style={styles.tabPane}>
                    <div style={styles.sectionTitle}>
                      <Terminal size={15} color="#58a6ff" />
                      <span>Custom Artifacts, Pre/Post-Build Steps &amp; Flags</span>
                    </div>

                    <div style={styles.formGroup}>
                      <label style={styles.label}>Binary Artifact Outputs</label>
                      <div style={styles.checkboxGrid}>
                        <label style={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={settings.user.generateBin}
                            onChange={e => setSettings({ ...settings, user: { ...settings.user, generateBin: e.target.checked } })}
                            style={{ marginRight: 8 }}
                          />
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#f0f6fc' }}>Generate Raw Binary (.bin)</div>
                            <div style={{ fontSize: '10.5px', color: '#8b949e' }}>Ready for drag-and-drop mass-storage programming</div>
                          </div>
                        </label>

                        <label style={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={settings.user.generateHex}
                            onChange={e => setSettings({ ...settings, user: { ...settings.user, generateHex: e.target.checked } })}
                            style={{ marginRight: 8 }}
                          />
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#f0f6fc' }}>Generate Intel HEX (.hex)</div>
                            <div style={{ fontSize: '10.5px', color: '#8b949e' }}>Formatted with memory offset addresses for standalone flashers</div>
                          </div>
                        </label>

                        <label style={styles.checkboxLabel}>
                          <input
                            type="checkbox"
                            checked={settings.user.generateDisassembly}
                            onChange={e => setSettings({ ...settings, user: { ...settings.user, generateDisassembly: e.target.checked } })}
                            style={{ marginRight: 8 }}
                          />
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#f0f6fc' }}>Generate Disassembly (.asm)</div>
                            <div style={{ fontSize: '10.5px', color: '#8b949e' }}>Produces arm-none-eabi-objdump machine instruction listing</div>
                          </div>
                        </label>
                      </div>
                    </div>

                    <div style={styles.formGroup}>
                      <label style={styles.label}>Pre-Build Command Script</label>
                      <input
                        type="text"
                        placeholder="e.g. python scripts/generate_version.py"
                        value={settings.user.preBuildCommand}
                        onChange={e => setSettings({ ...settings, user: { ...settings.user, preBuildCommand: e.target.value } })}
                        style={styles.input}
                      />
                    </div>

                    <div style={styles.formGroup}>
                      <label style={styles.label}>Post-Build Command Script</label>
                      <input
                        type="text"
                        placeholder="e.g. python scripts/checksum_injector.py"
                        value={settings.user.postBuildCommand}
                        onChange={e => setSettings({ ...settings, user: { ...settings.user, postBuildCommand: e.target.value } })}
                        style={styles.input}
                      />
                    </div>

                    <div style={styles.grid2}>
                      <div style={styles.formGroup}>
                        <label style={styles.label}>Extra CMake Flags</label>
                        <input
                          type="text"
                          placeholder="e.g. -DENABLE_LTO=ON"
                          value={settings.user.customCmakeFlags}
                          onChange={e => setSettings({ ...settings, user: { ...settings.user, customCmakeFlags: e.target.value } })}
                          style={styles.input}
                        />
                      </div>

                      <div style={styles.formGroup}>
                        <label style={styles.label}>Extra GCC Compiler Flags</label>
                        <input
                          type="text"
                          placeholder="e.g. -fstack-usage -Wno-unused-parameter"
                          value={settings.user.customCompilerFlags}
                          onChange={e => setSettings({ ...settings, user: { ...settings.user, customCompilerFlags: e.target.value } })}
                          style={styles.input}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Status Notice */}
        {statusMessage && (
          <div style={styles.statusNotice}>
            <AlertCircle size={14} color="#58a6ff" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div style={styles.footer}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#8b949e', fontSize: '11.5px' }}>
            <span>Shortcut: <strong>Alt+F7</strong></span>
          </div>

          <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px' }}>
            <button type="button" onClick={onClose} style={styles.secondaryBtn}>
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleSave(false)}
              disabled={isSaving || !settings}
              style={styles.primaryBtn}
            >
              {saveSuccess ? (
                <>
                  <Check size={14} style={{ marginRight: 6 }} /> Saved!
                </>
              ) : (
                'Save Settings'
              )}
            </button>
            <button
              type="button"
              onClick={() => handleSave(true)}
              disabled={isSaving || !settings}
              style={styles.accentBtn}
              title="Save settings and immediately run a fresh project build"
            >
              Save &amp; Rebuild (F7)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  overlay: {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    backdropFilter: 'blur(4px)',
    zIndex: 2500,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px'
  },
  modal: {
    width: '920px',
    maxWidth: '96vw',
    height: '660px',
    maxHeight: '92vh',
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '12px',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    boxShadow: '0 24px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(88,166,255,0.15)'
  },
  header: {
    padding: '16px 20px',
    borderBottom: '1px solid #21262d',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    background: 'linear-gradient(135deg, rgba(88,166,255,0.06), rgba(126,231,135,0.02))'
  },
  headerIcon: {
    width: '38px',
    height: '38px',
    borderRadius: '8px',
    backgroundColor: 'rgba(88,166,255,0.1)',
    border: '1px solid rgba(88,166,255,0.25)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  title: {
    margin: 0,
    fontSize: '15px',
    fontWeight: 700,
    color: '#f0f6fc',
    fontFamily: "'Inter', sans-serif"
  },
  subtitle: {
    margin: '2px 0 0 0',
    fontSize: '11.5px',
    color: '#8b949e'
  },
  targetBadge: {
    fontSize: '11px',
    fontWeight: 600,
    padding: '2px 8px',
    borderRadius: '4px',
    backgroundColor: 'rgba(88, 166, 255, 0.15)',
    color: '#58a6ff',
    border: '1px solid rgba(88, 166, 255, 0.3)'
  },
  closeBtn: {
    background: 'transparent',
    border: 'none',
    color: '#8b949e',
    cursor: 'pointer',
    padding: '6px',
    borderRadius: '6px',
    display: 'flex',
    alignItems: 'center'
  },
  container: {
    flex: 1,
    display: 'flex',
    overflow: 'hidden'
  },
  sidebar: {
    width: '240px',
    backgroundColor: '#090d13',
    borderRight: '1px solid #21262d',
    display: 'flex',
    flexDirection: 'column',
    padding: '10px 0',
    flexShrink: 0
  },
  tabButton: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '2px',
    padding: '10px 16px',
    border: 'none',
    cursor: 'pointer',
    textAlign: 'left',
    fontSize: '13px',
    transition: 'all 0.15s ease'
  },
  tabDesc: {
    fontSize: '10.5px',
    color: '#6e7681',
    marginLeft: '24px'
  },
  content: {
    flex: 1,
    overflowY: 'auto',
    padding: '20px 24px',
    backgroundColor: '#0d1117'
  },
  tabPane: {
    display: 'flex',
    flexDirection: 'column',
    gap: '18px'
  },
  sectionTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '13.5px',
    fontWeight: 700,
    color: '#f0f6fc',
    paddingBottom: '8px',
    borderBottom: '1px solid #21262d'
  },
  grid2: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '16px'
  },
  grid3: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr 1fr',
    gap: '14px'
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  label: {
    fontSize: '11.5px',
    fontWeight: 600,
    color: '#8b949e',
    letterSpacing: '0.2px'
  },
  input: {
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '6px',
    padding: '7px 10px',
    color: '#f0f6fc',
    fontSize: '12.5px',
    fontFamily: "'JetBrains Mono', Consolas, monospace",
    outline: 'none'
  },
  select: {
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '6px',
    padding: '7px 10px',
    color: '#f0f6fc',
    fontSize: '12.5px',
    outline: 'none',
    cursor: 'pointer'
  },
  memoryCard: {
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '8px',
    padding: '14px'
  },
  memBox: {
    backgroundColor: '#0d1117',
    border: '1px solid #21262d',
    borderRadius: '6px',
    padding: '10px 12px'
  },
  tagInputContainer: {
    display: 'flex',
    gap: '8px',
    alignItems: 'center'
  },
  addBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: 'rgba(88, 166, 255, 0.15)',
    border: '1px solid rgba(88, 166, 255, 0.3)',
    borderRadius: '6px',
    color: '#58a6ff',
    padding: '7px 14px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  tagList: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
    marginTop: '6px'
  },
  tag: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'rgba(88, 166, 255, 0.1)',
    border: '1px solid rgba(88, 166, 255, 0.25)',
    borderRadius: '4px',
    padding: '3px 8px',
    fontSize: '11.5px',
    color: '#79c0ff'
  },
  tagRemoveBtn: {
    background: 'transparent',
    border: 'none',
    color: '#8b949e',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    padding: '1px'
  },
  checkboxGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '10px'
  },
  checkboxLabel: {
    display: 'flex',
    alignItems: 'flex-start',
    backgroundColor: '#161b22',
    border: '1px solid #21262d',
    borderRadius: '6px',
    padding: '8px 12px',
    cursor: 'pointer'
  },
  statusNotice: {
    padding: '8px 20px',
    backgroundColor: 'rgba(88, 166, 255, 0.08)',
    borderTop: '1px solid #21262d',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '12px',
    color: '#58a6ff'
  },
  footer: {
    padding: '12px 20px',
    borderTop: '1px solid #21262d',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#090d13'
  },
  resetBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'transparent',
    border: '1px solid #30363d',
    borderRadius: '6px',
    color: '#8b949e',
    padding: '6px 12px',
    fontSize: '11px',
    fontWeight: 600,
    cursor: 'pointer',
    width: '100%',
    justifyContent: 'center'
  },
  secondaryBtn: {
    backgroundColor: 'transparent',
    border: '1px solid #30363d',
    borderRadius: '6px',
    color: '#c9d1d9',
    padding: '7px 16px',
    fontSize: '12.5px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  primaryBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#238636',
    border: '1px solid #3fb950',
    borderRadius: '6px',
    color: '#ffffff',
    padding: '7px 18px',
    fontSize: '12.5px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  accentBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#1f6feb',
    border: '1px solid #388bfd',
    borderRadius: '6px',
    color: '#ffffff',
    padding: '7px 18px',
    fontSize: '12.5px',
    fontWeight: 600,
    cursor: 'pointer',
    boxShadow: '0 0 10px rgba(31, 111, 235, 0.3)'
  },
  loadingWrapper: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '300px',
    gap: '12px',
    color: '#8b949e',
    fontSize: '13px'
  },
  spinner: {
    width: '32px',
    height: '32px',
    border: '3px solid #21262d',
    borderTopColor: '#58a6ff',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  }
};
