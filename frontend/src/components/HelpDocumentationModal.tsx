import React, { useState, useRef } from 'react';
import { 
  X, BookOpen, Cpu, Code, Keyboard, Info, Printer, Download, 
  ExternalLink, CheckCircle2, ChevronRight, Search, Copy, Check,
  Zap, Radio, Terminal, FileCode, Play, Layers, Sparkles
} from 'lucide-react';
import { MBED_EXAMPLES, MbedExample } from '../examples';

interface HelpDocumentationModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'getting-started' | 'supported-boards' | 'examples' | 'shortcuts' | 'about';
  onLoadExample?: (example: MbedExample) => void;
}

export const HelpDocumentationModal: React.FC<HelpDocumentationModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'getting-started',
  onLoadExample
}) => {
  const [activeTab, setActiveTab] = useState<'getting-started' | 'supported-boards' | 'examples' | 'shortcuts' | 'about'>(initialTab);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const contentRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleCopyCode = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2000);
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()} className="help-modal-container">
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.headerTitleGroup}>
            <div style={styles.iconBadge}>
              <BookOpen size={18} color="#58a6ff" />
            </div>
            <div>
              <div style={styles.headerTitle}>EmbedXLab Documentation & Manuals</div>
              <div style={styles.headerSubtitle}>User Guides, Hardware Specifications & Code Reference</div>
            </div>
          </div>

          <div style={styles.headerActions}>
            <button 
              onClick={handlePrint} 
              style={styles.actionBtn}
              title="Print current manual page or Save as PDF"
            >
              <Printer size={14} color="#7ee787" />
              <span>Print Manual</span>
            </button>
            <button 
              onClick={handlePrint} 
              style={{ ...styles.actionBtn, backgroundColor: '#1f6feb22', borderColor: '#1f6feb66' }}
              title="Save manual as formatted PDF"
            >
              <Download size={14} color="#58a6ff" />
              <span>Download PDF</span>
            </button>
            <button onClick={onClose} style={styles.closeBtn} title="Close (Esc)">
              <X size={18} color="#8b949e" />
            </button>
          </div>
        </div>

        {/* Body (Sidebar + Content) */}
        <div style={styles.body}>
          {/* Navigation Sidebar */}
          <div style={styles.sidebar}>
            <div style={styles.sidebarSectionLabel}>MANUALS & GUIDES</div>
            
            <button
              style={{
                ...styles.navBtn,
                ...(activeTab === 'getting-started' ? styles.navBtnActive : {})
              }}
              onClick={() => setActiveTab('getting-started')}
            >
              <Sparkles size={16} color={activeTab === 'getting-started' ? '#58a6ff' : '#8b949e'} />
              <span>Getting Started</span>
              <ChevronRight size={14} style={{ marginLeft: 'auto', opacity: activeTab === 'getting-started' ? 1 : 0.4 }} />
            </button>

            <button
              style={{
                ...styles.navBtn,
                ...(activeTab === 'supported-boards' ? styles.navBtnActive : {})
              }}
              onClick={() => setActiveTab('supported-boards')}
            >
              <Cpu size={16} color={activeTab === 'supported-boards' ? '#58a6ff' : '#8b949e'} />
              <span>Supported Boards</span>
              <ChevronRight size={14} style={{ marginLeft: 'auto', opacity: activeTab === 'supported-boards' ? 1 : 0.4 }} />
            </button>

            <button
              style={{
                ...styles.navBtn,
                ...(activeTab === 'examples' ? styles.navBtnActive : {})
              }}
              onClick={() => setActiveTab('examples')}
            >
              <Code size={16} color={activeTab === 'examples' ? '#58a6ff' : '#8b949e'} />
              <span>Examples Reference</span>
              <ChevronRight size={14} style={{ marginLeft: 'auto', opacity: activeTab === 'examples' ? 1 : 0.4 }} />
            </button>

            <button
              style={{
                ...styles.navBtn,
                ...(activeTab === 'shortcuts' ? styles.navBtnActive : {})
              }}
              onClick={() => setActiveTab('shortcuts')}
            >
              <Keyboard size={16} color={activeTab === 'shortcuts' ? '#58a6ff' : '#8b949e'} />
              <span>Keyboard Shortcuts</span>
              <ChevronRight size={14} style={{ marginLeft: 'auto', opacity: activeTab === 'shortcuts' ? 1 : 0.4 }} />
            </button>

            <div style={styles.sidebarDivider} />
            <div style={styles.sidebarSectionLabel}>SYSTEM</div>

            <button
              style={{
                ...styles.navBtn,
                ...(activeTab === 'about' ? styles.navBtnActive : {})
              }}
              onClick={() => setActiveTab('about')}
            >
              <Info size={16} color={activeTab === 'about' ? '#58a6ff' : '#8b949e'} />
              <span>About EmbedXLab</span>
              <ChevronRight size={14} style={{ marginLeft: 'auto', opacity: activeTab === 'about' ? 1 : 0.4 }} />
            </button>

            <div style={styles.sidebarFooter}>
              <div style={{ fontSize: '11px', color: '#8b949e' }}>EmbedXLab Cloud IDE</div>
              <div style={{ fontSize: '10px', color: '#58a6ff', fontWeight: 600 }}>v1.3.0 • Mbed CE Edition</div>
            </div>
          </div>

          {/* Content Area */}
          <div style={styles.contentArea} ref={contentRef} className="printable-content">
            {/* 1. GETTING STARTED */}
            {activeTab === 'getting-started' && (
              <div style={styles.pageContainer}>
                <div style={styles.pageHeader}>
                  <h1 style={styles.pageTitle}>🚀 Getting Started with EmbedXLab Cloud IDE</h1>
                  <p style={styles.pageLead}>
                    EmbedXLab is an all-in-one, modern cloud-native development environment for ARM Cortex-M microcontrollers powered by <b>Mbed OS CE</b>, <b>ARM GCC 14.2.1</b>, <b>CMake</b>, and <b>Ninja</b>.
                  </p>
                </div>

                <div style={styles.section}>
                  <h2 style={styles.sectionTitle}>1. Development Workflow in 4 Simple Steps</h2>
                  
                  <div style={styles.stepGrid}>
                    <div style={styles.stepCard}>
                      <div style={styles.stepNumber}>1</div>
                      <div style={styles.stepTitle}>Select or Create Project</div>
                      <div style={styles.stepDesc}>
                        Choose an existing workspace project or click <b>File &gt; New Project</b> (or open any pre-built example from the <b>Examples</b> menu).
                      </div>
                    </div>

                    <div style={styles.stepCard}>
                      <div style={styles.stepNumber}>2</div>
                      <div style={styles.stepTitle}>Select Your Target Board</div>
                      <div style={styles.stepDesc}>
                        Use the <b>Target:</b> selector in the toolbar to pick your board (e.g. <code>ST Nucleo-F401RE</code>, <code>NXP FRDM-KL27Z</code>, <code>Raspberry Pi Pico</code>).
                      </div>
                    </div>

                    <div style={styles.stepCard}>
                      <div style={styles.stepNumber}>3</div>
                      <div style={styles.stepTitle}>Write Code &amp; Compile</div>
                      <div style={styles.stepDesc}>
                        Write standard Mbed C++ in the editor. Press <kbd style={styles.kbd}>F7</kbd> or click <b>BUILD</b>. Ninja will compile firmware in under a second with full error highlighting.
                      </div>
                    </div>

                    <div style={styles.stepCard}>
                      <div style={styles.stepNumber}>4</div>
                      <div style={styles.stepTitle}>Flash &amp; Monitor Output</div>
                      <div style={styles.stepDesc}>
                        Click <b>BURN TO BOARD</b> (<kbd style={styles.kbd}>F5</kbd>) to program your hardware directly via OpenSDA/ST-Link, and open the <b>UART Serial Terminal</b> to view live printf data.
                      </div>
                    </div>
                  </div>
                </div>

                <div style={styles.section}>
                  <h2 style={styles.sectionTitle}>2. Key Components &amp; Tooling</h2>
                  
                  <div style={styles.tableWrapper}>
                    <table style={styles.table}>
                      <thead>
                        <tr>
                          <th style={styles.th}>Feature</th>
                          <th style={styles.th}>Technology</th>
                          <th style={styles.th}>Description</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td style={styles.td}><b>C/C++ Compiler</b></td>
                          <td style={styles.td}><code>arm-none-eabi-gcc 14.2.1</code></td>
                          <td style={styles.td}>Modern GCC cross-compiler with Cortex-M0+/M3/M4 optimized instruction sets.</td>
                        </tr>
                        <tr>
                          <td style={styles.td}><b>Build Engine</b></td>
                          <td style={styles.td}><code>CMake 3.31 + Ninja</code></td>
                          <td style={styles.td}>Sub-second incremental build pipeline with automatic dependency tracking.</td>
                        </tr>
                        <tr>
                          <td style={styles.td}><b>Hardware Flasher</b></td>
                          <td style={styles.td}>DAPLink / OpenSDA / ST-Link</td>
                          <td style={styles.td}>Direct burning to connected Mass Storage volume and OpenSDA bootloader.</td>
                        </tr>
                        <tr>
                          <td style={styles.td}><b>Serial Monitor</b></td>
                          <td style={styles.td}>WebSocket CDC UART (115200 Baud)</td>
                          <td style={styles.td}>Bidirectional high-speed console streaming with auto-reconnect.</td>
                        </tr>
                        <tr>
                          <td style={styles.td}><b>Simulator</b></td>
                          <td style={styles.td}>Virtual Board Engine</td>
                          <td style={styles.td}>Simulate LED, Push Button, Potentiometer, and RGB PWM directly in browser.</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div style={styles.section}>
                  <h2 style={styles.sectionTitle}>3. Writing Your First Hello World Program</h2>
                  <div style={styles.codeBlockWrapper}>
                    <div style={styles.codeHeader}>
                      <span>main.cpp — Standard Heartbeat with Live Serial Telemetry</span>
                      <button 
                        style={styles.copyBtn} 
                        onClick={() => handleCopyCode(`#include "mbed.h"\n\nDigitalOut led(LED1);\n\nint main() {\n    printf("\\r\\n=== EmbedXLab: System Online ===\\r\\n");\n    int count = 0;\n    while (true) {\n        led = !led;\n        printf("[%d] Heartbeat Tick -> LED: %d\\r\\n", count++, (int)led);\n        ThisThread::sleep_for(500ms);\n    }\n}`, 'gs-1')}
                      >
                        {copiedCodeId === 'gs-1' ? <Check size={13} color="#7ee787" /> : <Copy size={13} />}
                        <span>{copiedCodeId === 'gs-1' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                    <pre style={styles.codePre}>
{`#include "mbed.h"

// Initialize on-board user LED (LED1 maps to green/red user LED)
DigitalOut led(LED1);

int main() {
    printf("\\r\\n=== EmbedXLab: System Online ===\\r\\n");
    printf("Core Frequency: 48 MHz | Serial: 115200 Baud\\r\\n");

    int count = 0;
    while (true) {
        led = !led;
        printf("[%d] Heartbeat Tick -> LED State: %d\\r\\n", count++, (int)led);
        ThisThread::sleep_for(500ms);
    }
}`}
                    </pre>
                  </div>
                </div>
              </div>
            )}

            {/* 2. SUPPORTED BOARDS */}
            {activeTab === 'supported-boards' && (
              <div style={styles.pageContainer}>
                <div style={styles.pageHeader}>
                  <h1 style={styles.pageTitle}>🎯 Supported Hardware Boards &amp; Pinout Specifications</h1>
                  <p style={styles.pageLead}>
                    EmbedXLab natively generates pin definitions, clock trees, CMSIS vectors, and linker configurations for all standard development boards.
                  </p>
                </div>

                {/* BOARD 1: FRDM-KL27Z */}
                <div style={styles.boardCard}>
                  <div style={styles.boardCardHeader}>
                    <div style={styles.boardBadgeNXP}>NXP FREEDOM</div>
                    <h2 style={styles.boardTitle}>NXP FRDM-KL27Z (Freedom Board)</h2>
                    <span style={styles.boardChip}>MKL27Z64VLH4 • ARM Cortex-M0+ @ 48 MHz</span>
                  </div>

                  <div style={styles.boardGrid}>
                    <div style={styles.specBox}>
                      <div style={styles.specLabel}>Flash / RAM</div>
                      <div style={styles.specVal}>64 KB Flash / 16 KB SRAM</div>
                    </div>
                    <div style={styles.specBox}>
                      <div style={styles.specLabel}>Core Clock</div>
                      <div style={styles.specVal}>48 MHz (HIRC / MCGLite)</div>
                    </div>
                    <div style={styles.specBox}>
                      <div style={styles.specLabel}>Debug Interface</div>
                      <div style={styles.specVal}>OpenSDA DAPLink (COM Port @ 115200)</div>
                    </div>
                    <div style={styles.specBox}>
                      <div style={styles.specLabel}>Mass Storage Volume</div>
                      <div style={styles.specVal}><code>FRDM-KL27ZD (G:\)</code></div>
                    </div>
                  </div>

                  <h3 style={styles.subHeading}>On-Board Peripherals &amp; Pin Mapping</h3>
                  <div style={styles.tableWrapper}>
                    <table style={styles.table}>
                      <thead>
                        <tr>
                          <th style={styles.th}>Peripheral</th>
                          <th style={styles.th}>Pin Name</th>
                          <th style={styles.th}>Hardware Pin</th>
                          <th style={styles.th}>Polarity / Mode</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td style={styles.td}><b>Red LED</b></td>
                          <td style={styles.td}><code>LED1</code> / <code>LED_RED</code></td>
                          <td style={styles.td}><code>PTB18</code> (Pin 50)</td>
                          <td style={styles.td}>Active Low (0 = ON, 1 = OFF)</td>
                        </tr>
                        <tr>
                          <td style={styles.td}><b>Green LED</b></td>
                          <td style={styles.td}><code>LED2</code> / <code>LED_GREEN</code></td>
                          <td style={styles.td}><code>PTB19</code> (Pin 51)</td>
                          <td style={styles.td}>Active Low (0 = ON, 1 = OFF)</td>
                        </tr>
                        <tr>
                          <td style={styles.td}><b>Blue LED</b></td>
                          <td style={styles.td}><code>LED3</code> / <code>LED_BLUE</code></td>
                          <td style={styles.td}><code>PTA13</code> (Pin 13)</td>
                          <td style={styles.td}>Active Low (0 = ON, 1 = OFF)</td>
                        </tr>
                        <tr>
                          <td style={styles.td}><b>User Switch 1</b></td>
                          <td style={styles.td}><code>SW1</code> / <code>USER_BUTTON</code></td>
                          <td style={styles.td}><code>PTC4</code> (Pin 61)</td>
                          <td style={styles.td}>Active Low (Pull-Up required)</td>
                        </tr>
                        <tr>
                          <td style={styles.td}><b>User Switch 2 / NMI</b></td>
                          <td style={styles.td}><code>SW2</code> / <code>SW3</code></td>
                          <td style={styles.td}><code>PTA4</code> (Pin 26)</td>
                          <td style={styles.td}>Active Low (Pull-Up required)</td>
                        </tr>
                        <tr>
                          <td style={styles.td}><b>TSI Touch Slider</b></td>
                          <td style={styles.td}><code>PTA9</code>, <code>PTA10</code></td>
                          <td style={styles.td}>Electrodes 1 &amp; 2</td>
                          <td style={styles.td}>Capacitive Touch Slider (0-100mm)</td>
                        </tr>
                        <tr>
                          <td style={styles.td}><b>3-Axis Accelerometer / Gyro</b></td>
                          <td style={styles.td}><code>PTE24</code> (SCL), <code>PTE25</code> (SDA)</td>
                          <td style={styles.td}>MMA8451Q I2C @ 0x3A</td>
                          <td style={styles.td}>±2g/±4g/±8g 14-bit Motion Sensor</td>
                        </tr>
                        <tr>
                          <td style={styles.td}><b>Debug Serial UART</b></td>
                          <td style={styles.td}><code>USBTX</code> (PTA2), <code>USBRX</code> (PTA1)</td>
                          <td style={styles.td}>LPUART0</td>
                          <td style={styles.td}>115200 Baud, 8N1</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* BOARD 2: ST Nucleo-F401RE */}
                <div style={styles.boardCard}>
                  <div style={styles.boardCardHeader}>
                    <div style={styles.boardBadgeST}>ST NUCLEO</div>
                    <h2 style={styles.boardTitle}>STMicroelectronics Nucleo-F401RE</h2>
                    <span style={styles.boardChip}>STM32F401RET6 • ARM Cortex-M4F @ 84 MHz</span>
                  </div>

                  <div style={styles.boardGrid}>
                    <div style={styles.specBox}>
                      <div style={styles.specLabel}>Flash / RAM</div>
                      <div style={styles.specVal}>512 KB Flash / 96 KB SRAM</div>
                    </div>
                    <div style={styles.specBox}>
                      <div style={styles.specLabel}>Core Clock</div>
                      <div style={styles.specVal}>84 MHz (HSE PLL / HSI)</div>
                    </div>
                    <div style={styles.specBox}>
                      <div style={styles.specLabel}>Debug Interface</div>
                      <div style={styles.specVal}>ST-Link V2-1 (Virtual COM @ 115200)</div>
                    </div>
                    <div style={styles.specBox}>
                      <div style={styles.specLabel}>On-board LED / Button</div>
                      <div style={styles.specVal}><code>LED1 (PA_5)</code> • <code>USER_BUTTON (PC_13)</code></div>
                    </div>
                  </div>
                </div>

                {/* BOARD 3: LPC1768 & Raspberry Pi Pico */}
                <div style={styles.boardCard}>
                  <div style={styles.boardCardHeader}>
                    <div style={styles.boardBadgeGeneric}>OTHER SUPPORTED TARGETS</div>
                    <h2 style={styles.boardTitle}>NXP LPC1768 &amp; Raspberry Pi Pico (RP2040)</h2>
                  </div>

                  <div style={styles.boardGrid}>
                    <div style={styles.specBox}>
                      <div style={styles.specLabel}>NXP LPC1768</div>
                      <div style={styles.specVal}>Cortex-M3 @ 96 MHz • 512KB Flash • 64KB RAM • 4 LEDs (LED1..LED4)</div>
                    </div>
                    <div style={styles.specBox}>
                      <div style={styles.specLabel}>Raspberry Pi Pico</div>
                      <div style={styles.specVal}>Dual Cortex-M0+ @ 133 MHz • 2MB Flash • 264KB RAM • LED on GP25</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 3. EXAMPLES REFERENCE */}
            {activeTab === 'examples' && (
              <div style={styles.pageContainer}>
                <div style={styles.pageHeader}>
                  <h1 style={styles.pageTitle}>📚 Code Examples &amp; Driver API Manual</h1>
                  <p style={styles.pageLead}>
                    Browse all 17 pre-tested example templates. Click <b>Load into Project</b> to copy the complete example directly into your active project.
                  </p>
                  
                  <div style={styles.searchBar}>
                    <Search size={15} color="#8b949e" />
                    <input 
                      type="text" 
                      placeholder="Search examples by title, keyword, or peripheral (e.g. BusOut, PWM, Gyro, Slider)..." 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      style={styles.searchInput}
                    />
                  </div>
                </div>

                {MBED_EXAMPLES.map((cat) => {
                  const filtered = cat.examples.filter(
                    (ex) =>
                      ex.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      ex.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      ex.code.toLowerCase().includes(searchQuery.toLowerCase())
                  );

                  if (filtered.length === 0) return null;

                  return (
                    <div key={cat.category} style={styles.exampleCategorySection}>
                      <div style={styles.catTitleBadge}>{cat.category}</div>

                      <div style={styles.exampleList}>
                        {filtered.map((ex) => (
                          <div key={ex.id} style={styles.exampleCard}>
                            <div style={styles.exampleCardHeader}>
                              <div>
                                <h3 style={styles.exampleTitle}>{ex.title}</h3>
                                <p style={styles.exampleDesc}>{ex.description}</p>
                              </div>
                              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                {onLoadExample && (
                                  <button
                                    style={styles.loadExBtn}
                                    onClick={() => {
                                      onLoadExample(ex);
                                      onClose();
                                    }}
                                    title="Open this example in the active workspace editor"
                                  >
                                    <Play size={13} /> Load into Project
                                  </button>
                                )}
                                <button
                                  style={styles.copyBtn}
                                  onClick={() => handleCopyCode(ex.code, ex.id)}
                                >
                                  {copiedCodeId === ex.id ? <Check size={13} color="#7ee787" /> : <Copy size={13} />}
                                  <span>{copiedCodeId === ex.id ? 'Copied' : 'Copy'}</span>
                                </button>
                              </div>
                            </div>

                            <pre style={styles.exampleCodePre}>
                              {ex.code}
                            </pre>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* 4. KEYBOARD SHORTCUTS */}
            {activeTab === 'shortcuts' && (
              <div style={styles.pageContainer}>
                <div style={styles.pageHeader}>
                  <h1 style={styles.pageTitle}>⌨️ Keyboard Shortcuts &amp; Command Palette</h1>
                  <p style={styles.pageLead}>
                    Boost your development speed with standard IDE keybindings.
                  </p>
                </div>

                <div style={styles.tableWrapper}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.th}>Action</th>
                        <th style={styles.th}>Shortcut</th>
                        <th style={styles.th}>Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td style={styles.td}><b>Build / Compile Firmware</b></td>
                        <td style={styles.td}><kbd style={styles.kbd}>F7</kbd> or <kbd style={styles.kbd}>Ctrl+Shift+B</kbd></td>
                        <td style={styles.td}>Compiles active project with Ninja build engine.</td>
                      </tr>
                      <tr>
                        <td style={styles.td}><b>Burn to Hardware Board</b></td>
                        <td style={styles.td}><kbd style={styles.kbd}>F5</kbd></td>
                        <td style={styles.td}>Directly flashes binary to connected USB target board.</td>
                      </tr>
                      <tr>
                        <td style={styles.td}><b>Save Active File</b></td>
                        <td style={styles.td}><kbd style={styles.kbd}>Ctrl+S</kbd></td>
                        <td style={styles.td}>Persists changes to the project source file.</td>
                      </tr>
                      <tr>
                        <td style={styles.td}><b>Save As...</b></td>
                        <td style={styles.td}><kbd style={styles.kbd}>Ctrl+Shift+S</kbd></td>
                        <td style={styles.td}>Saves current buffer as a new file.</td>
                      </tr>
                      <tr>
                        <td style={styles.td}><b>New File</b></td>
                        <td style={styles.td}><kbd style={styles.kbd}>Ctrl+N</kbd></td>
                        <td style={styles.td}>Creates a new source or header file in the project.</td>
                      </tr>
                      <tr>
                        <td style={styles.td}><b>Open Examples Gallery</b></td>
                        <td style={styles.td}><kbd style={styles.kbd}>Ctrl+Shift+E</kbd></td>
                        <td style={styles.td}>Opens the visual example template picker.</td>
                      </tr>
                      <tr>
                        <td style={styles.td}><b>Toggle File Explorer</b></td>
                        <td style={styles.td}><kbd style={styles.kbd}>Ctrl+B</kbd></td>
                        <td style={styles.td}>Shows or hides the project tree sidebar.</td>
                      </tr>
                      <tr>
                        <td style={styles.td}><b>Toggle Build Console</b></td>
                        <td style={styles.td}><kbd style={styles.kbd}>Ctrl+`</kbd></td>
                        <td style={styles.td}>Shows or hides the bottom compilation output panel.</td>
                      </tr>
                      <tr>
                        <td style={styles.td}><b>Format Source Code</b></td>
                        <td style={styles.td}><kbd style={styles.kbd}>Shift+Alt+F</kbd></td>
                        <td style={styles.td}>Formats code with standard C++ style.</td>
                      </tr>
                      <tr>
                        <td style={styles.td}><b>Find in Editor</b></td>
                        <td style={styles.td}><kbd style={styles.kbd}>Ctrl+F</kbd></td>
                        <td style={styles.td}>Opens Monaco search &amp; replace widget.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 5. ABOUT EMBEDXLAB */}
            {activeTab === 'about' && (
              <div style={styles.pageContainer}>
                <div style={styles.pageHeader}>
                  <h1 style={styles.pageTitle}>ℹ️ About EmbedXLab Cloud IDE</h1>
                  <p style={styles.pageLead}>
                    A high-performance web and desktop IDE engineered for embedded systems and IoT developers.
                  </p>
                </div>

                <div style={styles.aboutCard}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                    <div style={{ ...styles.iconBadge, width: '48px', height: '48px' }}>
                      <Cpu size={24} color="#58a6ff" />
                    </div>
                    <div>
                      <div style={{ fontSize: '18px', fontWeight: 700, color: '#f0f6fc' }}>EmbedXLab Cloud IDE</div>
                      <div style={{ fontSize: '12px', color: '#7ee787' }}>Version 1.3.0 (Community Edition)</div>
                    </div>
                  </div>

                  <p style={{ fontSize: '13px', color: '#c9d1d9', lineHeight: '1.6' }}>
                    EmbedXLab provides embedded engineers, students, and lab researchers with an instant, zero-installation IDE for ARM Cortex-M microcontrollers. With full support for Mbed OS CE, official CMSIS hardware drivers, real-time WebSocket UART streaming, and a built-in virtual simulator, EmbedXLab bridges the gap between web development and bare-metal firmware engineering.
                  </p>

                  <div style={styles.divider} />

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginTop: '16px' }}>
                    <div>
                      <div style={styles.specLabel}>Toolchain</div>
                      <div style={styles.specVal}>GNU ARM Embedded Toolchain 14.2.1</div>
                    </div>
                    <div>
                      <div style={styles.specLabel}>Build System</div>
                      <div style={styles.specVal}>CMake 3.31.5 + Ninja Multi-Core</div>
                    </div>
                    <div>
                      <div style={styles.specLabel}>Editor Engine</div>
                      <div style={styles.specVal}>Microsoft Monaco Editor with C++ LSP</div>
                    </div>
                    <div>
                      <div style={styles.specLabel}>Server Platform</div>
                      <div style={styles.specVal}>Node.js Express + WebSocket Server</div>
                    </div>
                  </div>

                  <div style={{ marginTop: '28px', paddingTop: '16px', borderTop: '1px solid var(--border-color)', textAlign: 'center', fontSize: '12px', color: 'var(--text-secondary)' }}>
                    Copyright &copy; 2026 Naina Sharma / ChipCraftLab. All rights reserved.
                  </div>
                </div>
              </div>
            )}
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
    zIndex: 2000,
    backdropFilter: 'blur(4px)'
  },
  modal: {
    width: '92vw',
    maxWidth: '1200px',
    height: '86vh',
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '10px',
    boxShadow: '0 16px 48px rgba(0, 0, 0, 0.7)',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden'
  },
  header: {
    height: '60px',
    borderBottom: '1px solid #21262d',
    backgroundColor: '#161b22',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 20px',
    flexShrink: 0
  },
  headerTitleGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },
  iconBadge: {
    width: '36px',
    height: '36px',
    borderRadius: '8px',
    backgroundColor: 'rgba(88, 166, 255, 0.15)',
    border: '1px solid rgba(88, 166, 255, 0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  headerTitle: {
    fontSize: '15px',
    fontWeight: 700,
    color: '#f0f6fc'
  },
  headerSubtitle: {
    fontSize: '11.5px',
    color: '#8b949e'
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  },
  actionBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: '#21262d',
    border: '1px solid #30363d',
    borderRadius: '6px',
    color: '#f0f6fc',
    fontSize: '12px',
    fontWeight: 500,
    padding: '6px 12px',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  closeBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: '6px',
    borderRadius: '6px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: '4px'
  },
  body: {
    flex: 1,
    display: 'flex',
    overflow: 'hidden'
  },
  sidebar: {
    width: '230px',
    backgroundColor: '#161b22',
    borderRight: '1px solid #21262d',
    padding: '16px 10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    flexShrink: 0
  },
  sidebarSectionLabel: {
    fontSize: '10px',
    fontWeight: 700,
    color: '#8b949e',
    padding: '6px 10px',
    letterSpacing: '0.5px'
  },
  sidebarDivider: {
    height: '1px',
    backgroundColor: '#21262d',
    margin: '10px 0'
  },
  navBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    width: '100%',
    padding: '8px 12px',
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: '6px',
    color: '#c9d1d9',
    fontSize: '12.5px',
    fontWeight: 500,
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'all 0.15s ease'
  },
  navBtnActive: {
    backgroundColor: '#21262d',
    color: '#58a6ff',
    fontWeight: 600
  },
  sidebarFooter: {
    marginTop: 'auto',
    padding: '12px 10px 0 10px',
    borderTop: '1px solid #21262d'
  },
  contentArea: {
    flex: 1,
    overflowY: 'auto',
    padding: '24px 32px',
    backgroundColor: '#0d1117'
  },
  pageContainer: {
    maxWidth: '900px',
    margin: '0 auto'
  },
  pageHeader: {
    marginBottom: '24px',
    borderBottom: '1px solid #21262d',
    paddingBottom: '16px'
  },
  pageTitle: {
    fontSize: '22px',
    fontWeight: 700,
    color: '#f0f6fc',
    margin: '0 0 8px 0'
  },
  pageLead: {
    fontSize: '13.5px',
    color: '#8b949e',
    margin: 0,
    lineHeight: '1.5'
  },
  section: {
    marginBottom: '32px'
  },
  sectionTitle: {
    fontSize: '15px',
    fontWeight: 600,
    color: '#58a6ff',
    marginBottom: '14px'
  },
  stepGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '14px'
  },
  stepCard: {
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '8px',
    padding: '16px',
    position: 'relative'
  },
  stepNumber: {
    width: '24px',
    height: '24px',
    borderRadius: '50%',
    backgroundColor: '#1f6feb',
    color: '#ffffff',
    fontSize: '12px',
    fontWeight: 700,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '10px'
  },
  stepTitle: {
    fontSize: '13px',
    fontWeight: 600,
    color: '#f0f6fc',
    marginBottom: '6px'
  },
  stepDesc: {
    fontSize: '12px',
    color: '#8b949e',
    lineHeight: '1.4'
  },
  tableWrapper: {
    overflowX: 'auto',
    borderRadius: '8px',
    border: '1px solid #30363d'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '12.5px',
    textAlign: 'left'
  },
  th: {
    backgroundColor: '#161b22',
    color: '#f0f6fc',
    padding: '10px 14px',
    fontWeight: 600,
    borderBottom: '1px solid #30363d'
  },
  td: {
    padding: '10px 14px',
    color: '#c9d1d9',
    borderBottom: '1px solid #21262d'
  },
  kbd: {
    backgroundColor: '#21262d',
    border: '1px solid #30363d',
    borderRadius: '4px',
    padding: '2px 6px',
    fontSize: '11px',
    color: '#58a6ff',
    fontFamily: 'monospace'
  },
  codeBlockWrapper: {
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '8px',
    overflow: 'hidden'
  },
  codeHeader: {
    padding: '8px 14px',
    backgroundColor: '#0d1117',
    borderBottom: '1px solid #21262d',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '12px',
    fontWeight: 600,
    color: '#8b949e'
  },
  copyBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: '#21262d',
    border: '1px solid #30363d',
    borderRadius: '4px',
    color: '#c9d1d9',
    fontSize: '11px',
    padding: '3px 8px',
    cursor: 'pointer'
  },
  codePre: {
    margin: 0,
    padding: '14px',
    color: '#e6edf3',
    fontFamily: 'Consolas, "Fira Code", monospace',
    fontSize: '12px',
    lineHeight: '1.5',
    overflowX: 'auto'
  },
  boardCard: {
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '8px',
    padding: '20px',
    marginBottom: '20px'
  },
  boardCardHeader: {
    marginBottom: '14px'
  },
  boardBadgeNXP: {
    display: 'inline-block',
    backgroundColor: 'rgba(88, 166, 255, 0.15)',
    color: '#58a6ff',
    border: '1px solid rgba(88, 166, 255, 0.3)',
    borderRadius: '4px',
    fontSize: '10px',
    fontWeight: 700,
    padding: '2px 6px',
    marginBottom: '6px'
  },
  boardBadgeST: {
    display: 'inline-block',
    backgroundColor: 'rgba(126, 231, 135, 0.15)',
    color: '#7ee787',
    border: '1px solid rgba(126, 231, 135, 0.3)',
    borderRadius: '4px',
    fontSize: '10px',
    fontWeight: 700,
    padding: '2px 6px',
    marginBottom: '6px'
  },
  boardBadgeGeneric: {
    display: 'inline-block',
    backgroundColor: 'rgba(210, 153, 34, 0.15)',
    color: '#d29922',
    border: '1px solid rgba(210, 153, 34, 0.3)',
    borderRadius: '4px',
    fontSize: '10px',
    fontWeight: 700,
    padding: '2px 6px',
    marginBottom: '6px'
  },
  boardTitle: {
    fontSize: '16px',
    fontWeight: 700,
    color: '#f0f6fc',
    margin: '4px 0'
  },
  boardChip: {
    fontSize: '11.5px',
    color: '#8b949e'
  },
  boardGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '10px',
    margin: '14px 0 18px 0'
  },
  specBox: {
    backgroundColor: '#0d1117',
    border: '1px solid #21262d',
    borderRadius: '6px',
    padding: '8px 12px'
  },
  specLabel: {
    fontSize: '10.5px',
    color: '#8b949e',
    fontWeight: 600,
    marginBottom: '2px'
  },
  specVal: {
    fontSize: '12px',
    color: '#f0f6fc',
    fontWeight: 500
  },
  subHeading: {
    fontSize: '13px',
    fontWeight: 600,
    color: '#f0f6fc',
    marginBottom: '10px'
  },
  searchBar: {
    marginTop: '12px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '6px',
    padding: '6px 12px'
  },
  searchInput: {
    backgroundColor: 'transparent',
    border: 'none',
    color: '#f0f6fc',
    fontSize: '12.5px',
    width: '100%',
    outline: 'none'
  },
  exampleCategorySection: {
    marginBottom: '24px'
  },
  catTitleBadge: {
    fontSize: '12px',
    fontWeight: 700,
    color: '#58a6ff',
    marginBottom: '10px',
    borderLeft: '3px solid #1f6feb',
    paddingLeft: '8px'
  },
  exampleList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  exampleCard: {
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '8px',
    overflow: 'hidden'
  },
  exampleCardHeader: {
    padding: '12px 16px',
    backgroundColor: '#0d1117',
    borderBottom: '1px solid #21262d',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  exampleTitle: {
    fontSize: '13.5px',
    fontWeight: 600,
    color: '#f0f6fc',
    margin: '0 0 3px 0'
  },
  exampleDesc: {
    fontSize: '11.5px',
    color: '#8b949e',
    margin: 0
  },
  loadExBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    backgroundColor: '#238636',
    border: 'none',
    borderRadius: '5px',
    color: '#ffffff',
    fontSize: '11px',
    fontWeight: 600,
    padding: '4px 10px',
    cursor: 'pointer'
  },
  exampleCodePre: {
    margin: 0,
    padding: '12px 16px',
    color: '#e6edf3',
    fontFamily: 'Consolas, "Fira Code", monospace',
    fontSize: '11.5px',
    lineHeight: '1.45',
    maxHeight: '220px',
    overflowY: 'auto'
  },
  aboutCard: {
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '8px',
    padding: '24px'
  },
  divider: {
    height: '1px',
    backgroundColor: '#30363d',
    margin: '16px 0'
  }
};
