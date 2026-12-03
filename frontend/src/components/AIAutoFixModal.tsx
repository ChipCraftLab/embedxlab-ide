import React, { useEffect, useRef, useState } from "react";
import { Sparkles, X, Check, RotateCcw, ChevronDown, ChevronUp, XCircle, Zap } from "lucide-react";
import { CompilerDiagnostic } from "../types";

export interface AIFixResult {
  fixedCode: string;
  explanation: string;
  errorsAddressed: string[];
}

interface AIAutoFixModalProps {
  isOpen: boolean;
  onClose: () => void;
  originalCode: string;
  filePath: string;
  diagnostics: CompilerDiagnostic[];
  fixResult: AIFixResult | null;
  isLoading: boolean;
  error?: string | null;
  onApply: (fixedCode: string) => void;
  onRetry: () => void;
}

function computeDiff(original: string, fixed: string) {
  const origLines = original.split("\n");
  const fixedLines = fixed.split("\n");
  const result: Array<{ type: "unchanged" | "removed" | "added"; text: string }> = [];
  let oi = 0, fi = 0;
  while (oi < origLines.length || fi < fixedLines.length) {
    const ol = origLines[oi];
    const fl = fixedLines[fi];
    if (ol === fl) {
      result.push({ type: "unchanged", text: ol ?? "" });
      oi++; fi++;
    } else if (fl === undefined) {
      result.push({ type: "removed", text: ol });
      oi++;
    } else if (ol === undefined) {
      result.push({ type: "added", text: fl });
      fi++;
    } else {
      result.push({ type: "removed", text: ol });
      result.push({ type: "added", text: fl });
      oi++; fi++;
    }
  }
  return result;
}

export const AIAutoFixModal: React.FC<AIAutoFixModalProps> = ({
  isOpen, onClose, originalCode, filePath, diagnostics,
  fixResult, isLoading, error, onApply, onRetry
}) => {
  const [showDiff, setShowDiff] = useState(true);
  const [showExpl, setShowExpl] = useState(true);
  const diffRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (fixResult && diffRef.current) diffRef.current.scrollTop = 0;
  }, [fixResult]);

  if (!isOpen) return null;

  const diff = fixResult ? computeDiff(originalCode, fixResult.fixedCode) : [];
  const addedCount = diff.filter(l => l.type === "added").length;
  const removedCount = diff.filter(l => l.type === "removed").length;
  const errorCount = diagnostics.filter(d => d.severity === "error").length;
  const warnCount = diagnostics.filter(d => d.severity === "warning").length;
  const fileName = filePath.split(/[/\\]/).pop() || filePath;

  return (
    <div style={S.overlay} onClick={onClose}>
      <div style={S.modal} onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div style={S.header}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={S.headerIcon}>
              {isLoading
                ? <Sparkles size={18} color="#f0883e" style={{ animation: "spin 1.5s linear infinite" }} />
                : error ? <XCircle size={18} color="#f85149" />
                : <Sparkles size={18} color="#7ee787" />}
            </div>
            <div>
              <div style={S.headerTitle}>
                {isLoading ? "AI is analyzing build errors\u2026" : error ? "Auto-Fix Failed" : "\u2705 Auto-Fix Ready"}
              </div>
              <div style={S.headerSub}>
                {fileName}&nbsp;\u00b7&nbsp;
                <span style={{ color: "#f85149" }}>{errorCount} error{errorCount !== 1 ? "s" : ""}</span>
                {warnCount > 0 && <span style={{ color: "#e3b341" }}>&nbsp;\u00b7 {warnCount} warning{warnCount !== 1 ? "s" : ""}</span>}
              </div>
            </div>
          </div>
          <button onClick={onClose} style={S.closeBtn}><X size={16} /></button>
        </div>

        {/* Diag Chips */}
        <div style={S.diagRow}>
          {diagnostics.filter(d => d.severity === "error").slice(0, 5).map((d, i) => (
            <div key={i} style={S.diagChip}>
              <XCircle size={10} color="#f85149" style={{ flexShrink: 0 }} />
              <span style={{ color: "#f85149", fontWeight: 700, marginRight: 2 }}>L{d.line}</span>
              <span style={{ color: "#c9d1d9", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {d.message.length > 65 ? d.message.slice(0, 65) + "\u2026" : d.message}
              </span>
            </div>
          ))}
          {errorCount > 5 && (
            <div style={{ ...S.diagChip, color: "#8b949e", fontStyle: "italic" }}>+{errorCount - 5} more</div>
          )}
        </div>

        {/* Loading */}
        {isLoading && (
          <div style={S.centerBody}>
            <div style={S.spinner} />
            <div style={{ color: "#c9d1d9", fontSize: 13.5 }}>Generating fix for {errorCount} error{errorCount !== 1 ? "s" : ""}\u2026</div>
            <div style={{ color: "#8b949e", fontSize: 11.5, marginTop: 6 }}>
              AI reads your full source + compiler output to produce a corrected file.
            </div>
          </div>
        )}

        {/* Error */}
        {!isLoading && error && (
          <div style={S.centerBody}>
            <XCircle size={28} color="#f85149" />
            <div style={{ color: "#f85149", fontWeight: 600, marginTop: 8 }}>Could not generate fix</div>
            <div style={{ color: "#8b949e", fontSize: 12, marginTop: 4, maxWidth: 360, textAlign: "center" }}>{error}</div>
            <button onClick={onRetry} style={S.retryBtnLarge}><RotateCcw size={13} style={{ marginRight: 6 }} />Retry</button>
          </div>
        )}

        {/* Fix result */}
        {!isLoading && !error && fixResult && (
          <div style={S.body}>
            {/* Explanation */}
            <div style={S.section}>
              <button style={S.secToggle} onClick={() => setShowExpl(!showExpl)}>
                <Zap size={12} color="#f0883e" />
                <span style={{ fontWeight: 600, color: "#f0f6fc", fontSize: 12.5 }}>AI Explanation</span>
                {showExpl ? <ChevronUp size={12} color="#8b949e" style={{ marginLeft: "auto" }} /> : <ChevronDown size={12} color="#8b949e" style={{ marginLeft: "auto" }} />}
              </button>
              {showExpl && (
                <div style={S.expl}>
                  <p style={{ margin: 0, lineHeight: 1.6 }}>{fixResult.explanation}</p>
                  {fixResult.errorsAddressed.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ fontWeight: 600, color: "#7ee787", fontSize: 11, marginBottom: 4 }}>Errors addressed:</div>
                      {fixResult.errorsAddressed.map((e, i) => (
                        <div key={i} style={{ fontSize: 11, color: "#8b949e", paddingLeft: 10 }}>\u2022 {e}</div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Diff */}
            <div style={S.section}>
              <button style={S.secToggle} onClick={() => setShowDiff(!showDiff)}>
                <span style={{ fontWeight: 600, color: "#f0f6fc", fontSize: 12.5 }}>\uD83D\uDCCB Code Changes</span>
                <span style={{ marginLeft: 8, display: "flex", gap: 8 }}>
                  <span style={{ color: "#7ee787", fontSize: 11, fontWeight: 600 }}>+{addedCount}</span>
                  <span style={{ color: "#f85149", fontSize: 11, fontWeight: 600 }}>-{removedCount}</span>
                </span>
                {showDiff ? <ChevronUp size={12} color="#8b949e" style={{ marginLeft: "auto" }} /> : <ChevronDown size={12} color="#8b949e" style={{ marginLeft: "auto" }} />}
              </button>
              {showDiff && (
                <div ref={diffRef} style={S.diffWrap}>
                  {diff.map((line, i) => (
                    <div key={i} style={{
                      display: "flex", alignItems: "flex-start", minHeight: 20,
                      backgroundColor: line.type === "added" ? "rgba(63,185,80,0.1)" : line.type === "removed" ? "rgba(248,81,73,0.1)" : "transparent",
                      borderLeft: line.type === "added" ? "3px solid #3fb950" : line.type === "removed" ? "3px solid #f85149" : "3px solid transparent"
                    }}>
                      <span style={{ width: 22, flexShrink: 0, textAlign: "center", fontSize: 12, padding: "2px 0", color: line.type === "added" ? "#3fb950" : line.type === "removed" ? "#f85149" : "#484f58", fontFamily: "monospace" }}>
                        {line.type === "added" ? "+" : line.type === "removed" ? "-" : " "}
                      </span>
                      <pre style={{
                        flex: 1, margin: 0, fontSize: 12, padding: "2px 8px 2px 4px", whiteSpace: "pre-wrap", wordBreak: "break-all", lineHeight: 1.5,
                        fontFamily: "'JetBrains Mono', Consolas, monospace",
                        color: line.type === "added" ? "#7ee787" : line.type === "removed" ? "#f85149" : "#8b949e"
                      }}>{line.text}</pre>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        {!isLoading && fixResult && !error && (
          <div style={S.footer}>
            <button onClick={onRetry} style={S.retryBtnSmall}><RotateCcw size={12} style={{ marginRight: 4 }} />Retry</button>
            <div style={{ marginLeft: "auto", display: "flex", gap: 10 }}>
              <button onClick={onClose} style={S.rejectBtn}><X size={12} style={{ marginRight: 4 }} />Reject</button>
              <button onClick={() => onApply(fixResult.fixedCode)} style={S.applyBtn}>
                <Check size={14} style={{ marginRight: 6 }} />Apply Fix to Editor
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const S: { [k: string]: React.CSSProperties } = {
  overlay: { position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.65)", backdropFilter: "blur(4px)", zIndex: 3000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 },
  modal: { width: 840, maxWidth: "95vw", maxHeight: "90vh", backgroundColor: "#0d1117", border: "1px solid #30363d", borderRadius: 12, display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 24px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(88,166,255,0.1)" },
  header: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid #21262d", background: "linear-gradient(135deg, rgba(88,166,255,0.05), rgba(126,231,135,0.03))" },
  headerIcon: { width: 36, height: 36, borderRadius: 8, backgroundColor: "rgba(88,166,255,0.1)", border: "1px solid rgba(88,166,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  headerTitle: { fontSize: 14.5, fontWeight: 700, color: "#f0f6fc", fontFamily: "'Inter', sans-serif" },
  headerSub: { fontSize: 11.5, color: "#8b949e", marginTop: 2 },
  closeBtn: { background: "transparent", border: "none", color: "#8b949e", cursor: "pointer", padding: 6, borderRadius: 6, display: "flex", alignItems: "center" },
  diagRow: { padding: "10px 20px", borderBottom: "1px solid #21262d", display: "flex", flexWrap: "wrap", gap: 6, backgroundColor: "rgba(248,81,73,0.03)" },
  diagChip: { display: "flex", alignItems: "center", gap: 5, backgroundColor: "rgba(248,81,73,0.1)", border: "1px solid rgba(248,81,73,0.2)", borderRadius: 6, padding: "3px 8px", fontSize: 11, fontFamily: "'JetBrains Mono', Consolas, monospace", maxWidth: 500 },
  centerBody: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "56px 40px", gap: 12 },
  spinner: { width: 40, height: 40, borderRadius: "50%", border: "3px solid #21262d", borderTopColor: "#58a6ff", animation: "spin 0.8s linear infinite" },
  body: { flex: 1, overflowY: "auto" },
  section: { borderBottom: "1px solid #21262d" },
  secToggle: { width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "10px 20px", background: "transparent", border: "none", cursor: "pointer", textAlign: "left", color: "#8b949e" },
  expl: { padding: "4px 20px 14px", fontSize: 12.5, color: "#8b949e", lineHeight: 1.6, backgroundColor: "rgba(255,255,255,0.02)" },
  diffWrap: { overflowY: "auto", maxHeight: 340, backgroundColor: "#010409", fontFamily: "'JetBrains Mono', Consolas, monospace" },
  footer: { display: "flex", alignItems: "center", padding: "13px 20px", borderTop: "1px solid #21262d", gap: 10, backgroundColor: "rgba(255,255,255,0.02)", flexShrink: 0 },
  applyBtn: { display: "flex", alignItems: "center", backgroundColor: "#238636", border: "1px solid #3fb950", borderRadius: 6, color: "#fff", fontSize: 13, fontWeight: 700, padding: "8px 18px", cursor: "pointer", boxShadow: "0 0 12px rgba(63,185,80,0.25)" },
  rejectBtn: { display: "flex", alignItems: "center", backgroundColor: "transparent", border: "1px solid #30363d", borderRadius: 6, color: "#8b949e", fontSize: 13, fontWeight: 600, padding: "8px 14px", cursor: "pointer" },
  retryBtnLarge: { display: "flex", alignItems: "center", backgroundColor: "rgba(88,166,255,0.1)", border: "1px solid rgba(88,166,255,0.3)", borderRadius: 6, color: "#58a6ff", fontSize: 13, fontWeight: 600, padding: "8px 14px", cursor: "pointer", marginTop: 12 },
  retryBtnSmall: { display: "flex", alignItems: "center", backgroundColor: "transparent", border: "1px solid #30363d", borderRadius: 6, color: "#8b949e", fontSize: 12, fontWeight: 600, padding: "6px 12px", cursor: "pointer" }
};
