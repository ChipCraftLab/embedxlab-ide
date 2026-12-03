import React, { useState, useEffect } from 'react';
import {
  Cpu, Zap, Play, Terminal, ArrowRight, Shield, Layers, Radio, Sparkles,
  CheckCircle2, ExternalLink, Code2, BookOpen, Activity, ChevronRight,
  Download, RefreshCw, Eye, Lock, Globe, Server, User, Award, HelpCircle
} from 'lucide-react';
import { LegalTab } from '../Modals/LegalModal';

interface FuturisticLandingPageProps {
  onEnterLogin: () => void;
  onQuickDemo: () => void;
  onOpenLegal: (tab: LegalTab) => void;
  onOpenHelpModal?: () => void;
}

export const FuturisticLandingPage: React.FC<FuturisticLandingPageProps> = ({
  onEnterLogin,
  onQuickDemo,
  onOpenLegal,
  onOpenHelpModal
}) => {
  const [activeChip, setActiveChip] = useState<'stm32' | 'lpc' | 'esp32' | 'rp2040' | 'nrf52'>('stm32');

  useEffect(() => {
    // Ensure smooth vertical scrolling on the landing page
    document.body.style.overflow = 'auto';
    document.documentElement.style.overflow = 'auto';
    return () => {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    };
  }, []);

  const CHIP_DETAILS = {
    stm32: {
      name: 'STMicroelectronics STM32F401RE',
      arch: 'ARM Cortex-M4F @ 84MHz',
      flash: '512 KB Flash',
      ram: '96 KB SRAM',
      features: ['Hardware FPU', 'DSP Instructions', 'ST-Link v2-1 WebSerial', 'USB OTG FS', '16-Channel 12-bit ADC'],
      badge: 'STMicroelectronics'
    },
    lpc: {
      name: 'NXP Semiconductors LPC1768',
      arch: 'ARM Cortex-M3 @ 96MHz',
      flash: '512 KB Flash',
      ram: '64 KB SRAM',
      features: ['Ethernet MAC', 'USB Device/Host', '4x UARTs', '2x CAN 2.0B channels', 'Motor Control PWM'],
      badge: 'NXP'
    },
    esp32: {
      name: 'Espressif ESP32-S3 / C6',
      arch: 'Xtensa Dual-Core / RISC-V 160MHz',
      flash: '8 MB Quad-SPI Flash',
      ram: '512 KB SRAM + 8MB PSRAM',
      features: ['Wi-Fi 6 (802.11ax)', 'Bluetooth 5 (LE) + Mesh', 'Hardware USB Serial/JTAG', 'Vector Instructions'],
      badge: 'Espressif'
    },
    rp2040: {
      name: 'Raspberry Pi RP2040',
      arch: 'Dual-Core ARM Cortex-M0+ @ 133MHz',
      flash: '2 MB QSPI Flash',
      ram: '264 KB On-chip SRAM',
      features: ['8 Programmable I/O (PIO) State Machines', 'UF2 Bootloader', 'Dual-core Symmetric Multi-processing'],
      badge: 'Raspberry Pi'
    },
    nrf52: {
      name: 'Nordic Semiconductor nRF52840',
      arch: 'ARM Cortex-M4F @ 64MHz',
      flash: '1 MB Flash',
      ram: '256 KB RAM',
      features: ['Bluetooth 5.3 Low Energy', 'IEEE 802.15.4 / Zigbee / Thread', 'ARM TrustZone CryptoCell 310', 'NFC-A Tag'],
      badge: 'Nordic Semiconductor'
    }
  };

  return (
    <div style={styles.container}>
      {/* Dynamic Background Glow Orbs & Grid */}
      <div style={styles.cyberGridOverlay} />
      <div style={styles.glowTopLeft} />
      <div style={styles.glowBottomRight} />
      <div style={styles.glowCenter} />

      {/* 1. TOP FUTURISTIC NAVIGATION BAR */}
      <header style={styles.navBar}>
        <div style={styles.navBrand}>
          <div style={styles.logoBadge}>
            <Cpu size={22} color="#00f0ff" />
          </div>
          <div>
            <div style={styles.brandTitle}>
              EmbedX<span style={{ color: '#00f0ff' }}>Lab</span>
            </div>
            <div style={styles.brandSub}>NEXT-GEN EMBEDDED CLOUD IDE</div>
          </div>
        </div>

        <nav style={styles.navLinks}>
          <a href="#features" style={styles.navLink}>Platform</a>
          <a href="#architecture" style={styles.navLink}>Supported Silicon</a>
          <a href="#telemetry" style={styles.navLink}>Telemetry &amp; Debug</a>
          <a href="#ecosystem" style={styles.navLink}>Ecosystem</a>
          {onOpenHelpModal && (
            <button onClick={onOpenHelpModal} style={styles.navButtonText}>
              Documentation
            </button>
          )}
        </nav>

        <div style={styles.navActions}>
          <button
            onClick={onQuickDemo}
            style={styles.demoPillBtn}
            title="Instant 1-click test session with preloaded Cortex-M code"
          >
            <Sparkles size={13} color="#e3b341" />
            <span>Developer Demo</span>
          </button>

          <button
            onClick={onEnterLogin}
            style={styles.signInBtn}
          >
            <User size={13} style={{ marginRight: 6 }} />
            <span>Sign In</span>
          </button>

          <button
            onClick={onEnterLogin}
            style={styles.launchCtaBtn}
          >
            <span>Launch Cloud IDE</span>
            <ArrowRight size={14} style={{ marginLeft: 6 }} />
          </button>
        </div>
      </header>

      {/* 2. HERO SECTION */}
      <section style={styles.heroSection}>
        {/* Status Pill */}
        <div style={styles.heroPill}>
          <span style={styles.pulseDot} />
          <span>ARM GCC 14.2.1 BARE-METAL COMPILER • WEBSERIAL SILICON FLASH • REAL-TIME SVD DEBUG</span>
        </div>

        {/* Hero Title */}
        <h1 style={styles.heroTitle}>
          The Cloud-Native IDE for <br />
          <span style={styles.gradientText}>Bare-Metal C++ &amp; Embedded Silicon</span>
        </h1>

        <p style={styles.heroDesc}>
          Zero local toolchain setup. Compile ARM Cortex-M and RISC-V firmware in sub-seconds with CMake &amp; Ninja multi-core servers. Flash physical hardware directly from Google Chrome via WebSerial, inspect live peripheral register bitfields, and stream 200kHz oscilloscope telemetry.
        </p>

        {/* CTA Button Group */}
        <div style={styles.heroCtaGroup}>
          <button onClick={onEnterLogin} style={styles.heroPrimaryBtn}>
            <Play size={16} fill="currentColor" style={{ marginRight: 8 }} />
            <span>Enter Cloud Workspace</span>
          </button>

          <button onClick={onQuickDemo} style={styles.heroSecondaryBtn}>
            <Sparkles size={16} color="#e3b341" style={{ marginRight: 8 }} />
            <span>Try Instant Interactive Demo</span>
          </button>

          <a href="#architecture" style={styles.heroGhostBtn}>
            <span>View Hardware Specs</span>
            <ChevronRight size={16} style={{ marginLeft: 4 }} />
          </a>
        </div>

        {/* Live Metrics Row */}
        <div style={styles.metricsRow}>
          <div style={styles.metricCard}>
            <div style={styles.metricVal}>&lt; 2.5s</div>
            <div style={styles.metricLabel}>Multi-Core Cloud Build Speed</div>
          </div>
          <div style={styles.metricCard}>
            <div style={styles.metricVal}>200 kHz</div>
            <div style={styles.metricLabel}>Live Serial Plotter Telemetry</div>
          </div>
          <div style={styles.metricCard}>
            <div style={styles.metricVal}>50+</div>
            <div style={styles.metricLabel}>Pre-Configured Cortex-M Boards</div>
          </div>
          <div style={styles.metricCard}>
            <div style={styles.metricVal}>100%</div>
            <div style={styles.metricLabel}>Browser-Direct Silicon Flashing</div>
          </div>
        </div>

        {/* 3. INTERACTIVE MOCKUP / HOLOGRAPHIC PREVIEW */}
        <div id="telemetry" style={styles.mockupContainer}>
          <div style={styles.mockupHeader}>
            <div style={styles.mockupDots}>
              <span style={{ ...styles.dot, backgroundColor: '#ff5f56' }} />
              <span style={{ ...styles.dot, backgroundColor: '#ffbd2e' }} />
              <span style={{ ...styles.dot, backgroundColor: '#27c93f' }} />
            </div>
            <div style={styles.mockupTitle}>EmbedXLab Cloud IDE — STM32F401RE_Blink_Telemetry / main.cpp</div>
            <div style={styles.mockupBadge}>GDB SERVER: LIVE</div>
          </div>

          <div style={styles.mockupBody}>
            {/* Left Mock Editor */}
            <div style={styles.mockEditor}>
              <div style={styles.mockTabs}>
                <span style={styles.mockTabActive}>main.cpp</span>
                <span style={styles.mockTab}>mbed_app.json</span>
                <span style={styles.mockTab}>CMakeLists.txt</span>
              </div>
              <pre style={styles.codeSnippet}>
{`#include "mbed.h"
#include <cstdio>

// High-precision ticker for 200kHz real-time oscilloscope streaming
DigitalOut led1(LED1);
AnalogIn   analogSensor(A0);
Ticker     sampleTicker;

volatile float currentReading = 0.0f;

void onSample() {
    currentReading = analogSensor.read() * 3.3f;
    // High-speed formatted telemetry for Serial Plotter
    printf("SENSOR:%.3f,THRESHOLD:1.800\\r\\n", currentReading);
    led1 = (currentReading > 1.8f) ? 1 : 0;
}

int main() {
    printf("=== EmbedXLab STM32F401RE System Active ===\\r\\n");
    sampleTicker.attach(&onSample, 5ms);
    
    while (true) {
        ThisThread::sleep_for(500ms);
    }
}`}
              </pre>
            </div>

            {/* Right Mock Panels: Live Telemetry & SVD */}
            <div style={styles.mockRight}>
              <div style={styles.mockPanelBox}>
                <div style={styles.mockPanelHeader}>
                  <Activity size={12} color="#00f0ff" />
                  <span>LIVE OSCILLOSCOPE SERIAL PLOTTER</span>
                </div>
                {/* SVG Simulated Telemetry Wave */}
                <div style={styles.plotterPreview}>
                  <svg width="100%" height="85" viewBox="0 0 300 85" style={{ overflow: 'visible' }}>
                    <path
                      d="M 0,55 Q 30,15 60,55 T 120,55 T 180,55 T 240,55 T 300,55"
                      fill="none"
                      stroke="#00f0ff"
                      strokeWidth="2.5"
                    />
                    <line x1="0" y1="35" x2="300" y2="35" stroke="#a855f7" strokeWidth="1.5" strokeDasharray="4 4" />
                    <circle cx="150" cy="55" r="4" fill="#00f0ff" />
                  </svg>
                  <div style={styles.plotterLegend}>
                    <span style={{ color: '#00f0ff' }}>● SENSOR: 2.145V</span>
                    <span style={{ color: '#a855f7' }}>--- THRESHOLD: 1.800V</span>
                  </div>
                </div>
              </div>

              <div style={styles.mockPanelBox}>
                <div style={styles.mockPanelHeader}>
                  <Cpu size={12} color="#2da44e" />
                  <span>SVD HARDWARE REGISTER BITFIELDS</span>
                </div>
                <div style={styles.svdMockContent}>
                  <div style={styles.svdRow}>
                    <span style={{ color: 'var(--color-accent)', fontWeight: 600 }}>GPIOA-&gt;MODER</span>
                    <span style={{ color: '#2da44e', fontFamily: 'monospace' }}>0x28000400</span>
                  </div>
                  <div style={styles.svdRow}>
                    <span style={{ color: '#d29922' }}>[MODER5: Output mode]</span>
                    <span style={{ color: '#79c0ff' }}>0b01 (Push-Pull)</span>
                  </div>
                  <div style={styles.svdRow}>
                    <span style={{ color: 'var(--color-accent)', fontWeight: 600 }}>RCC-&gt;AHB1ENR</span>
                    <span style={{ color: '#2da44e', fontFamily: 'monospace' }}>0x00000001</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. PLATFORM FEATURES SECTION */}
      <section id="features" style={styles.sectionWrapper}>
        <div style={styles.sectionHeader}>
          <div style={styles.sectionPill}>CORE CAPABILITIES</div>
          <h2 style={styles.sectionTitle}>Engineered for Real-World Silicon</h2>
          <p style={styles.sectionDesc}>
            Everything an embedded systems developer needs from initial firmware prototype to production bare-metal validation.
          </p>
        </div>

        <div style={styles.featuresGrid}>
          {/* Card 1 */}
          <div style={styles.featureCard}>
            <div style={{ ...styles.featureIcon, color: '#00f0ff', borderColor: 'rgba(0, 240, 255, 0.3)' }}>
              <Terminal size={22} />
            </div>
            <h3 style={styles.featureTitle}>Multi-Core Cloud Toolchain</h3>
            <p style={styles.featureText}>
              Pre-built GNU Arm Embedded Toolchain 14.2.1 combined with CMake and parallel Ninja build server. Avoid hours of path configuration and compiler conflicts.
            </p>
          </div>

          {/* Card 2 */}
          <div style={styles.featureCard}>
            <div style={{ ...styles.featureIcon, color: '#2da44e', borderColor: 'rgba(45, 164, 78, 0.3)' }}>
              <Zap size={22} />
            </div>
            <h3 style={styles.featureTitle}>Browser-Direct WebSerial Flashing</h3>
            <p style={styles.featureText}>
              Flash firmware binaries directly to your target board via Chrome WebSerial and WebUSB. Supports ST-Link, DAPLink, and ESP32 ROM bootloaders with automatic baud synchronization.
            </p>
          </div>

          {/* Card 3 */}
          <div style={styles.featureCard}>
            <div style={{ ...styles.featureIcon, color: '#a855f7', borderColor: 'rgba(168, 85, 247, 0.3)' }}>
              <Activity size={22} />
            </div>
            <h3 style={styles.featureTitle}>200kHz Oscilloscope Serial Plotter</h3>
            <p style={styles.featureText}>
              Real-time multi-channel waveform telemetry visualizer. Inspect analog sensor signals, PID loop transitions, and motor velocities with delta measurement cursors.
            </p>
          </div>

          {/* Card 4 */}
          <div style={styles.featureCard}>
            <div style={{ ...styles.featureIcon, color: '#e3b341', borderColor: 'rgba(227, 179, 65, 0.3)' }}>
              <Cpu size={22} />
            </div>
            <h3 style={styles.featureTitle}>Interactive SVD Register Inspector</h3>
            <p style={styles.featureText}>
              Inspect and manipulate hardware peripheral registers bit-by-bit in real time. Read and write GPIO, UART, Timer, and Clock registers directly over GDB PyOCD.
            </p>
          </div>

          {/* Card 5 */}
          <div style={styles.featureCard}>
            <div style={{ ...styles.featureIcon, color: '#f472b6', borderColor: 'rgba(244, 114, 182, 0.3)' }}>
              <Sparkles size={22} />
            </div>
            <h3 style={styles.featureTitle}>AI Firmware Copilot</h3>
            <p style={styles.featureText}>
              Built-in AI assistant tuned for embedded systems. Explains register bitfields, detects memory leaks, auto-fixes compiler errors, and refactors hardware interrupts.
            </p>
          </div>

          {/* Card 6 */}
          <div style={styles.featureCard}>
            <div style={{ ...styles.featureIcon, color: '#38bdf8', borderColor: 'rgba(56, 189, 248, 0.3)' }}>
              <Shield size={22} />
            </div>
            <h3 style={styles.featureTitle}>Enterprise RBAC &amp; Security</h3>
            <p style={styles.featureText}>
              Hardened with PBKDF2 cryptography, anti-brute-force account lockouts, Google OAuth 2.0 single sign-on, and strict DPDP/GDPR compliant privacy architecture.
            </p>
          </div>
        </div>
      </section>

      {/* 5. HARDWARE ARCHITECTURE SHOWCASE */}
      <section id="architecture" style={styles.sectionWrapper}>
        <div style={styles.sectionHeader}>
          <div style={styles.sectionPill}>SUPPORTED ARCHITECTURES</div>
          <h2 style={styles.sectionTitle}>First-Class Microcontroller Silicon</h2>
          <p style={styles.sectionDesc}>
            Target leading embedded hardware boards with verified pin maps, clock trees, and CMSIS peripherals.
          </p>
        </div>

        {/* Chip Tabs */}
        <div style={styles.chipTabRow}>
          {(['stm32', 'lpc', 'esp32', 'rp2040', 'nrf52'] as const).map((c) => (
            <button
              key={c}
              onClick={() => setActiveChip(c)}
              style={{
                ...styles.chipTabBtn,
                backgroundColor: activeChip === c ? 'rgba(0, 240, 255, 0.12)' : 'var(--bg-surface)',
                borderColor: activeChip === c ? '#00f0ff' : 'var(--border-color)',
                color: activeChip === c ? '#00f0ff' : 'var(--text-secondary)'
              }}
            >
              {CHIP_DETAILS[c].badge}
            </button>
          ))}
        </div>

        {/* Active Chip Details Card */}
        <div style={styles.chipCard}>
          <div style={styles.chipHeader}>
            <div>
              <div style={styles.chipVendorBadge}>{CHIP_DETAILS[activeChip].badge}</div>
              <h3 style={styles.chipName}>{CHIP_DETAILS[activeChip].name}</h3>
              <div style={styles.chipArch}>{CHIP_DETAILS[activeChip].arch}</div>
            </div>
            <div style={styles.chipSpecsBadge}>
              <div><b>Flash:</b> {CHIP_DETAILS[activeChip].flash}</div>
              <div><b>RAM:</b> {CHIP_DETAILS[activeChip].ram}</div>
            </div>
          </div>

          <div style={styles.chipFeaturesList}>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>
              HARDWARE PERIPHERALS &amp; DRIVER COMPATIBILITY:
            </div>
            <div style={styles.featureTagsGrid}>
              {CHIP_DETAILS[activeChip].features.map((feat, idx) => (
                <div key={idx} style={styles.featureTag}>
                  <CheckCircle2 size={12} color="#00f0ff" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. BOTTOM CALL TO ACTION BANNER */}
      <section id="ecosystem" style={styles.ctaBannerSection}>
        <div style={styles.ctaBannerCard}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '600px' }}>
            <h2 style={styles.ctaBannerTitle}>Ready to write, compile, and flash embedded silicon?</h2>
            <p style={styles.ctaBannerDesc}>
              No GCC installation, no USB driver hell. Open EmbedXLab, select your target microcontroller, and write bare-metal C++ right in your browser.
            </p>
          </div>

          <div style={styles.ctaBannerActions}>
            <button onClick={onEnterLogin} style={styles.heroPrimaryBtn}>
              <span>Launch Cloud IDE</span>
              <ArrowRight size={15} style={{ marginLeft: 6 }} />
            </button>
            <button onClick={onQuickDemo} style={styles.heroSecondaryBtn}>
              <Sparkles size={15} color="#e3b341" style={{ marginRight: 6 }} />
              <span>Instant Demo</span>
            </button>
          </div>
        </div>
      </section>

      {/* 7. COMPLIANCE & LEGAL FOOTER */}
      <footer style={styles.footerSection}>
        <div style={styles.footerTop}>
          <div style={styles.footerBrandCol}>
            <div style={styles.navBrand}>
              <div style={styles.logoBadge}>
                <Cpu size={18} color="#00f0ff" />
              </div>
              <div style={styles.brandTitle}>
                EmbedX<span style={{ color: '#00f0ff' }}>Lab</span>
              </div>
            </div>
            <p style={styles.footerTagline}>
              Professional cloud-native IDE for ARM Cortex-M, RISC-V, and modern Mbed CE embedded firmware engineering.
            </p>
          </div>

          <div style={styles.footerLinksCol}>
            <div style={styles.footerColTitle}>LEGAL &amp; COMPLIANCE</div>
            <button onClick={() => onOpenLegal('terms')} style={styles.footerLegalBtn}>
              Terms of Use
            </button>
            <button onClick={() => onOpenLegal('privacy')} style={styles.footerLegalBtn}>
              Privacy Policy
            </button>
            <button onClick={() => onOpenLegal('acceptable-use')} style={styles.footerLegalBtn}>
              Acceptable Use Policy
            </button>
            <button onClick={() => onOpenLegal('cookies')} style={styles.footerLegalBtn}>
              Cookie Policy
            </button>
          </div>

          <div style={styles.footerLinksCol}>
            <div style={styles.footerColTitle}>DEVELOPMENT &amp; TOOLS</div>
            <span style={styles.footerStaticText}>GNU ARM Toolchain 14.2.1</span>
            <span style={styles.footerStaticText}>Mbed OS Community Edition</span>
            <span style={styles.footerStaticText}>PyOCD &amp; GDB Debugger</span>
            <span style={styles.footerStaticText}>Chrome WebSerial Flasher</span>
          </div>
        </div>

        <div style={styles.footerBottomBar}>
          <div>Copyright &copy; 2026 Naina Sharma / ChipCraftLab. All rights reserved.</div>
          <div style={{ display: 'flex', gap: '16px' }}>
            <span>DPDP Act 2023 &amp; GDPR Compliant</span>
            <span>•</span>
            <span>Version 1.3.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    minHeight: '100vh',
    width: '100%',
    maxWidth: '100vw',
    backgroundColor: '#070a10',
    color: '#f0f6fc',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Inter", sans-serif',
    position: 'relative',
    overflowX: 'hidden',
    overflowY: 'auto',
    scrollBehavior: 'smooth'
  },
  cyberGridOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundImage: `
      linear-gradient(rgba(0, 240, 255, 0.03) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0, 240, 255, 0.03) 1px, transparent 1px)
    `,
    backgroundSize: '40px 40px',
    pointerEvents: 'none',
    zIndex: 1
  },
  glowTopLeft: {
    position: 'absolute',
    top: '-10%',
    left: '15%',
    width: '45vw',
    height: '45vw',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(0, 240, 255, 0.12) 0%, rgba(7, 10, 16, 0) 70%)',
    pointerEvents: 'none',
    zIndex: 1
  },
  glowBottomRight: {
    position: 'absolute',
    bottom: '10%',
    right: '10%',
    width: '40vw',
    height: '40vw',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(168, 85, 247, 0.10) 0%, rgba(7, 10, 16, 0) 70%)',
    pointerEvents: 'none',
    zIndex: 1
  },
  glowCenter: {
    position: 'absolute',
    top: '35%',
    left: '30%',
    width: '35vw',
    height: '35vw',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(45, 164, 78, 0.08) 0%, rgba(7, 10, 16, 0) 70%)',
    pointerEvents: 'none',
    zIndex: 1
  },
  navBar: {
    height: '70px',
    padding: '0 40px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
    backgroundColor: 'rgba(7, 10, 16, 0.85)',
    backdropFilter: 'blur(12px)',
    position: 'sticky',
    top: 0,
    zIndex: 100
  },
  navBrand: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },
  logoBadge: {
    width: '38px',
    height: '38px',
    borderRadius: '10px',
    backgroundColor: 'rgba(0, 240, 255, 0.12)',
    border: '1px solid rgba(0, 240, 255, 0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 0 16px rgba(0, 240, 255, 0.2)'
  },
  brandTitle: {
    fontSize: '18px',
    fontWeight: 800,
    letterSpacing: '-0.3px',
    color: '#ffffff'
  },
  brandSub: {
    fontSize: '9.5px',
    color: 'var(--text-secondary, #8b949e)',
    letterSpacing: '0.8px',
    fontWeight: 600
  },
  navLinks: {
    display: 'flex',
    alignItems: 'center',
    gap: '24px'
  },
  navLink: {
    color: 'var(--text-secondary, #8b949e)',
    textDecoration: 'none',
    fontSize: '13px',
    fontWeight: 500,
    transition: 'color 0.15s ease'
  },
  navButtonText: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary, #8b949e)',
    fontSize: '13px',
    fontWeight: 500,
    cursor: 'pointer',
    padding: 0
  },
  navActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },
  demoPillBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'rgba(227, 179, 65, 0.12)',
    border: '1px solid rgba(227, 179, 65, 0.35)',
    borderRadius: '20px',
    color: '#e3b341',
    fontSize: '11.5px',
    fontWeight: 600,
    padding: '5px 12px',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  signInBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'transparent',
    border: '1px solid rgba(255, 255, 255, 0.15)',
    borderRadius: '6px',
    color: '#f0f6fc',
    fontSize: '12.5px',
    fontWeight: 600,
    padding: '6px 14px',
    cursor: 'pointer'
  },
  launchCtaBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#00f0ff',
    border: 'none',
    borderRadius: '6px',
    color: '#070a10',
    fontSize: '12.5px',
    fontWeight: 700,
    padding: '7px 16px',
    cursor: 'pointer',
    boxShadow: '0 0 20px rgba(0, 240, 255, 0.35)',
    transition: 'transform 0.15s ease'
  },
  heroSection: {
    position: 'relative',
    zIndex: 2,
    padding: '60px 40px 40px 40px',
    maxWidth: '1280px',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center'
  },
  heroPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: 'rgba(0, 240, 255, 0.08)',
    border: '1px solid rgba(0, 240, 255, 0.25)',
    padding: '5px 14px',
    borderRadius: '20px',
    fontSize: '11px',
    fontWeight: 700,
    color: '#00f0ff',
    letterSpacing: '0.6px',
    marginBottom: '24px'
  },
  pulseDot: {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    backgroundColor: '#00f0ff',
    boxShadow: '0 0 8px #00f0ff'
  },
  heroTitle: {
    fontSize: '52px',
    lineHeight: '1.15',
    fontWeight: 900,
    letterSpacing: '-1.5px',
    margin: '0 0 20px 0',
    color: '#ffffff'
  },
  gradientText: {
    background: 'linear-gradient(90deg, #00f0ff 0%, #38bdf8 40%, #a855f7 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent'
  },
  heroDesc: {
    fontSize: '16px',
    lineHeight: '1.65',
    color: '#8b949e',
    maxWidth: '780px',
    margin: '0 0 32px 0'
  },
  heroCtaGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginBottom: '50px'
  },
  heroPrimaryBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#00f0ff',
    border: 'none',
    borderRadius: '8px',
    color: '#070a10',
    fontSize: '14px',
    fontWeight: 700,
    padding: '12px 24px',
    cursor: 'pointer',
    boxShadow: '0 0 24px rgba(0, 240, 255, 0.4)'
  },
  heroSecondaryBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    borderRadius: '8px',
    color: '#f0f6fc',
    fontSize: '14px',
    fontWeight: 600,
    padding: '12px 22px',
    cursor: 'pointer'
  },
  heroGhostBtn: {
    display: 'flex',
    alignItems: 'center',
    color: '#8b949e',
    fontSize: '13.5px',
    fontWeight: 500,
    padding: '12px 16px',
    textDecoration: 'none'
  },
  metricsRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '16px',
    width: '100%',
    maxWidth: '960px',
    marginBottom: '40px'
  },
  metricCard: {
    backgroundColor: 'rgba(22, 27, 34, 0.65)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    borderRadius: '10px',
    padding: '16px',
    textAlign: 'center',
    backdropFilter: 'blur(8px)'
  },
  metricVal: {
    fontSize: '24px',
    fontWeight: 800,
    color: '#00f0ff',
    marginBottom: '4px'
  },
  metricLabel: {
    fontSize: '11px',
    color: '#8b949e',
    fontWeight: 500
  },
  mockupContainer: {
    width: '100%',
    maxWidth: '1120px',
    backgroundColor: '#0d1117',
    border: '1px solid rgba(0, 240, 255, 0.25)',
    borderRadius: '12px',
    boxShadow: '0 24px 80px rgba(0, 0, 0, 0.8), 0 0 35px rgba(0, 240, 255, 0.12)',
    overflow: 'hidden',
    textAlign: 'left'
  },
  mockupHeader: {
    height: '38px',
    backgroundColor: '#161b22',
    borderBottom: '1px solid #21262d',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 16px'
  },
  mockupDots: {
    display: 'flex',
    gap: '6px'
  },
  dot: {
    width: '10px',
    height: '10px',
    borderRadius: '50%'
  },
  mockupTitle: {
    fontSize: '11.5px',
    color: '#8b949e',
    fontFamily: 'monospace'
  },
  mockupBadge: {
    fontSize: '9.5px',
    fontWeight: 700,
    color: '#2da44e',
    backgroundColor: 'rgba(45, 164, 78, 0.15)',
    border: '1px solid rgba(45, 164, 78, 0.3)',
    borderRadius: '4px',
    padding: '1px 6px'
  },
  mockupBody: {
    display: 'grid',
    gridTemplateColumns: '1.4fr 1fr',
    minHeight: '340px'
  },
  mockEditor: {
    borderRight: '1px solid #21262d',
    backgroundColor: '#0d1117',
    display: 'flex',
    flexDirection: 'column'
  },
  mockTabs: {
    display: 'flex',
    backgroundColor: '#161b22',
    borderBottom: '1px solid #21262d'
  },
  mockTabActive: {
    padding: '7px 14px',
    fontSize: '11.5px',
    fontWeight: 600,
    color: '#00f0ff',
    backgroundColor: '#0d1117',
    borderRight: '1px solid #21262d',
    borderTop: '2px solid #00f0ff'
  },
  mockTab: {
    padding: '7px 14px',
    fontSize: '11.5px',
    color: '#8b949e',
    borderRight: '1px solid #21262d'
  },
  codeSnippet: {
    margin: 0,
    padding: '16px',
    fontSize: '11.5px',
    fontFamily: 'Consolas, "JetBrains Mono", monospace',
    lineHeight: '1.5',
    color: '#c9d1d9',
    overflowX: 'auto',
    flex: 1
  },
  mockRight: {
    backgroundColor: '#090d13',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    padding: '12px'
  },
  mockPanelBox: {
    backgroundColor: '#161b22',
    border: '1px solid #21262d',
    borderRadius: '6px',
    padding: '10px'
  },
  mockPanelHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '10px',
    fontWeight: 700,
    color: '#8b949e',
    letterSpacing: '0.5px',
    marginBottom: '8px'
  },
  plotterPreview: {
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '4px',
    padding: '8px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  plotterLegend: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '9.5px',
    fontFamily: 'monospace'
  },
  svdMockContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  svdRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '10.5px',
    padding: '3px 6px',
    backgroundColor: '#0d1117',
    borderRadius: '3px'
  },
  sectionWrapper: {
    position: 'relative',
    zIndex: 2,
    padding: '80px 40px',
    maxWidth: '1280px',
    margin: '0 auto'
  },
  sectionHeader: {
    textAlign: 'center',
    marginBottom: '48px'
  },
  sectionPill: {
    display: 'inline-block',
    fontSize: '10.5px',
    fontWeight: 700,
    letterSpacing: '0.8px',
    color: '#00f0ff',
    marginBottom: '8px'
  },
  sectionTitle: {
    fontSize: '34px',
    fontWeight: 800,
    color: '#ffffff',
    letterSpacing: '-0.8px',
    margin: '0 0 12px 0'
  },
  sectionDesc: {
    fontSize: '14.5px',
    color: '#8b949e',
    maxWidth: '620px',
    margin: '0 auto',
    lineHeight: '1.6'
  },
  featuresGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '20px'
  },
  featureCard: {
    backgroundColor: 'rgba(22, 27, 34, 0.65)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    borderRadius: '12px',
    padding: '24px',
    backdropFilter: 'blur(8px)',
    transition: 'transform 0.2s ease, borderColor 0.2s ease'
  },
  featureIcon: {
    width: '44px',
    height: '44px',
    borderRadius: '10px',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    border: '1px solid',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '16px'
  },
  featureTitle: {
    fontSize: '16px',
    fontWeight: 700,
    color: '#ffffff',
    margin: '0 0 8px 0'
  },
  featureText: {
    fontSize: '12.5px',
    lineHeight: '1.6',
    color: '#8b949e',
    margin: 0
  },
  chipTabRow: {
    display: 'flex',
    justifyContent: 'center',
    gap: '10px',
    marginBottom: '24px',
    flexWrap: 'wrap'
  },
  chipTabBtn: {
    padding: '8px 18px',
    borderRadius: '8px',
    border: '1px solid',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  chipCard: {
    maxWidth: '800px',
    margin: '0 auto',
    backgroundColor: 'rgba(22, 27, 34, 0.75)',
    border: '1px solid rgba(0, 240, 255, 0.25)',
    borderRadius: '14px',
    padding: '28px',
    backdropFilter: 'blur(8px)'
  },
  chipHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
    paddingBottom: '16px',
    marginBottom: '20px'
  },
  chipVendorBadge: {
    fontSize: '10px',
    fontWeight: 700,
    color: '#00f0ff',
    letterSpacing: '0.6px',
    marginBottom: '4px'
  },
  chipName: {
    fontSize: '20px',
    fontWeight: 700,
    color: '#ffffff',
    margin: 0
  },
  chipArch: {
    fontSize: '12.5px',
    color: '#8b949e',
    marginTop: '2px'
  },
  chipSpecsBadge: {
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '6px',
    padding: '8px 14px',
    fontSize: '11.5px',
    color: '#7ee787',
    fontFamily: 'monospace',
    lineHeight: '1.5'
  },
  chipFeaturesList: {
    display: 'flex',
    flexDirection: 'column'
  },
  featureTagsGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px'
  },
  featureTag: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '11.5px',
    color: '#c9d1d9',
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '6px',
    padding: '5px 10px'
  },
  ctaBannerSection: {
    position: 'relative',
    zIndex: 2,
    padding: '40px',
    maxWidth: '1280px',
    margin: '0 auto'
  },
  ctaBannerCard: {
    background: 'linear-gradient(135deg, rgba(22, 27, 34, 0.95) 0%, rgba(13, 17, 23, 0.95) 100%)',
    border: '1px solid rgba(0, 240, 255, 0.35)',
    borderRadius: '16px',
    padding: '36px 44px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '24px',
    boxShadow: '0 16px 50px rgba(0, 240, 255, 0.12)'
  },
  ctaBannerTitle: {
    fontSize: '24px',
    fontWeight: 800,
    color: '#ffffff',
    margin: 0
  },
  ctaBannerDesc: {
    fontSize: '13.5px',
    color: '#8b949e',
    margin: 0,
    lineHeight: '1.55'
  },
  ctaBannerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    flexShrink: 0
  },
  footerSection: {
    position: 'relative',
    zIndex: 2,
    borderTop: '1px solid rgba(255, 255, 255, 0.08)',
    backgroundColor: '#05070c',
    padding: '48px 40px 24px 40px'
  },
  footerTop: {
    maxWidth: '1200px',
    margin: '0 auto',
    display: 'grid',
    gridTemplateColumns: '1.6fr 1fr 1fr',
    gap: '40px',
    paddingBottom: '36px',
    borderBottom: '1px solid rgba(255, 255, 255, 0.06)'
  },
  footerBrandCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  footerTagline: {
    fontSize: '12.5px',
    color: '#8b949e',
    lineHeight: '1.6',
    maxWidth: '360px',
    margin: 0
  },
  footerLinksCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  footerColTitle: {
    fontSize: '11px',
    fontWeight: 700,
    color: '#f0f6fc',
    letterSpacing: '0.8px',
    marginBottom: '4px'
  },
  footerLegalBtn: {
    background: 'none',
    border: 'none',
    color: '#8b949e',
    fontSize: '12px',
    textAlign: 'left',
    padding: 0,
    cursor: 'pointer',
    transition: 'color 0.15s ease'
  },
  footerStaticText: {
    fontSize: '12px',
    color: '#8b949e'
  },
  footerBottomBar: {
    maxWidth: '1200px',
    margin: '20px auto 0 auto',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    fontSize: '11.5px',
    color: '#8b949e'
  }
};
