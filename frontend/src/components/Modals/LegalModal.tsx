import React, { useState } from 'react';
import { X, ShieldCheck, FileText, Lock, Cookie, Scale, ExternalLink } from 'lucide-react';

export type LegalTab = 'terms' | 'privacy' | 'acceptable-use' | 'cookies';

interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: LegalTab;
}

export const LegalModal: React.FC<LegalModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'terms'
}) => {
  const [activeTab, setActiveTab] = useState<LegalTab>(initialTab);

  if (!isOpen) return null;

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.headerTitleGroup}>
            <div style={styles.iconBadge}>
              <Scale size={20} color="var(--color-accent)" />
            </div>
            <div>
              <div style={styles.headerTitle}>Legal & Compliance Documentation</div>
              <div style={styles.headerSubtitle}>EmbedXIDE • Naina Sharma / ChipCraftLab</div>
            </div>
          </div>

          <button onClick={onClose} style={styles.closeBtn} title="Close (Esc)">
            <X size={18} color="var(--text-secondary)" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div style={styles.tabBar}>
          <button
            style={{
              ...styles.tabBtn,
              ...(activeTab === 'terms' ? styles.tabBtnActive : {})
            }}
            onClick={() => setActiveTab('terms')}
          >
            <FileText size={14} />
            <span>Terms of Use</span>
          </button>

          <button
            style={{
              ...styles.tabBtn,
              ...(activeTab === 'privacy' ? styles.tabBtnActive : {})
            }}
            onClick={() => setActiveTab('privacy')}
          >
            <Lock size={14} />
            <span>Privacy Policy</span>
          </button>

          <button
            style={{
              ...styles.tabBtn,
              ...(activeTab === 'acceptable-use' ? styles.tabBtnActive : {})
            }}
            onClick={() => setActiveTab('acceptable-use')}
          >
            <ShieldCheck size={14} />
            <span>Acceptable Use Policy</span>
          </button>

          <button
            style={{
              ...styles.tabBtn,
              ...(activeTab === 'cookies' ? styles.tabBtnActive : {})
            }}
            onClick={() => setActiveTab('cookies')}
          >
            <Cookie size={14} />
            <span>Cookie Policy</span>
          </button>
        </div>

        {/* Document Content Area */}
        <div style={styles.contentArea}>
          {activeTab === 'terms' && (
            <div style={styles.docWrapper}>
              <h1 style={styles.docH1}>EmbedXIDE Terms of Use</h1>
              <p style={styles.docMeta}><b>Entity:</b> Naina Sharma / ChipCraftLab • <b>Effective:</b> 2026</p>
              
              <h2 style={styles.docH2}>1. Description of Services</h2>
              <p style={styles.docP}>
                EmbedXIDE provides a specialized embedded systems development platform that includes cloud-based and local embedded source code editing, syntax analysis, compilation toolchains (ARM GCC, RISC-V, Clang/LLVM), firmware binary generation, disassembly inspection, physical hardware communication, WebUSB/WebSerial flasher integrations, SVD register inspection, and GDB hardware debugging.
              </p>

              <h2 style={styles.docH2}>2. User Content & Source Code Intellectual Property</h2>
              <p style={styles.docP}>
                <b>You retain full ownership of your source code, project configurations, hardware definitions, and firmware binaries.</b> EmbedXIDE receives only the limited rights necessary to host, store, compile, and process your code to perform the builds and debug sessions you request.
              </p>

              <h2 style={styles.docH2}>3. Hardware and Physical Equipment Disclaimer</h2>
              <p style={styles.docP}>
                Flashing firmware, modifying hardware registers, erasing memory sectors, overclocking, and hardware debugging carry inherent physical risks (including potential bricking of microcontrollers or electrical damage). <b>EmbedXIDE shall not be liable for any physical hardware damage or component failures resulting from user-generated code or hardware interaction.</b>
              </p>

              <h2 style={styles.docH2}>4. AI-Assisted Features</h2>
              <p style={styles.docP}>
                AI-generated code, register diagnostics, and explanations are provided AS-IS. Embedded systems frequently control physical actuators, relays, and power circuits. Developers must independently review, verify, and validate all AI-generated code prior to hardware deployment.
              </p>

              <h2 style={styles.docH2}>5. No Life-Critical or High-Hazard Use</h2>
              <p style={styles.docP}>
                EmbedXIDE is not fault-tolerant and is not designed or intended for use in life-critical medical devices, aerospace flight systems, nuclear facilities, or high-hazard automated equipment where failure could result in injury or environmental damage.
              </p>

              <div style={styles.docFooterBox}>
                Copyright &copy; 2026 Naina Sharma / ChipCraftLab. All rights reserved.
              </div>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div style={styles.docWrapper}>
              <h1 style={styles.docH1}>EmbedXIDE Privacy Policy</h1>
              <p style={styles.docMeta}><b>Data Fiduciary:</b> Naina Sharma / ChipCraftLab • <b>Governing Framework:</b> DPDP Act 2023 / GDPR</p>

              <h2 style={styles.docH2}>1. Information We Collect</h2>
              <p style={styles.docP}>
                We collect information necessary to operate, secure, and improve EmbedXIDE:
              </p>
              <ul style={styles.docList}>
                <li><b>Account Information:</b> Username, email address, salted PBKDF2 password hashes (we never store plain text passwords), role, and permissions.</li>
                <li><b>Security Telemetry:</b> Login timestamps, session tokens, IP addresses, rate-limiting counters, and security audit logs to protect against unauthorized access.</li>
                <li><b>Project Content:</b> Source code, build configurations, and dependency manifests processed exclusively to execute compilation and debugging tasks.</li>
                <li><b>Hardware Telemetry:</b> Target board identifier, microcontroller architecture, and serial port descriptors used to establish flashing sessions.</li>
              </ul>

              <h2 style={styles.docH2}>2. Your Source Code & Privacy</h2>
              <p style={styles.docP}>
                <b>We do not sell your source code or project data.</b> Your source code remains your exclusive property and is processed only as instructed by your builds, package installations, and git operations.
              </p>

              <h2 style={styles.docH2}>3. Security & Cryptographic Protection</h2>
              <p style={styles.docP}>
                We implement industry-standard safeguards, including TLS encryption, high-entropy 256-bit session tokens, PBKDF2-SHA512 password hashing with constant-time verification, and sliding-window rate limiters.
              </p>

              <div style={styles.docFooterBox}>
                Copyright &copy; 2026 Naina Sharma / ChipCraftLab. All rights reserved.
              </div>
            </div>
          )}

          {activeTab === 'acceptable-use' && (
            <div style={styles.docWrapper}>
              <h1 style={styles.docH1}>EmbedXIDE Acceptable Use Policy</h1>
              <p style={styles.docMeta}><b>Entity:</b> Naina Sharma / ChipCraftLab</p>

              <h2 style={styles.docH2}>1. Prohibited Malicious Activities</h2>
              <p style={styles.docP}>
                You may not use EmbedXIDE to create, compile, host, or distribute:
              </p>
              <ul style={styles.docList}>
                <li>Firmware backdoors, trojans, ransomware, IoT botnet agents, or unauthorized exploitation tools;</li>
                <li>Firmware designed to intentionally overheat, destroy, or bypass safety interlocks of physical machinery or power systems;</li>
                <li>Cryptomining scripts or abusive processes intended to exhaust cloud build containers.</li>
              </ul>

              <h2 style={styles.docH2}>2. Infrastructure Integrity</h2>
              <p style={styles.docP}>
                Users must not attempt compiler sandbox escapes, launch denial-of-service (DoS) attacks on build servers, circumvent rate limits, or probe security defenses without authorization.
              </p>

              <div style={styles.docFooterBox}>
                Copyright &copy; 2026 Naina Sharma / ChipCraftLab. All rights reserved.
              </div>
            </div>
          )}

          {activeTab === 'cookies' && (
            <div style={styles.docWrapper}>
              <h1 style={styles.docH1}>EmbedXIDE Cookie Policy</h1>
              <p style={styles.docMeta}><b>Entity:</b> Naina Sharma / ChipCraftLab</p>

              <h2 style={styles.docH2}>1. How We Use Cookies & Web Storage</h2>
              <p style={styles.docP}>
                EmbedXIDE uses strictly necessary session tokens and HTML5 LocalStorage to maintain your authentication state, active project workspace, open editor tabs, and UI theme preferences.
              </p>

              <h2 style={styles.docH2}>2. Storage Categories</h2>
              <ul style={styles.docList}>
                <li><b>Essential Tokens:</b> <code>embedxlab_token</code> and session identifiers used to verify your API requests.</li>
                <li><b>User Preferences:</b> <code>embedxlab_theme</code> (Dark, Tokyo Night, Cyberpunk, Light, High-Contrast) and editor font/layout configurations.</li>
                <li><b>Zero Ad Trackers:</b> We do not use third-party advertising cookies or cross-site tracking scripts.</li>
              </ul>

              <div style={styles.docFooterBox}>
                Copyright &copy; 2026 Naina Sharma / ChipCraftLab. All rights reserved.
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={styles.footer}>
          <span style={styles.footerText}>
            Copyright &copy; 2026 Naina Sharma / ChipCraftLab. All rights reserved.
          </span>
          <button onClick={onClose} style={styles.closeModalBtn}>
            Close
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
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10005,
    backdropFilter: 'blur(4px)'
  },
  modal: {
    width: '90vw',
    maxWidth: '860px',
    height: '82vh',
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '10px',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.6)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden'
  },
  header: {
    height: '56px',
    borderBottom: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-app)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 18px',
    flexShrink: 0
  },
  headerTitleGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },
  iconBadge: {
    width: '34px',
    height: '34px',
    borderRadius: '8px',
    backgroundColor: 'rgba(88, 166, 255, 0.12)',
    border: '1px solid var(--border-color)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  headerTitle: {
    fontSize: '14px',
    fontWeight: 700,
    color: 'var(--text-primary)'
  },
  headerSubtitle: {
    fontSize: '11px',
    color: 'var(--text-secondary)'
  },
  closeBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: '6px',
    borderRadius: '6px',
    display: 'flex',
    alignItems: 'center'
  },
  tabBar: {
    display: 'flex',
    backgroundColor: 'var(--bg-app)',
    borderBottom: '1px solid var(--border-color)',
    padding: '0 12px'
  },
  tabBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 14px',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '2px solid transparent',
    color: 'var(--text-secondary)',
    fontSize: '12px',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  tabBtnActive: {
    color: 'var(--color-accent)',
    borderBottomColor: 'var(--color-accent)',
    fontWeight: 600
  },
  contentArea: {
    flex: 1,
    overflowY: 'auto',
    padding: '24px 30px',
    backgroundColor: 'var(--bg-surface)'
  },
  docWrapper: {
    maxWidth: '760px',
    margin: '0 auto',
    color: 'var(--text-primary)'
  },
  docH1: {
    fontSize: '20px',
    fontWeight: 700,
    color: 'var(--text-primary)',
    margin: '0 0 6px 0'
  },
  docMeta: {
    fontSize: '11px',
    color: 'var(--text-secondary)',
    margin: '0 0 20px 0',
    borderBottom: '1px solid var(--border-subtle)',
    paddingBottom: '10px'
  },
  docH2: {
    fontSize: '13.5px',
    fontWeight: 700,
    color: 'var(--color-accent)',
    margin: '18px 0 8px 0'
  },
  docP: {
    fontSize: '12.5px',
    lineHeight: '1.6',
    color: 'var(--text-primary)',
    margin: '0 0 10px 0'
  },
  docList: {
    fontSize: '12.5px',
    lineHeight: '1.6',
    color: 'var(--text-primary)',
    margin: '0 0 12px 20px',
    padding: 0
  },
  docFooterBox: {
    marginTop: '28px',
    paddingTop: '14px',
    borderTop: '1px solid var(--border-color)',
    textAlign: 'center',
    fontSize: '11.5px',
    color: 'var(--text-secondary)',
    fontWeight: 500
  },
  footer: {
    height: '42px',
    backgroundColor: 'var(--bg-app)',
    borderTop: '1px solid var(--border-color)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 18px',
    flexShrink: 0
  },
  footerText: {
    fontSize: '11px',
    color: 'var(--text-secondary)'
  },
  closeModalBtn: {
    backgroundColor: 'var(--bg-surface-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    color: 'var(--text-primary)',
    fontSize: '11.5px',
    fontWeight: 600,
    padding: '4px 12px',
    cursor: 'pointer'
  }
};
