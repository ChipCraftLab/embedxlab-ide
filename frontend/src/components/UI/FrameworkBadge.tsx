import React from 'react';
import { Layers, Zap, Terminal, FileCode, Cpu, Box, Code } from 'lucide-react';
import { FrameworkType } from '../../types';

interface FrameworkBadgeProps {
  framework: FrameworkType;
  isSelected?: boolean;
  isAvailable?: boolean;
  onClick?: () => void;
  showDescription?: boolean;
}

export const FrameworkBadge: React.FC<FrameworkBadgeProps> = ({
  framework,
  isSelected = false,
  isAvailable = true,
  onClick,
  showDescription = true
}) => {
  const getFrameworkMeta = (f: FrameworkType) => {
    switch (f) {
      case 'arduino':
        return {
          title: 'Arduino Core (C++)',
          subtitle: 'setup() & loop() paradigm with full standard Arduino & ESP library ecosystem',
          icon: Zap,
          color: '#3fb950',
          border: '#238636',
          bg: 'rgba(63, 185, 80, 0.18)',
          glow: 'rgba(63, 185, 80, 0.4)'
        };
      case 'mbed':
        return {
          title: 'Mbed-CE / Mbed OS (C++)',
          subtitle: 'Modern Object-Oriented RTOS with Drivers, EventQueue & Native Multithreading',
          icon: Code,
          color: '#58a6ff',
          border: '#1f6feb',
          bg: 'rgba(88, 166, 255, 0.18)',
          glow: 'rgba(88, 166, 255, 0.4)'
        };
      case 'esp-idf':
        return {
          title: 'ESP-IDF FreeRTOS (C)',
          subtitle: 'Native Espressif FreeRTOS dual-core SMP multitasking engine with low-level ESP HAL',
          icon: Layers,
          color: '#ff6b6b',
          border: '#da3633',
          bg: 'rgba(248, 81, 73, 0.18)',
          glow: 'rgba(255, 107, 107, 0.4)'
        };
      case 'cmsis':
      case 'baremetal':
        return {
          title: 'CMSIS Bare-Metal (C)',
          subtitle: 'Direct hardware register control (RCC, GPIO, NVIC) with zero runtime overhead',
          icon: Terminal,
          color: '#f0883e',
          border: '#bd561d',
          bg: 'rgba(240, 136, 62, 0.18)',
          glow: 'rgba(240, 136, 62, 0.4)'
        };
      case 'hal':
        return {
          title: 'Vendor HAL Drivers (C)',
          subtitle: 'Official STM32Cube / MCUXpresso hardware abstraction library',
          icon: Cpu,
          color: '#d2a8ff',
          border: '#8957e5',
          bg: 'rgba(188, 140, 255, 0.18)',
          glow: 'rgba(210, 168, 255, 0.4)'
        };
      case 'micropython':
        return {
          title: 'MicroPython (Python 3)',
          subtitle: 'Interactive live REPL runtime with machine.Pin and network socket APIs',
          icon: FileCode,
          color: '#2ea043',
          border: '#238636',
          bg: 'rgba(46, 160, 67, 0.18)',
          glow: 'rgba(46, 160, 67, 0.4)'
        };
      default:
        return {
          title: framework,
          subtitle: 'Embedded framework',
          icon: Box,
          color: '#c9d1d9',
          border: '#484f58',
          bg: 'rgba(201, 209, 217, 0.1)',
          glow: 'rgba(201, 209, 217, 0.2)'
        };
    }
  };

  const meta = getFrameworkMeta(framework);
  const Icon = meta.icon;

  return (
    <div
      onClick={isAvailable ? onClick : undefined}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 16px',
        borderRadius: 8,
        backgroundColor: isSelected ? meta.bg : isAvailable ? '#161b22' : 'rgba(22, 27, 34, 0.5)',
        border: `2px solid ${isSelected ? meta.color : isAvailable ? '#30363d' : '#21262d'}`,
        cursor: isAvailable ? 'pointer' : 'not-allowed',
        opacity: isAvailable ? 1 : 0.4,
        transition: 'all 0.18s ease',
        userSelect: 'none',
        boxShadow: isSelected ? `0 0 0 1px ${meta.color}, 0 4px 14px ${meta.glow}` : 'none'
      }}
      onMouseEnter={(e) => {
        if (isAvailable && !isSelected) {
          e.currentTarget.style.borderColor = meta.color;
          e.currentTarget.style.backgroundColor = '#1f242c';
        }
      }}
      onMouseLeave={(e) => {
        if (isAvailable && !isSelected) {
          e.currentTarget.style.borderColor = '#30363d';
          e.currentTarget.style.backgroundColor = '#161b22';
        }
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 8,
            backgroundColor: meta.bg,
            border: `1.5px solid ${meta.color}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: `0 0 8px ${meta.glow}`
          }}
        >
          <Icon size={18} color={meta.color} strokeWidth={2.5} />
        </div>

        <div>
          <div style={{ color: '#ffffff', fontSize: 13.5, fontWeight: 700 }}>
            {meta.title}
          </div>
          {showDescription && (
            <div style={{ color: '#c9d1d9', fontSize: 12, marginTop: 2, lineHeight: 1.35, fontWeight: 500 }}>
              {meta.subtitle}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {!isAvailable ? (
          <span style={{ fontSize: 11, color: '#ff6b6b', fontWeight: 700, padding: '3px 8px', borderRadius: 6, background: 'rgba(248, 81, 73, 0.2)', border: '1px solid #da3633' }}>
            Unsupported
          </span>
        ) : isSelected ? (
          <span style={{ fontSize: 11.5, color: '#ffffff', fontWeight: 800, padding: '3px 10px', borderRadius: 14, background: meta.color, border: `1.5px solid ${meta.color}`, boxShadow: `0 0 10px ${meta.glow}` }}>
            ✓ ACTIVE
          </span>
        ) : null}
      </div>
    </div>
  );
};
