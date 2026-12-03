import React, { useEffect, useRef, useImperativeHandle, forwardRef, useCallback } from 'react';
import Editor, { OnMount } from '@monaco-editor/react';
import { X, FileCode, FileText, Link2, File } from 'lucide-react';
import { CompilerDiagnostic } from '../types';

export interface MonacoEditorHandle {
  undo: () => void;
  redo: () => void;
  format: () => void;
  find: () => void;
  focus: () => void;
  revealLine: (line: number) => void;
  insertAtCursor: (text: string) => void;
  replaceContent: (text: string) => void;
  getSelectedText: () => string;
}

interface MonacoEditorProps {
  filePath: string | null;
  openFiles?: string[];
  onSelectTab?: (filePath: string) => void;
  onCloseTab?: (filePath: string) => void;
  content: string;
  onChange: (newContent: string) => void;
  onSave?: () => void;
  diagnostics: CompilerDiagnostic[];
  selectedDiagnostic: CompilerDiagnostic | null;
  breakpoints?: { file: string; line: number; enabled: boolean }[];
  onToggleBreakpoint?: (line: number) => void;
  currentExecutionLine?: number | null;
  theme?: string;
  fontSize?: number;
  tabSize?: number;
  accentColor?: string;
  onGetAICompletion?: (context: { prefix: string; suffix: string; language: string; filePath: string }) => Promise<string>;
  aiEnabled?: boolean;
  debugIsPaused?: boolean;
}

export const MonacoEditorComponent = forwardRef<MonacoEditorHandle, MonacoEditorProps>(({
  filePath,
  openFiles,
  onSelectTab,
  onCloseTab,
  content,
  onChange,
  onSave,
  diagnostics,
  selectedDiagnostic,
  breakpoints = [],
  onToggleBreakpoint,
  currentExecutionLine,
  theme = 'dark',
  fontSize = 13,
  tabSize = 4,
  accentColor = '#58a6ff',
  onGetAICompletion,
  aiEnabled = false,
  debugIsPaused = false
}, ref) => {
  const editorRef = useRef<any>(null);
  const monacoRef = useRef<any>(null);
  const debugIsPausedRef = useRef(debugIsPaused);

  useEffect(() => {
    debugIsPausedRef.current = debugIsPaused;
  }, [debugIsPaused]);
  const decorationsRef = useRef<string[]>([]);
  const [cursorPos, setCursorPos] = React.useState<{ line: number; col: number }>({ line: 1, col: 1 });
  const [isAILoading, setIsAILoading] = React.useState(false);
  const aiProviderRef = useRef<any>(null);
  const aiDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastCompletionRef = useRef<string>('');
  const lastPrefixRef = useRef<string>('');

  useImperativeHandle(ref, () => ({
    undo: () => {
      if (editorRef.current) {
        editorRef.current.trigger('toolbar', 'undo', null);
      }
    },
    redo: () => {
      if (editorRef.current) {
        editorRef.current.trigger('toolbar', 'redo', null);
      }
    },
    format: () => {
      if (editorRef.current) {
        const action = editorRef.current.getAction('editor.action.formatDocument');
        if (action) action.run();
      }
    },
    find: () => {
      if (editorRef.current) {
        const action = editorRef.current.getAction('actions.find');
        if (action) action.run();
      }
    },
    focus: () => {
      if (editorRef.current) {
        editorRef.current.focus();
      }
    },
    revealLine: (line: number) => {
      if (editorRef.current) {
        editorRef.current.revealLineInCenter(line);
      }
    },
    insertAtCursor: (text: string) => {
      if (editorRef.current) {
        const selection = editorRef.current.getSelection();
        const op = { range: selection, text: text, forceMoveMarkers: true };
        editorRef.current.executeEdits('ai-assistant', [op]);
        editorRef.current.focus();
      }
    },
    replaceContent: (text: string) => {
      if (editorRef.current) {
        const model = editorRef.current.getModel();
        if (model) {
          model.setValue(text);
          editorRef.current.focus();
        }
      }
    },
    getSelectedText: () => {
      if (editorRef.current) {
        const selection = editorRef.current.getSelection();
        const model = editorRef.current.getModel();
        if (model && selection) {
          return model.getValueInRange(selection);
        }
      }
      return '';
    }
  }));

  const getLanguage = (pathStr: string | null) => {
    if (!pathStr) return 'cpp';
    if (pathStr.endsWith('.json') || pathStr.endsWith('.json5')) return 'json';
    if (pathStr.endsWith('.cmake') || pathStr.endsWith('CMakeLists.txt')) return 'cmake';
    if (pathStr.endsWith('.c') || pathStr.endsWith('.cpp') || pathStr.endsWith('.h') || pathStr.endsWith('.hpp')) return 'cpp';
    return 'plaintext';
  };

  const getMonacoThemeName = (themeId: string) => {
    switch (themeId) {
      case 'tokyo-night':
        return 'tokyo-night';
      case 'cyberpunk':
        return 'cyberpunk';
      case 'light':
        return 'embedx-light';
      case 'high-contrast':
        return 'hc-black';
      case 'dark':
      default:
        return 'embedx-dark';
    }
  };

  const registerCustomMonacoThemes = (monaco: any) => {
    // 1. EmbedX Dark
    monaco.editor.defineTheme('embedx-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'keyword', foreground: 'ff7b72', fontStyle: 'bold' },
        { token: 'type', foreground: '79c0ff' },
        { token: 'string', foreground: 'a5d6ff' },
        { token: 'number', foreground: '79c0ff' },
        { token: 'comment', foreground: '8b949e', fontStyle: 'italic' },
        { token: 'identifier', foreground: 'c9d1d9' }
      ],
      colors: {
        'editor.background': '#0d1117',
        'editor.foreground': '#c9d1d9',
        'editor.lineHighlightBackground': '#161b22',
        'editorLineNumber.foreground': '#484f58',
        'editorLineNumber.activeForeground': '#58a6ff',
        'editorGutter.background': '#0d1117'
      }
    });

    // 2. Tokyo Night
    monaco.editor.defineTheme('tokyo-night', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'keyword', foreground: 'bb9af7', fontStyle: 'bold' },
        { token: 'type', foreground: '7aa2f7' },
        { token: 'string', foreground: '9ece6a' },
        { token: 'number', foreground: 'ff9e64' },
        { token: 'comment', foreground: '565f89', fontStyle: 'italic' },
        { token: 'identifier', foreground: 'c0caf5' }
      ],
      colors: {
        'editor.background': '#1a1b26',
        'editor.foreground': '#c0caf5',
        'editor.lineHighlightBackground': '#24283b',
        'editorLineNumber.foreground': '#414868',
        'editorLineNumber.activeForeground': '#7aa2f7',
        'editorGutter.background': '#1a1b26'
      }
    });

    // 3. Cyberpunk Neon
    monaco.editor.defineTheme('cyberpunk', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'keyword', foreground: 'ff007f', fontStyle: 'bold' },
        { token: 'type', foreground: '00f0ff' },
        { token: 'string', foreground: 'ffe600' },
        { token: 'number', foreground: '00ff66' },
        { token: 'comment', foreground: '6272a4', fontStyle: 'italic' },
        { token: 'identifier', foreground: 'f8f8f2' }
      ],
      colors: {
        'editor.background': '#0b0e14',
        'editor.foreground': '#ffffff',
        'editor.lineHighlightBackground': '#131721',
        'editorLineNumber.foreground': '#3d4455',
        'editorLineNumber.activeForeground': '#00f0ff',
        'editorGutter.background': '#0b0e14'
      }
    });

    // 4. EmbedX Light (Crisp, High-Contrast Modern Daylight Mode)
    monaco.editor.defineTheme('embedx-light', {
      base: 'vs',
      inherit: true,
      rules: [
        { token: 'keyword', foreground: 'cf222e', fontStyle: 'bold' },
        { token: 'type', foreground: '0550ae', fontStyle: 'bold' },
        { token: 'string', foreground: '0a3069' },
        { token: 'number', foreground: '953800' },
        { token: 'comment', foreground: '57606a', fontStyle: 'italic' },
        { token: 'identifier', foreground: '1f2328' },
        { token: 'delimiter', foreground: '24292f' }
      ],
      colors: {
        'editor.background': '#ffffff',
        'editor.foreground': '#1f2328',
        'editor.lineHighlightBackground': '#f6f8fa',
        'editorLineNumber.foreground': '#6e7781',
        'editorLineNumber.activeForeground': '#0969da',
        'editorGutter.background': '#ffffff',
        'editor.selectionBackground': '#add6ff',
        'editor.inactiveSelectionBackground': '#e8f0fe'
      }
    });

    // Alias for solarized-light
    monaco.editor.defineTheme('solarized-light', {
      base: 'vs',
      inherit: true,
      rules: [
        { token: 'keyword', foreground: 'cf222e', fontStyle: 'bold' },
        { token: 'type', foreground: '0550ae' },
        { token: 'string', foreground: '0a3069' },
        { token: 'number', foreground: '953800' },
        { token: 'comment', foreground: '57606a', fontStyle: 'italic' },
        { token: 'identifier', foreground: '1f2328' }
      ],
      colors: {
        'editor.background': '#ffffff',
        'editor.foreground': '#1f2328',
        'editor.lineHighlightBackground': '#f6f8fa',
        'editorLineNumber.foreground': '#6e7781',
        'editorLineNumber.activeForeground': '#0969da',
        'editorGutter.background': '#ffffff'
      }
    });
  };

  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    registerCustomMonacoThemes(monaco);
    const themeName = getMonacoThemeName(theme);
    monaco.editor.setTheme(themeName);

    // Add Ctrl+S keyboard shortcut inside Monaco
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      if (onSave) onSave();
    });

    editor.onDidChangeCursorPosition((e) => {
      setCursorPos({ line: e.position.lineNumber, col: e.position.column });
    });

    // 1. Right-Click Context Action: "✨ AI Complete Code at Cursor"
    editor.addAction({
      id: 'embedxlab-ai-complete-at-cursor',
      label: '✨ AI Complete Code at Cursor (Alt+\\)',
      keybindings: [
        monaco.KeyMod.Alt | monaco.KeyCode.Backslash,
        monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Space
      ],
      contextMenuGroupId: '1_modification',
      contextMenuOrder: 0.5,
      run: async (ed: any) => {
        if (!onGetAICompletion) return;
        const position = ed.getPosition();
        const model = ed.getModel();
        if (!position || !model) return;

        const offset = model.getOffsetAt(position);
        const fullText = model.getValue();
        const prefix = fullText.slice(0, offset);
        const suffix = fullText.slice(offset);
        const lang = getLanguage(filePath);

        try {
          setIsAILoading(true);
          const completion = await onGetAICompletion({
            prefix,
            suffix,
            language: lang,
            filePath: filePath || ''
          });

          if (completion && completion.trim()) {
            ed.executeEdits('ai-completion', [{
              range: new monaco.Range(
                position.lineNumber,
                position.column,
                position.lineNumber,
                position.column
              ),
              text: completion,
              forceMoveMarkers: true
            }]);
            ed.pushUndoStop();
            ed.focus();
          }
        } catch (err) {
          console.error('AI code completion failed:', err);
        } finally {
          setIsAILoading(false);
        }
      }
    });

    // 2. Right-Click Context Action: "🤖 AI Explain Selected Code"
    editor.addAction({
      id: 'embedxlab-ai-explain-selection',
      label: '🤖 AI Explain Selected Code',
      contextMenuGroupId: '1_modification',
      contextMenuOrder: 0.6,
      precondition: 'editorHasSelection',
      run: (ed: any) => {
        const selection = ed.getSelection();
        const model = ed.getModel();
        if (selection && model) {
          const selectedText = model.getValueInRange(selection);
          if (selectedText) {
            window.dispatchEvent(new CustomEvent('embedxlab:ai-explain', { detail: { code: selectedText, filePath } }));
          }
        }
      }
    });

    // 3. Right-Click Context Action: "⚡ AI Refactor / Optimize Selected Code"
    editor.addAction({
      id: 'embedxlab-ai-refactor-selection',
      label: '⚡ AI Refactor / Optimize Selected Code',
      contextMenuGroupId: '1_modification',
      contextMenuOrder: 0.7,
      precondition: 'editorHasSelection',
      run: (ed: any) => {
        const selection = ed.getSelection();
        const model = ed.getModel();
        if (selection && model) {
          const selectedText = model.getValueInRange(selection);
          if (selectedText) {
            window.dispatchEvent(new CustomEvent('embedxlab:ai-refactor', { detail: { code: selectedText, filePath } }));
          }
        }
      }
    });

    // Handle gutter glyph margin click for toggling breakpoints
    editor.onMouseDown((e) => {
      if (e.target.type === monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN ||
          e.target.type === monaco.editor.MouseTargetType.GUTTER_LINE_NUMBERS) {
        const line = e.target.position?.lineNumber;
        if (line && onToggleBreakpoint) {
          onToggleBreakpoint(line);
        }
      }
    });

    // 4. GDB Debug Hover Provider
    monaco.languages.registerHoverProvider(['cpp', 'c'], {
      provideHover: async (model: any, position: any) => {
        if (!debugIsPausedRef.current) return null;
        
        const wordInfo = model.getWordAtPosition(position);
        if (!wordInfo) return null;
        const word = wordInfo.word;

        try {
          const res = await fetch('/api/debug/evaluate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ expression: word })
          });
          const data = await res.json();
          if (data.success && data.value && !data.value.includes('No symbol')) {
            return {
              range: new monaco.Range(position.lineNumber, wordInfo.startColumn, position.lineNumber, wordInfo.endColumn),
              contents: [
                { value: `*(GDB Evaluated)* **${word}**` },
                { value: `\`\`\`cpp\n${data.value}\n\`\`\`` }
              ]
            };
          }
        } catch (err) {}
        
        return null;
      }
    });
  };

  // Dynamically update theme and editor options when props change
  useEffect(() => {
    if (monacoRef.current) {
      registerCustomMonacoThemes(monacoRef.current);
      const themeName = getMonacoThemeName(theme);
      monacoRef.current.editor.setTheme(themeName);
    }
    if (editorRef.current) {
      editorRef.current.updateOptions({
        fontSize,
        tabSize
      });
    }
  }, [theme, fontSize, tabSize]);

  // Synchronize diagnostic markers in Monaco editor
  useEffect(() => {
    if (!editorRef.current || !monacoRef.current || !filePath) return;

    const model = editorRef.current.getModel();
    if (!model) return;

    const markers = diagnostics
      .filter((d) => d.file.endsWith(filePath) || filePath.endsWith(d.file))
      .map((d) => ({
        startLineNumber: d.line,
        startColumn: d.column,
        endLineNumber: d.line,
        endColumn: d.column + 10,
        message: d.message,
        severity:
          d.severity === 'error'
            ? monacoRef.current.MarkerSeverity.Error
            : d.severity === 'warning'
            ? monacoRef.current.MarkerSeverity.Warning
            : monacoRef.current.MarkerSeverity.Info
      }));

    monacoRef.current.editor.setModelMarkers(model, 'mbed-gcc', markers);
  }, [diagnostics, filePath]);

  // Synchronize Breakpoints & Current Execution Line Decorations
  useEffect(() => {
    if (!editorRef.current || !monacoRef.current || !filePath) return;

    const newDecorations: any[] = [];
    const filename = filePath.split(/[/\\]/).pop() || filePath;

    // 1. Breakpoint decorations
    const fileBreakpoints = breakpoints.filter(
      (b) => b.file === filename || filePath.endsWith(b.file)
    );

    for (const bp of fileBreakpoints) {
      newDecorations.push({
        range: new monacoRef.current.Range(bp.line, 1, bp.line, 1),
        options: {
          isWholeLine: false,
          glyphMarginClassName: 'debug-breakpoint-glyph',
          glyphMarginHoverMessage: { value: `Breakpoint on line ${bp.line}` }
        }
      });
    }

    // 2. Active execution line decoration
    if (currentExecutionLine) {
      newDecorations.push({
        range: new monacoRef.current.Range(currentExecutionLine, 1, currentExecutionLine, 1),
        options: {
          isWholeLine: true,
          className: 'debug-current-line-highlight',
          glyphMarginClassName: 'debug-current-line-glyph',
          glyphMarginHoverMessage: { value: 'Paused at current line' }
        }
      });
      editorRef.current.revealLineInCenter(currentExecutionLine);
    }

    decorationsRef.current = editorRef.current.deltaDecorations(
      decorationsRef.current,
      newDecorations
    );
  }, [breakpoints, currentExecutionLine, filePath]);

  // Listen for scroll-to-line events from Global Search
  useEffect(() => {
    const handleScrollToLine = (e: any) => {
      const { line, filePath: targetPath } = e.detail || {};
      if (line && editorRef.current && (!targetPath || targetPath === filePath || targetPath.endsWith(filePath || ''))) {
        editorRef.current.revealLineInCenter(line);
        editorRef.current.setPosition({ lineNumber: line, column: 1 });
        editorRef.current.focus();
      }
    };

    window.addEventListener('embedxlab:scroll-to-line', handleScrollToLine);
    return () => window.removeEventListener('embedxlab:scroll-to-line', handleScrollToLine);
  }, [filePath]);

  const getTabIcon = (fp: string) => {
    if (fp.endsWith('.cpp') || fp.endsWith('.c') || fp.endsWith('.cxx') || fp.endsWith('.cc')) {
      return <FileCode size={13} color="#58a6ff" style={{ flexShrink: 0 }} />;
    }
    if (fp.endsWith('.h') || fp.endsWith('.hpp')) {
      return <FileText size={13} color="#bc8cff" style={{ flexShrink: 0 }} />;
    }
    if (fp.endsWith('.ld')) {
      return <Link2 size={13} color="#d29922" style={{ flexShrink: 0 }} />;
    }
    return <File size={13} color="#8b949e" style={{ flexShrink: 0 }} />;
  };

  const tabsToRender = (openFiles && openFiles.length > 0)
    ? openFiles
    : (filePath ? [filePath] : []);

  if (!filePath && tabsToRender.length === 0) {
    return (
      <div style={styles.placeholder}>
        <span>Select a source file or header from Project Explorer to view &amp; edit code</span>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* MULTI-TAB EDITOR HEADER */}
      <div 
        style={styles.tabHeader} 
        className="tab-header-scroll"
        onWheel={(e) => {
          if (e.deltaY !== 0) {
            e.currentTarget.scrollLeft += e.deltaY;
          }
        }}
      >
        {tabsToRender.map(tabPath => {
          const isActive = tabPath === filePath;
          const filename = tabPath.split(/[/\\]/).pop() || tabPath;
          return (
            <div
              key={tabPath}
              style={{
                ...styles.tabItem,
                backgroundColor: isActive ? 'var(--bg-app)' : 'var(--bg-surface-secondary)',
                borderTopColor: isActive ? accentColor : 'transparent',
                borderRight: '1px solid var(--border-subtle)',
                color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)'
              }}
              onClick={() => onSelectTab && onSelectTab(tabPath)}
              onAuxClick={(e) => {
                // Middle-click on tab closes it
                if (e.button === 1 && onCloseTab) {
                  e.preventDefault();
                  onCloseTab(tabPath);
                }
              }}
              title={tabPath}
            >
              {getTabIcon(tabPath)}
              <span style={{ 
                fontSize: '12px', 
                fontWeight: isActive ? 600 : 400,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: '180px'
              }}>
                {filename}
              </span>
              {onCloseTab && (
                <button
                  type="button"
                  style={styles.closeTabBtn}
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(tabPath);
                  }}
                  title={`Close ${filename}`}
                >
                  <X size={11} />
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div style={styles.editorWrapper}>
        <Editor
          height="100%"
          language={getLanguage(filePath || '')}
          value={content}
          onChange={(val) => onChange(val || '')}
          onMount={handleEditorMount}
          theme={getMonacoThemeName(theme)}
          options={{
            fontSize,
            fontFamily: "'JetBrains Mono', Consolas, 'Courier New', monospace",
            minimap: { enabled: true },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize,
            cursorBlinking: 'smooth',
            smoothScrolling: true,
            lineNumbers: 'on',
            glyphMargin: true,
            renderWhitespace: 'selection',
            inlineSuggest: { enabled: false }
          }}
        />
      </div>
      <div style={styles.statusBar}>
        <span>Ln {cursorPos.line}, Col {cursorPos.col}</span>
        <span>Spaces: {tabSize}</span>
        <span>UTF-8</span>
        <span>{getLanguage(filePath || '').toUpperCase()}</span>
        {aiEnabled && (
          <span style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            color: isAILoading ? '#f0883e' : '#3fb950',
            fontWeight: 600,
            fontSize: '10.5px',
            borderLeft: '1px solid rgba(255,255,255,0.1)',
            paddingLeft: '10px'
          }}>
            <span style={{
              width: '7px',
              height: '7px',
              borderRadius: '50%',
              backgroundColor: isAILoading ? '#f0883e' : '#3fb950',
              boxShadow: isAILoading ? '0 0 6px #f0883e' : '0 0 6px #3fb950',
              display: 'inline-block',
              animation: isAILoading ? 'aiPulse 0.8s ease-in-out infinite' : 'none'
            }} />
            {isAILoading ? 'AI Thinking…' : 'AI On-Demand · Right-Click or Alt+\\ to complete'}
          </span>
        )}
      </div>
    </div>
  );
});

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    backgroundColor: 'var(--bg-app)',
    overflow: 'hidden'
  },
  placeholder: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-secondary)'
  },
  tabHeader: {
    height: '35px',
    backgroundColor: 'var(--bg-surface)',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    alignItems: 'stretch',
    overflowX: 'auto',
    overflowY: 'hidden',
    userSelect: 'none',
    scrollbarWidth: 'thin'
  },
  tabItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '0 10px',
    borderTop: '2px solid transparent',
    cursor: 'pointer',
    transition: 'all 0.1s ease',
    minWidth: '80px',
    maxWidth: '220px',
    flexShrink: 0
  },
  closeTabBtn: {
    background: 'transparent',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    padding: '2px',
    borderRadius: '3px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: '4px',
    opacity: 0.7,
    transition: 'opacity 0.15s, background-color 0.15s'
  },
  editorWrapper: {
    flex: 1,
    overflow: 'hidden'
  },
  statusBar: {
    height: '22px',
    backgroundColor: 'var(--bg-surface)',
    borderTop: '1px solid var(--border-color)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    padding: '0 16px',
    gap: '16px',
    fontSize: '11px',
    color: 'var(--text-secondary)',
    userSelect: 'none'
  }
};
