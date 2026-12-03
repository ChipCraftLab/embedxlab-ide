import React, { useState, useEffect } from 'react';
import { X, Palette, Check, Sun, Moon, Sparkles, Monitor, Sliders } from 'lucide-react';
import { ThemePreset, UserSettings } from '../types';
import { fetchUserSettings, updateUserSettings } from '../api';

interface ThemeSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onThemeChanged?: (theme: ThemePreset, accentColor: string, fontSize?: number, tabSize?: number) => void;
}

export const THEME_PRESETS: { id: ThemePreset; name: string; desc: string; bg: string; surface: string; accent: string; text: string; monaco: string }[] = [
  {
    id: 'dark',
    name: 'EmbedX Dark (VS Modern)',
    desc: 'Default balanced dark mode engineered for embedded development.',
    bg: '#0d1117',
    surface: '#161b22',
    accent: '#58a6ff',
    text: '#f0f6fc',
    monaco: 'embedx-dark'
  },
  {
    id: 'tokyo-night',
    name: 'Tokyo Night',
    desc: 'Deep indigo & violet theme inspired by the visual vibe of downtown Tokyo.',
    bg: '#1a1b26',
    surface: '#24283b',
    accent: '#7aa2f7',
    text: '#c0caf5',
    monaco: 'tokyo-night'
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk Neon',
    desc: 'High-energy futuristic palette with electric cyan & neon highlights.',
    bg: '#0b0e14',
    surface: '#131721',
    accent: '#00f0ff',
    text: '#ffffff',
    monaco: 'cyberpunk'
  },
  {
    id: 'light',
    name: 'EmbedX Light (Modern Day)',
    desc: 'Crisp, high-contrast daylight mode with clear typography for bright workspaces.',
    bg: '#ffffff',
    surface: '#f6f8fa',
    accent: '#0969da',
    text: '#1f2328',
    monaco: 'embedx-light'
  },
  {
    id: 'high-contrast',
    name: 'High Contrast (OLED)',
    desc: 'Maximum contrast pure black background with ultra-vibrant borders.',
    bg: '#000000',
    surface: '#0a0a0a',
    accent: '#00ff66',
    text: '#ffffff',
    monaco: 'hc-black'
  }
];

export const ACCENT_SWATCHES = [
  { color: '#58a6ff', name: 'Electric Blue' },
  { color: '#7ee787', name: 'Mint Green' },
  { color: '#d29922', name: 'Amber Gold' },
  { color: '#bc8cff', name: 'Violet Purple' },
  { color: '#f0883e', name: 'Warm Orange' },
  { color: '#ff7b72', name: 'Coral Red' },
  { color: '#00f0ff', name: 'Neon Cyan' }
];

export function applyThemeToDOM(themeId: ThemePreset, accentColor: string) {
  const preset = THEME_PRESETS.find((p) => p.id === themeId) || THEME_PRESETS[0];
  const root = document.documentElement;

  document.documentElement.setAttribute('data-theme', themeId);
  document.body.setAttribute('data-theme', themeId);

  root.style.setProperty('--bg-app', preset.bg);
  root.style.setProperty('--bg-surface', preset.surface);
  root.style.setProperty('--bg-surface-secondary', themeId === 'light' ? '#eaeef2' : preset.bg);
  root.style.setProperty('--text-primary', preset.text);
  root.style.setProperty(
    '--text-secondary',
    themeId === 'light' ? '#57606a' :
    themeId === 'high-contrast' ? '#00ff66' :
    themeId === 'tokyo-night' ? '#9aa5ce' :
    themeId === 'cyberpunk' ? '#00f0ff' : '#8b949e'
  );
  root.style.setProperty('--color-accent', accentColor || preset.accent);
  root.style.setProperty(
    '--border-color',
    themeId === 'high-contrast' ? '#00ff66' :
    themeId === 'light' ? '#d0d7de' :
    themeId === 'tokyo-night' ? '#414868' :
    themeId === 'cyberpunk' ? 'rgba(0, 240, 255, 0.35)' : '#30363d'
  );
  root.style.setProperty(
    '--border-subtle',
    themeId === 'high-contrast' ? 'rgba(0, 255, 102, 0.4)' :
    themeId === 'light' ? '#eaeef2' :
    themeId === 'tokyo-night' ? '#292e42' :
    themeId === 'cyberpunk' ? '#1f2430' : '#21262d'
  );
  root.style.setProperty(
    '--bg-hover',
    themeId === 'high-contrast' ? 'rgba(0, 255, 102, 0.2)' :
    themeId === 'light' ? 'rgba(0, 0, 0, 0.06)' :
    themeId === 'cyberpunk' ? 'rgba(0, 240, 255, 0.12)' : 'rgba(255, 255, 255, 0.08)'
  );

  try {
    localStorage.setItem('embedxlab_theme', themeId);
    localStorage.setItem('embedxlab_accent', accentColor || preset.accent);
  } catch {}
}

export const ThemeSelectorModal: React.FC<ThemeSelectorModalProps> = ({
  isOpen,
  onClose,
  onThemeChanged
}) => {
  const [selectedTheme, setSelectedTheme] = useState<ThemePreset>(() => {
    try {
      return (localStorage.getItem('embedxlab_theme') as ThemePreset) || 'dark';
    } catch {
      return 'dark';
    }
  });
  const [accentColor, setAccentColor] = useState<string>(() => {
    try {
      return localStorage.getItem('embedxlab_accent') || '#58a6ff';
    } catch {
      return '#58a6ff';
    }
  });
  const [fontSize, setFontSize] = useState<number>(13);
  const [tabSize, setTabSize] = useState<number>(4);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    async function load() {
      try {
        const settings = await fetchUserSettings();
        if (settings) {
          setSelectedTheme(settings.theme || 'dark');
          setAccentColor(settings.accentColor || '#58a6ff');
          setFontSize(settings.editorFontSize || 13);
          setTabSize(settings.editorTabSize || 4);
        }
      } catch (err) {
        console.error('Failed to load settings:', err);
      }
    }
    load();
  }, [isOpen]);

  const handleSelectTheme = (theme: ThemePreset) => {
    setSelectedTheme(theme);
    const preset = THEME_PRESETS.find((p) => p.id === theme);
    if (preset) {
      applyThemeToDOM(theme, accentColor);
      if (onThemeChanged) onThemeChanged(theme, accentColor, fontSize, tabSize);
    }
  };

  const handleSelectAccent = (color: string) => {
    setAccentColor(color);
    applyThemeToDOM(selectedTheme, color);
    if (onThemeChanged) onThemeChanged(selectedTheme, color, fontSize, tabSize);
  };

  const handleFontSizeChange = (size: number) => {
    setFontSize(size);
    if (onThemeChanged) onThemeChanged(selectedTheme, accentColor, size, tabSize);
  };

  const handleTabSizeChange = (size: number) => {
    setTabSize(size);
    if (onThemeChanged) onThemeChanged(selectedTheme, accentColor, fontSize, size);
  };

  const handleSave = async () => {
    setIsSaving(true);
    const preset = THEME_PRESETS.find((p) => p.id === selectedTheme);
    try {
      await updateUserSettings({
        theme: selectedTheme,
        accentColor,
        editorFontSize: fontSize,
        editorTabSize: tabSize,
        monacoTheme: preset?.monaco || 'vs-dark'
      });
      applyThemeToDOM(selectedTheme, accentColor);
      if (onThemeChanged) onThemeChanged(selectedTheme, accentColor, fontSize, tabSize);
      onClose();
    } catch (err) {
      console.error('Failed to save settings:', err);
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Palette size={18} color={accentColor} />
            <div>
              <h3 style={styles.title}>Theme &amp; UI Color Customizer</h3>
              <div style={{ fontSize: '11px', color: '#8b949e' }}>
                Select editor color theme, accent palette &amp; typography preferences
              </div>
            </div>
          </div>
          <button onClick={onClose} style={styles.closeBtn}>
            <X size={16} color="#8b949e" />
          </button>
        </div>

        <div style={styles.body}>
          {/* Theme Presets Grid */}
          <div style={styles.section}>
            <label style={styles.sectionLabel}>IDE Color Palette Presets</label>
            <div style={styles.themeGrid}>
              {THEME_PRESETS.map((preset) => {
                const isSelected = selectedTheme === preset.id;
                return (
                  <div
                    key={preset.id}
                    onClick={() => handleSelectTheme(preset.id)}
                    style={{
                      ...styles.themeCard,
                      backgroundColor: preset.surface,
                      borderColor: isSelected ? accentColor : '#30363d',
                      boxShadow: isSelected ? `0 0 10px ${accentColor}33` : 'none'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: preset.accent }} />
                        <span style={{ fontSize: '12px', fontWeight: 700, color: preset.text }}>{preset.name}</span>
                      </div>
                      {isSelected && <Check size={14} color={accentColor} />}
                    </div>

                    <div style={{ 
                      fontSize: '10.5px', 
                      color: preset.id === 'light' ? '#57606a' : preset.id === 'high-contrast' ? '#ffffff' : '#8b949e', 
                      lineHeight: 1.35, 
                      marginBottom: 8 
                    }}>
                      {preset.desc}
                    </div>

                    {/* Preview Mini Swatch Bar */}
                    <div style={{ display: 'flex', gap: 4 }}>
                      <span style={{ flex: 1, height: '6px', borderRadius: '2px', backgroundColor: preset.bg }} />
                      <span style={{ flex: 1, height: '6px', borderRadius: '2px', backgroundColor: preset.surface }} />
                      <span style={{ flex: 1, height: '6px', borderRadius: '2px', backgroundColor: preset.accent }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Accent Color Swatches */}
          <div style={styles.section}>
            <label style={styles.sectionLabel}>Primary UI Accent Color</label>
            <div style={styles.swatchRow}>
              {ACCENT_SWATCHES.map((swatch) => {
                const isChosen = accentColor.toLowerCase() === swatch.color.toLowerCase();
                return (
                  <div
                    key={swatch.color}
                    onClick={() => handleSelectAccent(swatch.color)}
                    style={{
                      ...styles.swatchCircle,
                      backgroundColor: swatch.color,
                      borderColor: isChosen ? '#ffffff' : 'transparent',
                      transform: isChosen ? 'scale(1.15)' : 'scale(1)'
                    }}
                    title={swatch.name}
                  >
                    {isChosen && <Check size={13} color="#000000" />}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Editor Typography Settings */}
          <div style={styles.section}>
            <label style={styles.sectionLabel}>Editor &amp; Font Spacing</label>
            <div style={styles.sliderGrid}>
              <div style={styles.sliderBox}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: 4 }}>
                  <span>Editor Font Size</span>
                  <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{fontSize}px</span>
                </div>
                <input
                  type="range"
                  min="11"
                  max="18"
                  value={fontSize}
                  onChange={(e) => handleFontSizeChange(Number(e.target.value))}
                  style={styles.slider}
                />
              </div>

              <div style={styles.sliderBox}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-secondary)', marginBottom: 4 }}>
                  <span>Tab Indentation Width</span>
                  <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{tabSize} spaces</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="8"
                  step="2"
                  value={tabSize}
                  onChange={(e) => handleTabSizeChange(Number(e.target.value))}
                  style={styles.slider}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={styles.footer}>
          <button type="button" onClick={onClose} style={styles.cancelBtn}>
            Cancel
          </button>
          <button type="button" onClick={handleSave} disabled={isSaving} style={{ ...styles.saveBtn, backgroundColor: '#238636' }}>
            {isSaving ? 'Applying...' : 'Save & Apply Preferences'}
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
    backgroundColor: 'rgba(1, 4, 9, 0.75)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    backdropFilter: 'blur(3px)'
  },
  modal: {
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '10px',
    width: '640px',
    maxWidth: '92vw',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.45)',
    display: 'flex',
    flexDirection: 'column',
    maxHeight: '90vh'
  },
  header: {
    padding: '14px 18px',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'var(--bg-app)',
    borderTopLeftRadius: '10px',
    borderTopRightRadius: '10px'
  },
  title: {
    margin: 0,
    fontSize: '14px',
    fontWeight: 700,
    color: 'var(--text-primary)'
  },
  closeBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: '4px',
    display: 'flex',
    alignItems: 'center',
    color: 'var(--text-secondary)'
  },
  body: {
    padding: '18px',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  sectionLabel: {
    fontSize: '11px',
    fontWeight: 700,
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  themeGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
    gap: '10px'
  },
  themeCard: {
    border: '1px solid',
    borderRadius: '8px',
    padding: '10px 12px',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  swatchRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  swatchCircle: {
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '2px solid transparent',
    transition: 'transform 0.15s ease'
  },
  sliderGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px'
  },
  sliderBox: {
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    padding: '10px 12px'
  },
  slider: {
    width: '100%',
    cursor: 'pointer',
    accentColor: '#58a6ff'
  },
  footer: {
    padding: '12px 18px',
    borderTop: '1px solid var(--border-color)',
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '10px',
    backgroundColor: 'var(--bg-app)',
    borderBottomLeftRadius: '10px',
    borderBottomRightRadius: '10px'
  },
  cancelBtn: {
    backgroundColor: 'transparent',
    border: '1px solid var(--border-color)',
    borderRadius: '6px',
    color: 'var(--text-primary)',
    padding: '6px 14px',
    fontSize: '12px',
    cursor: 'pointer'
  },
  saveBtn: {
    border: 'none',
    borderRadius: '6px',
    color: '#ffffff',
    padding: '6px 16px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer'
  }
};
