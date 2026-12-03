import React from 'react';
import { 
  Plus, BookOpen, Package, Cpu, ExternalLink, Code2, Sparkles, 
  Layers, Terminal, FileCode, Folder, ArrowRight, ShieldCheck, 
  Activity, Zap, BookMarked, Compass, CheckCircle2, Trash2, FolderOpen
} from 'lucide-react';
import { ProjectMetadata, MbedTarget } from '../types';

interface LearningHubPageProps {
  projects: ProjectMetadata[];
  onSelectProject: (id: string) => void;
  onNewProject: () => void;
  onOpenExamples: () => void;
  onOpenPackageManager: () => void;
  onOpenThemeModal?: () => void;
  onDeleteProject?: (project: ProjectMetadata) => void;
  onOpenProjectBrowser?: () => void;
}

export const LearningHubPage: React.FC<LearningHubPageProps> = ({
  projects,
  onSelectProject,
  onNewProject,
  onOpenExamples,
  onOpenPackageManager,
  onOpenThemeModal,
  onDeleteProject,
  onOpenProjectBrowser
}) => {
  return (
    <div style={styles.container}>
      <div style={styles.contentWrapper}>
        {/* HERO HEADER */}
        <div style={styles.heroSection}>
          <div style={styles.badgePill}>
            <Sparkles size={13} color="#58a6ff" />
            <span>EmbedXLab Cloud IDE · Embedded Firmware Platform</span>
          </div>

          <h1 style={styles.heroTitle}>
            Microcontroller Development &amp; Learning Hub
          </h1>
          <p style={styles.heroSubtitle}>
            Dual-paradigm embedded development environment supporting ARM Cortex-M Bare-Metal CMSIS, 
            Vendor HAL (STM32Cube, NXP SDK, RP2040), and Modern Mbed-CE C++ frameworks.
          </p>

          {/* Quick Action Buttons */}
          <div style={styles.actionRow}>
            <button onClick={onNewProject} style={styles.primaryBtn}>
              <Plus size={15} style={{ marginRight: 6 }} /> Create New Project
            </button>
            <button
              onClick={onNewProject}
              style={{
                ...styles.secondaryBtn,
                borderColor: '#3fb950',
                color: '#7ee787'
              }}
              title="Select target hardware and start with a clean, empty project without boilerplate"
            >
              <FileCode size={15} style={{ marginRight: 6 }} color="#7ee787" /> Start Blank Project
            </button>
            <button onClick={onOpenExamples} style={styles.secondaryBtn}>
              <BookOpen size={15} style={{ marginRight: 6 }} /> Browse Examples &amp; Templates
            </button>
            <button onClick={onOpenPackageManager} style={styles.secondaryBtn}>
              <Package size={15} style={{ marginRight: 6 }} /> SDK Packages &amp; HALs
            </button>
          </div>
        </div>

        {/* TWO-COLUMN LAYOUT: RECENT PROJECTS & LEARNING MODULES */}
        <div style={styles.mainGrid}>
          {/* LEFT: RECENT PROJECTS */}
          <div style={styles.leftCol}>
            <div style={styles.sectionHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Folder size={16} color="#58a6ff" />
                <h3 style={styles.sectionHeading}>Your Firmware Projects ({projects.length})</h3>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {onOpenProjectBrowser && (
                  <button onClick={onOpenProjectBrowser} style={styles.linkBtn} title="Explore Project Workspace Directory">
                    <FolderOpen size={12} style={{ marginRight: 4 }} /> Browse Directory
                  </button>
                )}
                <button onClick={onNewProject} style={styles.linkBtn}>
                  + New
                </button>
              </div>
            </div>

            {projects.length === 0 ? (
              <div style={styles.emptyCard}>
                <Cpu size={28} color="#8b949e" style={{ marginBottom: 8 }} />
                <div style={{ fontSize: '13px', fontWeight: 600, color: '#f0f6fc' }}>No Projects Created Yet</div>
                <div style={{ fontSize: '11.5px', color: '#8b949e', marginTop: 4 }}>
                  Start by creating a new project or importing an official example template.
                </div>
                <button onClick={onNewProject} style={{ ...styles.primaryBtn, marginTop: 12 }}>
                  Create First Project
                </button>
              </div>
            ) : (
              <div style={styles.projectList}>
                {projects.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => onSelectProject(p.id)}
                    style={styles.projectCard}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <div style={styles.projectName}>{p.name}</div>
                        <div style={styles.projectTarget}>Target: <b>{p.target}</b></div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{
                          ...styles.frameworkBadge,
                          backgroundColor: p.framework === 'cmsis' ? 'rgba(126, 231, 135, 0.15)' : 'rgba(88, 166, 255, 0.15)',
                          color: p.framework === 'cmsis' ? '#7ee787' : '#58a6ff'
                        }}>
                          {p.framework ? p.framework.toUpperCase() : 'MBED-CE'}
                        </span>
                        {onDeleteProject && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteProject(p);
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: '4px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              opacity: 0.7
                            }}
                            title={`Delete ${p.name}`}
                          >
                            <Trash2 size={13} color="#f85149" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div style={styles.projectFooter}>
                      <span style={{ fontSize: '11px', color: '#8b949e' }}>
                        ID: {p.id.substring(0, 8)}...
                      </span>
                      <span style={styles.openLink}>
                        Open Project <ArrowRight size={12} style={{ marginLeft: 3 }} />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: LEARNING HUB & TECHNICAL REFERENCES */}
          <div style={styles.rightCol}>
            <div style={styles.sectionHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <BookMarked size={16} color="#7ee787" />
                <h3 style={styles.sectionHeading}>Embedded Microcontroller Learning Hub</h3>
              </div>
            </div>

            {/* Hub Cards Grid */}
            <div style={styles.learningGrid}>
              {/* Card 1: ARM Cortex-M */}
              <div style={styles.learningCard}>
                <div style={styles.cardTop}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ ...styles.iconBadge, backgroundColor: 'rgba(88, 166, 255, 0.15)', color: '#58a6ff' }}>
                      <Cpu size={16} />
                    </div>
                    <div>
                      <div style={styles.cardTitle}>ARM Cortex-M Architecture</div>
                      <div style={styles.cardSub}>NVIC, SysTick &amp; Thumb-2 Pipeline</div>
                    </div>
                  </div>
                </div>
                <p style={styles.cardDesc}>
                  Master the ARM Cortex-M core (M0+, M3, M4F, M7, M33). Learn interrupt handling, 
                  memory-mapped register access, system control block (SCB), and vector table offsets.
                </p>
                <div style={styles.linkList}>
                  <a href="https://developer.arm.com/documentation" target="_blank" rel="noreferrer" style={styles.extLink}>
                    <span>ARM Developer Documentation</span> <ExternalLink size={10} />
                  </a>
                  <a href="https://developer.arm.com/ip-products/processors/cortex-m" target="_blank" rel="noreferrer" style={styles.extLink}>
                    <span>Cortex-M Programming Guide</span> <ExternalLink size={10} />
                  </a>
                </div>
              </div>

              {/* Card 2: GNU GCC & Toolchain */}
              <div style={styles.learningCard}>
                <div style={styles.cardTop}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ ...styles.iconBadge, backgroundColor: 'rgba(210, 153, 34, 0.15)', color: '#d29922' }}>
                      <Terminal size={16} />
                    </div>
                    <div>
                      <div style={styles.cardTitle}>GNU Toolchain &amp; Linker Scripts</div>
                      <div style={styles.cardSub}>arm-none-eabi-gcc, LD &amp; Memory Maps</div>
                    </div>
                  </div>
                </div>
                <p style={styles.cardDesc}>
                  Understand compilation pipelines, `.ld` linker scripts, and flash/SRAM memory layout 
                  sections (`.text`, `.rodata`, `.data`, `.bss`, heap, and stack reserves).
                </p>
                <div style={styles.linkList}>
                  <a href="https://sourceware.org/binutils/docs/ld/" target="_blank" rel="noreferrer" style={styles.extLink}>
                    <span>GNU Linker (ld) Official Manual</span> <ExternalLink size={10} />
                  </a>
                  <a href="https://gcc.gnu.org/onlinedocs/gcc/ARM-Options.html" target="_blank" rel="noreferrer" style={styles.extLink}>
                    <span>GCC ARM Compiler Options</span> <ExternalLink size={10} />
                  </a>
                </div>
              </div>

              {/* Card 3: CMSIS Standard */}
              <div style={styles.learningCard}>
                <div style={styles.cardTop}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ ...styles.iconBadge, backgroundColor: 'rgba(126, 231, 135, 0.15)', color: '#7ee787' }}>
                      <Layers size={16} />
                    </div>
                    <div>
                      <div style={styles.cardTitle}>ARM CMSIS Standards</div>
                      <div style={styles.cardSub}>CMSIS-Core, CMSIS-DSP &amp; SVD Registers</div>
                    </div>
                  </div>
                </div>
                <p style={styles.cardDesc}>
                  Cortex Microcontroller Software Interface Standard provides standardized hardware abstraction 
                  layers for Cortex-M peripherals, SIMD DSP math acceleration, and real-time kernels.
                </p>
                <div style={styles.linkList}>
                  <a href="https://arm-software.github.io/CMSIS_5/Core/html/index.html" target="_blank" rel="noreferrer" style={styles.extLink}>
                    <span>CMSIS-Core API Reference</span> <ExternalLink size={10} />
                  </a>
                  <a href="https://www.keil.com/pack/doc/CMSIS/SVD/html/index.html" target="_blank" rel="noreferrer" style={styles.extLink}>
                    <span>CMSIS-SVD Peripheral Format</span> <ExternalLink size={10} />
                  </a>
                </div>
              </div>

              {/* Card 4: Vendor SDKs */}
              <div style={styles.learningCard}>
                <div style={styles.cardTop}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ ...styles.iconBadge, backgroundColor: 'rgba(188, 140, 255, 0.15)', color: '#bc8cff' }}>
                      <Activity size={16} />
                    </div>
                    <div>
                      <div style={styles.cardTitle}>Vendor HAL Ecosystems</div>
                      <div style={styles.cardSub}>STM32Cube, NXP MCUXpresso, Pico SDK</div>
                    </div>
                  </div>
                </div>
                <p style={styles.cardDesc}>
                  Explore vendor hardware drivers: STMicroelectronics STM32F4/G4/L4 HAL &amp; LL, NXP KL27Z / LPC1768 
                  SDKs, and Raspberry Pi RP2040 C/C++ SDK.
                </p>
                <div style={styles.linkList}>
                  <a href="https://www.st.com/en/embedded-software/stm32cubef4.html" target="_blank" rel="noreferrer" style={styles.extLink}>
                    <span>ST STM32Cube HAL Documentation</span> <ExternalLink size={10} />
                  </a>
                  <a href="https://mcuxpresso.nxp.com" target="_blank" rel="noreferrer" style={styles.extLink}>
                    <span>NXP MCUXpresso SDK Builder</span> <ExternalLink size={10} />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    flex: 1,
    height: '100%',
    overflowY: 'auto',
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)',
    padding: '32px 24px',
    boxSizing: 'border-box'
  },
  contentWrapper: {
    maxWidth: '1200px',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '28px'
  },
  heroSection: {
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    padding: '32px 28px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    boxShadow: '0 8px 30px rgba(0,0,0,0.2)'
  },
  badgePill: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '11.5px',
    fontWeight: 600,
    color: 'var(--color-accent)',
    backgroundColor: 'rgba(88, 166, 255, 0.12)',
    border: '1px solid rgba(88, 166, 255, 0.3)',
    borderRadius: '20px',
    padding: '3px 12px',
    marginBottom: '12px'
  },
  heroTitle: {
    margin: '0 0 8px 0',
    fontSize: '24px',
    fontWeight: 800,
    color: 'var(--text-primary)',
    letterSpacing: '-0.4px'
  },
  heroSubtitle: {
    margin: '0 0 20px 0',
    fontSize: '13.5px',
    color: 'var(--text-secondary)',
    lineHeight: 1.5,
    maxWidth: '800px'
  },
  actionRow: {
    display: 'flex',
    gap: '12px',
    flexWrap: 'wrap'
  },
  primaryBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#238636',
    border: 'none',
    borderRadius: '6px',
    color: '#ffffff',
    fontSize: '13px',
    fontWeight: 600,
    padding: '9px 18px',
    cursor: 'pointer',
    boxShadow: '0 2px 8px rgba(35, 134, 54, 0.3)',
    transition: 'all 0.15s ease'
  },
  secondaryBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'var(--bg-surface-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: '6px',
    color: 'var(--text-primary)',
    fontSize: '13px',
    fontWeight: 600,
    padding: '9px 16px',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  mainGrid: {
    display: 'grid',
    gridTemplateColumns: '360px 1fr',
    gap: '24px'
  },
  leftCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  rightCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  sectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: '4px'
  },
  sectionHeading: {
    margin: 0,
    fontSize: '14px',
    fontWeight: 700,
    color: 'var(--text-primary)'
  },
  linkBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--color-accent)',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  projectList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  projectCard: {
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    padding: '14px',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    transition: 'all 0.15s ease'
  },
  projectName: {
    fontSize: '13px',
    fontWeight: 700,
    color: 'var(--text-primary)'
  },
  projectTarget: {
    fontSize: '11.5px',
    color: 'var(--text-secondary)',
    marginTop: '2px'
  },
  frameworkBadge: {
    fontSize: '9.5px',
    fontWeight: 700,
    padding: '2px 6px',
    borderRadius: '4px'
  },
  projectFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTop: '1px solid var(--border-subtle)',
    paddingTop: '8px',
    marginTop: '4px'
  },
  openLink: {
    fontSize: '11.5px',
    fontWeight: 600,
    color: 'var(--color-accent)',
    display: 'flex',
    alignItems: 'center'
  },
  emptyCard: {
    backgroundColor: 'var(--bg-surface)',
    border: '1px dashed var(--border-color)',
    borderRadius: '8px',
    padding: '30px 20px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center'
  },
  learningGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '14px'
  },
  learningCard: {
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  cardTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start'
  },
  iconBadge: {
    width: '32px',
    height: '32px',
    borderRadius: '6px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0
  },
  cardTitle: {
    fontSize: '13px',
    fontWeight: 700,
    color: 'var(--text-primary)'
  },
  cardSub: {
    fontSize: '11px',
    color: 'var(--text-secondary)',
    marginTop: '1px'
  },
  cardDesc: {
    margin: 0,
    fontSize: '11.5px',
    color: 'var(--text-secondary)',
    lineHeight: 1.45
  },
  linkList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px',
    marginTop: 'auto',
    paddingTop: '6px',
    borderTop: '1px solid var(--border-subtle)'
  },
  extLink: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '11px',
    color: 'var(--color-accent)',
    textDecoration: 'none'
  }
};
