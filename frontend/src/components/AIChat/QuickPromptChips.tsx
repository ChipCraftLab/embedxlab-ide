import React from 'react';
import { Wrench, HelpCircle, Zap, Cpu, Clock, Sparkles } from 'lucide-react';

interface QuickPromptChipsProps {
  hasErrors?: boolean;
  hasSelection?: boolean;
  onSelectPrompt: (promptText: string) => void;
}

export const QuickPromptChips: React.FC<QuickPromptChipsProps> = ({
  hasErrors = false,
  hasSelection = false,
  onSelectPrompt
}) => {
  const chips = [
    ...(hasErrors
      ? [
          {
            label: 'Fix Build Error',
            icon: Wrench,
            color: '#f85149',
            prompt: 'Please analyze the active compiler error diagnostics, explain the root cause, and provide the fixed code block.'
          }
        ]
      : []),
    ...(hasSelection
      ? [
          {
            label: 'Explain Selected Code',
            icon: HelpCircle,
            color: '#58a6ff',
            prompt: 'Please explain how the selected code block works, including register accesses and timing characteristics.'
          },
          {
            label: 'Optimize Selection',
            icon: Zap,
            color: '#d29922',
            prompt: 'Optimize the selected code for memory efficiency, execution speed, and minimal latency.'
          }
        ]
      : [
          {
            label: 'Explain Code',
            icon: HelpCircle,
            color: '#58a6ff',
            prompt: 'Explain the architecture, peripheral setup, and main loop of this active file.'
          }
        ]),
    {
      label: 'MCU Clock & PLL',
      icon: Clock,
      color: '#7ee787',
      prompt: 'Show the clock tree architecture, PLL multiplier formulas, and maximum bus frequencies for my active MCU target.'
    },
    {
      label: 'Pinout & Alt Funcs',
      icon: Cpu,
      color: '#58a6ff',
      prompt: 'What are the pin multiplexing alternate functions, default pull states, and timer mappings for the user LEDs and UART pins on this board?'
    },
    {
      label: 'Bare-Metal Driver',
      icon: Cpu,
      color: '#bc8cff',
      prompt: 'Generate a bare-metal CMSIS peripheral driver (with clock gating, GPIO pin mode, and interrupt setup) for my active MCU target.'
    },
    {
      label: 'Linker & SysTick Fix',
      icon: Wrench,
      color: '#d29922',
      prompt: 'Diagnose common embedded linker issues (extern "C" SysTick_Handler, HardFault_Handler, float-abi mismatch, and Flash overflow).'
    }
  ];

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <Sparkles size={11} color="var(--color-accent, #58a6ff)" />
        <span>Quick Prompts</span>
      </div>
      <div style={styles.chipsRow}>
        {chips.map((chip, idx) => {
          const Icon = chip.icon;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectPrompt(chip.prompt)}
              style={styles.chipBtn}
            >
              <Icon size={12} style={{ marginRight: 4, flexShrink: 0 }} color={chip.color} />
              <span>{chip.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    padding: '6px 8px',
    backgroundColor: 'var(--bg-app, #0d1117)',
    borderTop: '1px solid var(--border-subtle, #21262d)',
    userSelect: 'none'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '10.5px',
    fontWeight: 600,
    color: 'var(--text-secondary, #8b949e)',
    textTransform: 'uppercase',
    letterSpacing: '0.4px'
  },
  chipsRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '5px'
  },
  chipBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    backgroundColor: 'var(--bg-surface, #161b22)',
    border: '1px solid var(--border-color, #30363d)',
    borderRadius: '12px',
    color: 'var(--text-primary, #c9d1d9)',
    fontSize: '11px',
    padding: '3px 9px',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    whiteSpace: 'nowrap'
  }
};
