import React, { useState, useRef, useEffect } from 'react';
import { AIMessage, AISettings, AIChatContext, ProjectMetadata } from '../../types';
import { sendAIChat, fetchAISettings } from '../../api';
import { ChatMessageList } from './ChatMessageList';
import { QuickPromptChips } from './QuickPromptChips';
import { OfflineBadge } from './OfflineBadge';
import { Sparkles, Send, Trash2, Settings, X, Cpu, FileCode, CheckCircle2 } from 'lucide-react';

interface AIChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
  activeProject: ProjectMetadata | null;
  activeFilePath?: string;
  activeFileContent?: string;
  selectedCode?: string;
  activeTarget: string;
  compilerDiagnostics?: any[];
  compilerErrorLog?: string;
  onInsertAtCursor?: (code: string) => void;
  onReplaceFile?: (code: string) => void;
  onBuild?: () => void;
  initialPrompt?: string | null;
  onClearInitialPrompt?: () => void;
}

export const AIChatPanel: React.FC<AIChatPanelProps> = ({
  isOpen,
  onClose,
  onOpenSettings,
  activeProject,
  activeFilePath,
  activeFileContent,
  selectedCode,
  activeTarget,
  compilerDiagnostics,
  compilerErrorLog,
  onInsertAtCursor,
  onReplaceFile,
  onBuild,
  initialPrompt,
  onClearInitialPrompt
}) => {
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [aiSettings, setAiSettings] = useState<AISettings>({
    provider: 'offline',
    model: 'embedded-expert-v1',
    ollamaUrl: 'http://localhost:11434'
  });

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchAISettings().then(setAiSettings).catch(console.error);
  }, []);

  // Handle incoming initial prompt (e.g. from "Fix with AI" button on build diagnostics)
  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      handleSendMessage(initialPrompt);
      if (onClearInitialPrompt) onClearInitialPrompt();
    }
  }, [initialPrompt]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => textareaRef.current?.focus(), 150);
    }
  }, [isOpen]);

  const handleSendMessage = async (queryText?: string) => {
    const textToSend = queryText || inputQuery.trim();
    if (!textToSend || isLoading) return;

    const userMsg: AIMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: Date.now()
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!queryText) setInputQuery('');
    setIsLoading(true);

    const context: AIChatContext = {
      target: activeTarget || activeProject?.target || 'NUCLEO_F401RE',
      framework: activeProject?.framework || 'mbed-ce',
      filePath: activeFilePath,
      fileContent: activeFileContent,
      selectedCode: selectedCode,
      compilerDiagnostics: compilerDiagnostics,
      compilerErrorLog: compilerErrorLog
    };

    const historyPayload = messages.slice(-6).map((m) => ({
      role: m.role === 'assistant' ? ('assistant' as const) : ('user' as const),
      content: m.content
    }));

    try {
      const res = await sendAIChat(
        textToSend,
        context,
        historyPayload,
        aiSettings.provider,
        aiSettings.model
      );

      const botMsg: AIMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: res.message,
        timestamp: Date.now(),
        provider: res.provider,
        model: res.model,
        error: res.error
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      const errorMsg: AIMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: `I encountered an error communicating with **${aiSettings.provider.toUpperCase()}**:\n\n> ${err.message}\n\nPlease check your API key or connection in **AI Settings**.`,
        timestamp: Date.now(),
        error: err.message
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const clearChat = () => {
    setMessages([]);
  };

  if (!isOpen) return null;

  const hasDiagnostics = Boolean((compilerDiagnostics && compilerDiagnostics.length > 0) || compilerErrorLog);

  return (
    <aside style={styles.sidebar}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerTitle}>
          <Sparkles size={16} color="var(--color-accent, #58a6ff)" />
          <span style={styles.titleText}>AI Assistant</span>
          <span style={styles.providerBadge}>{aiSettings.provider.toUpperCase()}</span>
        </div>

        <div style={styles.headerActions}>
          <button
            type="button"
            onClick={clearChat}
            style={styles.iconBtn}
            title="Clear Chat History"
          >
            <Trash2 size={13} />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            style={styles.iconBtn}
            title="AI Model & API Key Settings"
          >
            <Settings size={13} />
          </button>
          <button
            type="button"
            onClick={onClose}
            style={styles.iconBtn}
            title="Close AI Assistant"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Active Context Banner */}
      <div style={styles.contextStrip}>
        <div style={styles.contextPill} title={`Active Target: ${activeTarget}`}>
          <Cpu size={11} color="#58a6ff" />
          <span>{activeTarget}</span>
        </div>

        {activeFilePath && (
          <div style={styles.contextPill} title={`Active File: ${activeFilePath}`}>
            <FileCode size={11} color="#7ee787" />
            <span>{activeFilePath.split(/[/\\]/).pop()}</span>
          </div>
        )}

        {hasDiagnostics && (
          <div style={{ ...styles.contextPill, backgroundColor: 'rgba(248, 81, 73, 0.15)', borderColor: '#f85149', color: '#f85149' }}>
            <span>⚠️ Build Error Detected</span>
          </div>
        )}
      </div>

      {(aiSettings.provider === 'offline' || aiSettings.provider === 'offline-expert') && (
        <div style={{ padding: '0 8px' }}>
          <OfflineBadge activeTarget={activeTarget} />
        </div>
      )}

      {/* Messages Thread */}
      <ChatMessageList
        messages={messages}
        isLoading={isLoading}
        onInsertAtCursor={onInsertAtCursor}
        onReplaceFile={onReplaceFile}
        onBuild={onBuild}
      />

      {/* Quick Prompt Suggestion Chips */}
      <QuickPromptChips
        hasErrors={hasDiagnostics}
        hasSelection={Boolean(selectedCode && selectedCode.trim().length > 0)}
        onSelectPrompt={(p) => handleSendMessage(p)}
      />

      {/* Input Area */}
      <div style={styles.inputContainer}>
        <textarea
          ref={textareaRef}
          value={inputQuery}
          onChange={(e) => setInputQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask AI about registers, drivers, or paste code... (Enter to send, Shift+Enter for newline)"
          rows={2}
          style={styles.textarea}
        />
        <button
          type="button"
          onClick={() => handleSendMessage()}
          disabled={!inputQuery.trim() || isLoading}
          style={{
            ...styles.sendBtn,
            opacity: !inputQuery.trim() || isLoading ? 0.5 : 1,
            cursor: !inputQuery.trim() || isLoading ? 'default' : 'pointer'
          }}
          title="Send Message (Enter)"
        >
          <Send size={14} />
        </button>
      </div>
    </aside>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  sidebar: {
    width: '380px',
    minWidth: '320px',
    maxWidth: '500px',
    height: '100%',
    backgroundColor: 'var(--bg-surface, #161b22)',
    borderLeft: '1px solid var(--border-color, #30363d)',
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    zIndex: 100
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 12px',
    borderBottom: '1px solid var(--border-color, #30363d)',
    backgroundColor: 'var(--bg-app, #0d1117)',
    userSelect: 'none'
  },
  headerTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },
  titleText: {
    fontSize: '12px',
    fontWeight: 700,
    color: 'var(--text-primary, #c9d1d9)'
  },
  providerBadge: {
    fontSize: '9px',
    fontWeight: 700,
    backgroundColor: 'var(--color-accent-dim, rgba(56, 139, 253, 0.2))',
    color: 'var(--color-accent, #58a6ff)',
    borderRadius: '4px',
    padding: '1px 5px',
    border: '1px solid rgba(88, 166, 255, 0.3)'
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px'
  },
  iconBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary, #8b949e)',
    cursor: 'pointer',
    padding: '4px',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background-color 0.15s ease'
  },
  contextStrip: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '4px 10px',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderBottom: '1px solid var(--border-subtle, #21262d)',
    overflowX: 'auto',
    scrollbarWidth: 'none',
    userSelect: 'none'
  },
  contextPill: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: 'var(--bg-surface, #161b22)',
    border: '1px solid var(--border-color, #30363d)',
    borderRadius: '4px',
    padding: '1px 6px',
    fontSize: '10.5px',
    color: 'var(--text-secondary, #8b949e)',
    whiteSpace: 'nowrap'
  },
  inputContainer: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '6px',
    padding: '8px 10px',
    backgroundColor: 'var(--bg-app, #0d1117)',
    borderTop: '1px solid var(--border-color, #30363d)'
  },
  textarea: {
    flex: 1,
    backgroundColor: 'var(--bg-surface, #161b22)',
    border: '1px solid var(--border-color, #30363d)',
    borderRadius: '6px',
    color: 'var(--text-primary, #ffffff)',
    fontSize: '12px',
    padding: '7px 10px',
    resize: 'none',
    outline: 'none',
    lineHeight: '1.4',
    fontFamily: 'inherit'
  },
  sendBtn: {
    backgroundColor: 'var(--color-accent, #58a6ff)',
    border: 'none',
    borderRadius: '6px',
    color: '#ffffff',
    padding: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'opacity 0.15s ease'
  }
};
