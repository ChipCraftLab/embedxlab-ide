import React from 'react';
import { AIMessage } from '../../types';
import { CodeBlockActions } from './CodeBlockActions';
import { Bot, User, AlertTriangle } from 'lucide-react';
import { OfflineBadge } from './OfflineBadge';

interface ChatMessageListProps {
  messages: AIMessage[];
  isLoading?: boolean;
  onInsertAtCursor?: (code: string) => void;
  onReplaceFile?: (code: string) => void;
  onBuild?: () => void;
}

export const ChatMessageList: React.FC<ChatMessageListProps> = ({
  messages,
  isLoading = false,
  onInsertAtCursor,
  onReplaceFile,
  onBuild
}) => {
  const parseMarkdownMessage = (text: string) => {
    // Split by code blocks ```lang ... ```
    const codeBlockRegex = /```([a-zA-Z0-9_\-+]*)\n([\s\S]*?)```/g;
    const elements: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = codeBlockRegex.exec(text)) !== null) {
      const precedingText = text.substring(lastIndex, match.index);
      if (precedingText) {
        elements.push(
          <div key={`text-${lastIndex}`} style={styles.proseBlock}>
            {renderFormattedText(precedingText)}
          </div>
        );
      }

      const lang = match[1] || 'cpp';
      const code = match[2].trim();
      const blockId = `code-${match.index}`;

      elements.push(
        <div key={blockId} style={styles.codeBlockWrapper}>
          <CodeBlockActions
            code={code}
            language={lang}
            onInsertAtCursor={onInsertAtCursor}
            onReplaceFile={onReplaceFile}
            onBuild={onBuild}
          />
          <pre style={styles.pre}>
            <code>{code}</code>
          </pre>
        </div>
      );

      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
      const remainingText = text.substring(lastIndex);
      elements.push(
        <div key={`text-${lastIndex}`} style={styles.proseBlock}>
          {renderFormattedText(remainingText)}
        </div>
      );
    }

    return elements;
  };

  const renderFormattedText = (raw: string) => {
    const lines = raw.split('\n');
    return lines.map((line, idx) => {
      // Bold **text**
      const formatted = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((chunk, cIdx) => {
        if (chunk.startsWith('**') && chunk.endsWith('**')) {
          return <strong key={cIdx} style={{ color: 'var(--text-primary, #ffffff)' }}>{chunk.slice(2, -2)}</strong>;
        }
        if (chunk.startsWith('`') && chunk.endsWith('`')) {
          return (
            <code key={cIdx} style={styles.inlineCode}>
              {chunk.slice(1, -1)}
            </code>
          );
        }
        return chunk;
      });

      if (line.startsWith('### ')) {
        return (
          <h4 key={idx} style={styles.h4}>
            {line.replace('### ', '')}
          </h4>
        );
      }
      if (line.startsWith('## ')) {
        return (
          <h3 key={idx} style={styles.h3}>
            {line.replace('## ', '')}
          </h3>
        );
      }
      if (line.startsWith('- ') || line.startsWith('* ')) {
        return (
          <li key={idx} style={styles.li}>
            {formatted.slice(1)}
          </li>
        );
      }
      return (
        <p key={idx} style={styles.p}>
          {formatted}
        </p>
      );
    });
  };

  return (
    <div style={styles.messageList}>
      {messages.length === 0 ? (
        <div style={styles.emptyState}>
          <Bot size={32} color="var(--color-accent, #58a6ff)" style={{ opacity: 0.8, marginBottom: 8 }} />
          <h4 style={{ margin: '0 0 4px 0', color: 'var(--text-primary)' }}>EmbedXLab AI Assistant</h4>
          <p style={{ margin: 0, fontSize: '11.5px', color: 'var(--text-secondary)', textAlign: 'center', maxWidth: '280px' }}>
            Ask anything about your hardware target, CMSIS registers, vendor HAL drivers, or click a quick prompt below.
          </p>
        </div>
      ) : (
        messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              style={{
                ...styles.messageRow,
                justifyContent: isUser ? 'flex-end' : 'flex-start'
              }}
            >
              <div
                style={{
                  ...styles.bubble,
                  backgroundColor: isUser ? 'var(--color-accent-dim, rgba(56, 139, 253, 0.15))' : 'var(--bg-surface, #161b22)',
                  borderColor: isUser ? 'var(--color-accent, #58a6ff)' : 'var(--border-color, #30363d)',
                  maxWidth: isUser ? '85%' : '96%'
                }}
              >
                <div style={styles.bubbleHeader}>
                  {isUser ? (
                    <>
                      <span style={styles.senderLabel}>You</span>
                      <User size={12} style={{ marginLeft: 4 }} color="#58a6ff" />
                    </>
                  ) : (
                    <>
                      <Bot size={12} style={{ marginRight: 4 }} color="#7ee787" />
                      <span style={styles.senderLabel}>
                        EmbedXLab AI {msg.model && <span style={styles.modelTag}>({msg.model})</span>}
                      </span>
                      {(msg.isOffline || msg.provider === 'offline') && (
                        <span style={{ marginLeft: 6 }}>
                          <OfflineBadge isCompact />
                        </span>
                      )}
                    </>
                  )}
                  <span style={styles.timestamp}>
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                {msg.error && (
                  <div style={styles.errorBanner}>
                    <AlertTriangle size={12} style={{ marginRight: 4, flexShrink: 0 }} />
                    <span>{msg.error}</span>
                  </div>
                )}

                <div style={styles.content}>
                  {isUser ? (
                    <p style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: '12px', lineHeight: '1.5' }}>
                      {msg.content}
                    </p>
                  ) : (
                    parseMarkdownMessage(msg.content)
                  )}
                </div>
              </div>
            </div>
          );
        })
      )}

      {isLoading && (
        <div style={{ ...styles.messageRow, justifyContent: 'flex-start' }}>
          <div style={{ ...styles.bubble, backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
              <Bot size={14} color="#7ee787" />
              <span>EmbedXLab AI is analyzing context and generating response...</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  messageList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    padding: '12px',
    overflowY: 'auto',
    flex: 1
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '36px 12px',
    opacity: 0.85
  },
  messageRow: {
    display: 'flex',
    width: '100%'
  },
  bubble: {
    border: '1px solid',
    borderRadius: '8px',
    padding: '8px 12px',
    boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
  },
  bubbleHeader: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '6px',
    fontSize: '11px',
    color: 'var(--text-secondary, #8b949e)'
  },
  senderLabel: {
    fontWeight: 600,
    color: 'var(--text-primary, #c9d1d9)',
    display: 'flex',
    alignItems: 'center'
  },
  modelTag: {
    fontSize: '9.5px',
    color: 'var(--color-accent, #58a6ff)',
    marginLeft: '4px',
    fontWeight: 400
  },
  timestamp: {
    marginLeft: 'auto',
    fontSize: '9.5px',
    opacity: 0.7
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'rgba(248, 81, 73, 0.1)',
    border: '1px solid rgba(248, 81, 73, 0.3)',
    borderRadius: '4px',
    color: '#f85149',
    fontSize: '11px',
    padding: '4px 8px',
    marginBottom: '8px'
  },
  content: {
    fontSize: '12px',
    color: 'var(--text-primary, #c9d1d9)',
    lineHeight: '1.5'
  },
  proseBlock: {
    marginBottom: '6px'
  },
  h3: {
    fontSize: '13px',
    fontWeight: 700,
    color: 'var(--color-accent, #58a6ff)',
    margin: '10px 0 4px 0'
  },
  h4: {
    fontSize: '12px',
    fontWeight: 600,
    color: 'var(--text-primary, #ffffff)',
    margin: '8px 0 3px 0'
  },
  p: {
    margin: '0 0 6px 0',
    fontSize: '12px'
  },
  li: {
    marginLeft: '16px',
    marginBottom: '3px'
  },
  inlineCode: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: '3px',
    padding: '1px 4px',
    fontSize: '11px',
    fontFamily: 'Consolas, monospace',
    color: '#ffc53d'
  },
  codeBlockWrapper: {
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--border-color)',
    borderRadius: '6px',
    margin: '8px 0',
    overflow: 'hidden'
  },
  pre: {
    margin: 0,
    padding: '10px',
    fontSize: '11.5px',
    fontFamily: 'Consolas, "Fira Code", monospace',
    color: 'var(--text-primary)',
    overflowX: 'auto',
    lineHeight: '1.45'
  }
};
