import React, { useState, useEffect } from 'react';
import { AISettings, AIProvider, AIModelCategory } from '../types';
import { fetchAISettings, updateAISettings, fetchAIModels } from '../api';
import { X, Sparkles, Key, Server, Cpu, Check, AlertCircle, RefreshCw } from 'lucide-react';

interface AISettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSettingsSaved?: (settings: AISettings) => void;
  autocompleteEnabled?: boolean;
  onToggleAutocomplete?: (enabled: boolean) => void;
}

export const AISettingsModal: React.FC<AISettingsModalProps> = ({
  isOpen,
  onClose,
  onSettingsSaved,
  autocompleteEnabled = true,
  onToggleAutocomplete
}) => {
  const [settings, setSettings] = useState<AISettings>({
    provider: 'offline',
    model: 'embedded-expert-v1',
    ollamaUrl: 'http://localhost:11434',
    temperature: 0.2,
    maxTokens: 2048
  });

  const [availableModels, setAvailableModels] = useState<AIModelCategory[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadCurrentConfig();
    }
  }, [isOpen]);

  const loadCurrentConfig = async () => {
    try {
      const cfg = await fetchAISettings();
      setSettings(cfg);
      const models = await fetchAIModels();
      setAvailableModels(models);
    } catch (err) {
      console.error('Failed to load AI settings:', err);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const updated = await updateAISettings(settings);
      setSettings(updated);
      setSaveSuccess(true);
      if (onSettingsSaved) onSettingsSaved(updated);
      setTimeout(() => {
        setSaveSuccess(false);
        onClose();
      }, 800);
    } catch (err: any) {
      setStatusMessage(`Error saving settings: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setIsCheckingHealth(true);
    setStatusMessage(null);
    try {
      const models = await fetchAIModels();
      setAvailableModels(models);
      const provInfo = models.find((m) => m.provider === settings.provider);
      if (provInfo?.connected) {
        setStatusMessage(`✅ Successfully connected to ${settings.provider.toUpperCase()} (${provInfo.models.length} models found)`);
      } else {
        setStatusMessage(`⚠️ Could not connect to ${settings.provider.toUpperCase()}. Please check your API key or server URL.`);
      }
    } catch (err: any) {
      setStatusMessage(`❌ Connection failed: ${err.message}`);
    } finally {
      setIsCheckingHealth(false);
    }
  };

  if (!isOpen) return null;

  const currentCategory = availableModels.find((m) => m.provider === settings.provider);

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={18} color="var(--color-accent, #58a6ff)" />
            <h3 style={styles.title}>In-IDE AI Assistant Configuration</h3>
          </div>
          <button type="button" onClick={onClose} style={styles.closeBtn}>
            <X size={16} />
          </button>
        </div>

        {/* Provider Tabs */}
        <div style={styles.providerTabs}>
          {[
            { id: 'offline', label: 'Built-in Expert (Offline)', icon: Cpu },
            { id: 'gemini', label: 'Google Gemini', icon: Sparkles },
            { id: 'openai', label: 'OpenAI GPT', icon: Key },
            { id: 'anthropic', label: 'Anthropic Claude', icon: Key },
            { id: 'ollama', label: 'Local Ollama', icon: Server }
          ].map((p) => {
            const Icon = p.icon;
            const isSelected = settings.provider === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  const newProvider = p.id as AIProvider;
                  const cat = availableModels.find((m) => m.provider === newProvider);
                  const defaultModel = cat && cat.models.length > 0 ? cat.models[0] : settings.model;
                  setSettings({ ...settings, provider: newProvider, model: defaultModel });
                }}
                style={{
                  ...styles.tabBtn,
                  backgroundColor: isSelected ? 'var(--color-accent-dim, rgba(56, 139, 253, 0.15))' : 'transparent',
                  borderColor: isSelected ? 'var(--color-accent, #58a6ff)' : 'transparent',
                  color: isSelected ? 'var(--color-accent, #58a6ff)' : 'var(--text-secondary)'
                }}
              >
                <Icon size={14} style={{ marginRight: 6 }} />
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body Content */}
        <div style={styles.body}>
          {/* Provider Specific Settings */}
          {(settings.provider === 'offline' || settings.provider === 'offline-expert') && (
            <div style={{
              ...styles.infoBox,
              backgroundColor: 'rgba(56, 139, 253, 0.08)',
              border: '1px solid rgba(56, 139, 253, 0.3)',
              borderRadius: '8px',
              padding: '12px 14px'
            }}>
              <Cpu size={22} color="#58a6ff" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: 4 }}>
                  <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '13px' }}>
                    Built-in Offline Embedded Engineering Expert
                  </h4>
                  <span style={{
                    fontSize: '10px',
                    backgroundColor: 'rgba(46, 160, 67, 0.2)',
                    color: '#3fb950',
                    border: '1px solid rgba(46, 160, 67, 0.3)',
                    borderRadius: '4px',
                    padding: '1px 6px',
                    fontWeight: 600
                  }}>
                    Zero-Tokens · Instant
                  </span>
                </div>
                <p style={{ margin: '0 0 8px 0', fontSize: '11.5px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  Zero setup, no API keys, and no internet connection required. Powered by a deterministic embedded knowledge base containing MCU register definitions, pinout multiplexing, clock tree formulas, and instant compiler diagnostic heuristic resolvers.
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', backgroundColor: 'rgba(88, 166, 255, 0.15)', color: '#58a6ff' }}>
                    🎯 STMicroelectronics STM32F401RE
                  </span>
                  <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', backgroundColor: 'rgba(188, 140, 255, 0.15)', color: '#bc8cff' }}>
                    🎯 NXP FRDM-KL27Z &amp; LPC1768
                  </span>
                  <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', backgroundColor: 'rgba(210, 153, 34, 0.15)', color: '#d29922' }}>
                    🎯 Raspberry Pi RP2040 (Dual Core)
                  </span>
                  <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '4px', backgroundColor: 'rgba(46, 160, 67, 0.15)', color: '#3fb950' }}>
                    🛠️ Auto Linker &amp; Float-ABI Resolver
                  </span>
                </div>
              </div>
            </div>
          )}

          {settings.provider === 'gemini' && (
            <div style={styles.formGroup}>
              <label style={styles.label}>
                <Key size={13} style={{ marginRight: 4 }} /> Google Gemini API Key
              </label>
              <input
                type="password"
                placeholder="AIzaSy..."
                value={settings.apiKey || ''}
                onChange={(e) => setSettings({ ...settings, apiKey: e.target.value })}
                style={styles.input}
              />
              <span style={styles.helpText}>Get an API key from Google AI Studio (generativelanguage.googleapis.com)</span>
            </div>
          )}

          {settings.provider === 'openai' && (
            <div style={styles.formGroup}>
              <label style={styles.label}>
                <Key size={13} style={{ marginRight: 4 }} /> OpenAI API Key
              </label>
              <input
                type="password"
                placeholder="sk-proj-..."
                value={settings.apiKey || ''}
                onChange={(e) => setSettings({ ...settings, apiKey: e.target.value })}
                style={styles.input}
              />
            </div>
          )}

          {settings.provider === 'anthropic' && (
            <div style={styles.formGroup}>
              <label style={styles.label}>
                <Key size={13} style={{ marginRight: 4 }} /> Anthropic Claude API Key
              </label>
              <input
                type="password"
                placeholder="sk-ant-..."
                value={settings.apiKey || ''}
                onChange={(e) => setSettings({ ...settings, apiKey: e.target.value })}
                style={styles.input}
              />
            </div>
          )}

          {settings.provider === 'ollama' && (
            <div style={styles.formGroup}>
              <label style={styles.label}>
                <Server size={13} style={{ marginRight: 4 }} /> Ollama Base URL
              </label>
              <input
                type="text"
                placeholder="http://localhost:11434"
                value={settings.ollamaUrl || ''}
                onChange={(e) => setSettings({ ...settings, ollamaUrl: e.target.value })}
                style={styles.input}
              />
              <span style={styles.helpText}>Run local code models: <code>ollama run qwen2.5-coder:7b</code> or <code>deepseek-coder</code></span>
            </div>
          )}

          {/* Model Selector */}
          <div style={styles.formGroup}>
            <label style={styles.label}>Target AI Model</label>
            {currentCategory && currentCategory.models.length > 0 ? (
              <select
                value={settings.model}
                onChange={(e) => setSettings({ ...settings, model: e.target.value })}
                style={styles.select}
              >
                {currentCategory.models.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={settings.model}
                onChange={(e) => setSettings({ ...settings, model: e.target.value })}
                style={styles.input}
              />
            )}
          </div>

          {/* Temperature & Hyperparameters */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Temperature ({settings.temperature ?? 0.2})</label>
              <input
                type="range"
                min="0.0"
                max="1.0"
                step="0.05"
                value={settings.temperature ?? 0.2}
                onChange={(e) => setSettings({ ...settings, temperature: parseFloat(e.target.value) })}
                style={{ width: '100%', accentColor: 'var(--color-accent, #58a6ff)' }}
              />
              <span style={styles.helpText}>Lower values = more deterministic code</span>
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>Max Tokens</label>
              <input
                type="number"
                min="512"
                max="8192"
                step="256"
                value={settings.maxTokens ?? 2048}
                onChange={(e) => setSettings({ ...settings, maxTokens: parseInt(e.target.value) })}
                style={styles.input}
              />
            </div>
          </div>

          {/* Test Status Notice */}
          {statusMessage && (
            <div style={{ ...styles.infoBox, backgroundColor: 'rgba(255, 255, 255, 0.04)', borderColor: 'var(--border-color)' }}>
              {statusMessage.startsWith('✅') ? <Check size={16} color="#7ee787" /> : <AlertCircle size={16} color="#f85149" />}
              <span style={{ fontSize: '11.5px', color: 'var(--text-primary)' }}>{statusMessage}</span>
            </div>
          )}

          {/* AI Autocomplete Toggle */}
          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', marginTop: '4px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '3px' }}>
                  🤖 In-Editor AI Autocomplete (Ghost Text)
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                  Show AI completions inline as you type. Press Tab to accept, Esc to dismiss. Trigger manually with Ctrl+Shift+Space.
                </div>
              </div>
              <button
                type="button"
                onClick={() => onToggleAutocomplete && onToggleAutocomplete(!autocompleteEnabled)}
                style={{
                  background: autocompleteEnabled ? 'linear-gradient(90deg, #238636, #2ea043)' : 'rgba(255,255,255,0.07)',
                  border: '1px solid ' + (autocompleteEnabled ? '#3fb950' : 'var(--border-color)'),
                  borderRadius: '20px',
                  padding: '5px 16px',
                  color: autocompleteEnabled ? '#fff' : 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  minWidth: '72px',
                  transition: 'all 0.2s ease',
                  flexShrink: 0,
                  marginLeft: '16px'
                }}
              >
                {autocompleteEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div style={styles.footer}>
          <button
            type="button"
            onClick={handleTestConnection}
            disabled={isCheckingHealth}
            style={styles.secondaryBtn}
          >
            <RefreshCw size={13} style={{ marginRight: 6, animation: isCheckingHealth ? 'spin 1s linear infinite' : 'none' }} />
            <span>Test Connection</span>
          </button>

          <div style={{ marginLeft: 'auto', display: 'flex', gap: '8px' }}>
            <button type="button" onClick={onClose} style={styles.secondaryBtn}>
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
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
          </div>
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
    width: '560px',
    maxWidth: '92vw',
    boxShadow: '0 20px 48px rgba(0,0,0,0.6)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '14px 18px',
    borderBottom: '1px solid var(--border-color, #30363d)'
  },
  title: {
    margin: 0,
    fontSize: '14px',
    fontWeight: 600,
    color: 'var(--text-primary, #ffffff)'
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary, #8b949e)',
    cursor: 'pointer',
    padding: '4px',
    display: 'flex'
  },
  providerTabs: {
    display: 'flex',
    borderBottom: '1px solid var(--border-subtle, #21262d)',
    backgroundColor: 'var(--bg-app, #0d1117)',
    padding: '0 8px',
    overflowX: 'auto'
  },
  tabBtn: {
    display: 'flex',
    alignItems: 'center',
    padding: '8px 12px',
    borderBottom: '2px solid transparent',
    background: 'none',
    borderTop: 'none',
    borderLeft: 'none',
    borderRight: 'none',
    fontSize: '11.5px',
    fontWeight: 600,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'all 0.15s ease'
  },
  body: {
    padding: '16px 18px',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    maxHeight: '65vh',
    overflowY: 'auto'
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  label: {
    fontSize: '11.5px',
    fontWeight: 600,
    color: 'var(--text-primary, #c9d1d9)',
    display: 'flex',
    alignItems: 'center'
  },
  input: {
    backgroundColor: 'var(--bg-app, #0d1117)',
    border: '1px solid var(--border-color, #30363d)',
    borderRadius: '6px',
    color: 'var(--text-primary, #ffffff)',
    fontSize: '12px',
    padding: '7px 10px',
    outline: 'none'
  },
  select: {
    backgroundColor: 'var(--bg-app, #0d1117)',
    border: '1px solid var(--border-color, #30363d)',
    borderRadius: '6px',
    color: 'var(--text-primary, #ffffff)',
    fontSize: '12px',
    padding: '7px 10px',
    outline: 'none'
  },
  helpText: {
    fontSize: '10.5px',
    color: 'var(--text-secondary, #8b949e)',
    marginTop: '2px'
  },
  infoBox: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    backgroundColor: 'rgba(56, 139, 253, 0.08)',
    border: '1px solid rgba(56, 139, 253, 0.25)',
    borderRadius: '6px',
    padding: '10px 12px'
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    padding: '12px 18px',
    borderTop: '1px solid var(--border-color, #30363d)',
    backgroundColor: 'var(--bg-app, #0d1117)'
  },
  primaryBtn: {
    backgroundColor: '#238636',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '6px',
    color: '#ffffff',
    fontSize: '12px',
    fontWeight: 600,
    padding: '6px 14px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    transition: 'all 0.15s ease'
  },
  secondaryBtn: {
    backgroundColor: 'transparent',
    border: '1px solid var(--border-color, #30363d)',
    borderRadius: '6px',
    color: 'var(--text-primary, #c9d1d9)',
    fontSize: '12px',
    fontWeight: 500,
    padding: '6px 12px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center'
  }
};
