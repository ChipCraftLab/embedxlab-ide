import React from 'react';
import { Cpu, Zap, Check, HardDrive, Clock, Activity } from 'lucide-react';
import { MbedTarget } from '../../types';

interface BoardSelectCardProps {
  target: MbedTarget;
  isSelected: boolean;
  onSelect: (targetId: string) => void;
  specs?: {
    mcu?: string;
    core?: string;
    clockSpeedMhz?: number;
    flashSizeKb?: number;
    ramSizeKb?: number;
  };
}

export const BoardSelectCard: React.FC<BoardSelectCardProps> = ({
  target,
  isSelected,
  onSelect,
  specs
}) => {
  const getVendorTheme = (vendor: string) => {
    const v = vendor.toLowerCase();
    if (v.includes('stmicro') || v.includes('stm32')) {
      return { bg: 'rgba(14, 165, 233, 0.2)', border: '#0284c7', badge: '#38bdf8', glow: 'rgba(56, 189, 248, 0.3)' };
    }
    if (v.includes('espressif') || v.includes('esp')) {
      return { bg: 'rgba(239, 68, 68, 0.2)', border: '#dc2626', badge: '#ff6b6b', glow: 'rgba(255, 107, 107, 0.3)' };
    }
    if (v.includes('arduino')) {
      return { bg: 'rgba(20, 184, 166, 0.2)', border: '#0d9488', badge: '#2dd4bf', glow: 'rgba(45, 212, 191, 0.3)' };
    }
    if (v.includes('nxp') || v.includes('freescale')) {
      return { bg: 'rgba(245, 158, 11, 0.2)', border: '#d97706', badge: '#fbbf24', glow: 'rgba(251, 191, 36, 0.3)' };
    }
    if (v.includes('raspberry') || v.includes('rp2040')) {
      return { bg: 'rgba(236, 72, 153, 0.2)', border: '#db2777', badge: '#f472b6', glow: 'rgba(244, 114, 182, 0.3)' };
    }
    if (v.includes('nordic')) {
      return { bg: 'rgba(6, 182, 212, 0.2)', border: '#0891b2', badge: '#67e8f9', glow: 'rgba(103, 232, 249, 0.3)' };
    }
    return { bg: 'rgba(99, 102, 241, 0.2)', border: '#4f46e5', badge: '#818cf8', glow: 'rgba(129, 140, 248, 0.3)' };
  };

  const theme = getVendorTheme(target.vendor);

  return (
    <div
      onClick={() => onSelect(target.id)}
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '14px 16px',
        backgroundColor: isSelected ? 'rgba(31, 111, 235, 0.25)' : '#161b22',
        border: `2px solid ${isSelected ? '#58a6ff' : '#30363d'}`,
        borderRadius: 8,
        cursor: 'pointer',
        transition: 'all 0.18s cubic-bezier(0.4, 0, 0.2, 1)',
        boxShadow: isSelected ? '0 0 0 1px #58a6ff, 0 4px 16px rgba(88, 166, 255, 0.35)' : 'none'
      }}
      onMouseEnter={(e) => {
        if (!isSelected) {
          e.currentTarget.style.borderColor = '#8b949e';
          e.currentTarget.style.backgroundColor = '#1f242c';
        }
      }}
      onMouseLeave={(e) => {
        if (!isSelected) {
          e.currentTarget.style.borderColor = '#30363d';
          e.currentTarget.style.backgroundColor = '#161b22';
        }
      }}
    >
      {/* Top Row: Vendor Badge + Selection Check */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <span
          style={{
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: '0.5px',
            textTransform: 'uppercase',
            padding: '3px 10px',
            borderRadius: 14,
            backgroundColor: theme.bg,
            color: theme.badge,
            border: `1.5px solid ${theme.border}`,
            boxShadow: `0 0 8px ${theme.glow}`
          }}
        >
          {target.vendor}
        </span>

        {isSelected ? (
          <div
            style={{
              width: 22,
              height: 22,
              borderRadius: '50%',
              backgroundColor: '#1f6feb',
              border: '1.5px solid #ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 0 10px rgba(88, 166, 255, 0.8)'
            }}
          >
            <Check size={13} color="#ffffff" strokeWidth={3.5} />
          </div>
        ) : (
          <div
            style={{
              width: 18,
              height: 18,
              borderRadius: '50%',
              border: '1.5px solid #484f58'
            }}
          />
        )}
      </div>

      {/* Center: Board Name & Architecture Details */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ color: '#ffffff', fontSize: 14, fontWeight: 700, marginBottom: 4, letterSpacing: '0.2px' }}>
          {target.name}
        </div>
        <div style={{ color: '#c9d1d9', fontSize: 12, lineHeight: 1.45, fontWeight: 500 }}>
          {target.mcu}
        </div>
      </div>

      {/* Bottom Specs Micro-Bar */}
      {specs && (
        <div
          style={{
            display: 'flex',
            gap: 12,
            paddingTop: 10,
            borderTop: '1px solid #30363d',
            fontSize: 11.5,
            fontWeight: 600,
            color: '#e6edf3'
          }}
        >
          {specs.clockSpeedMhz && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Clock size={12} color="#58a6ff" /> {specs.clockSpeedMhz} MHz
            </span>
          )}
          {specs.flashSizeKb && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <HardDrive size={12} color="#3fb950" /> {specs.flashSizeKb} KB Flash
            </span>
          )}
          {specs.ramSizeKb && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Activity size={12} color="#f0883e" /> {specs.ramSizeKb} KB RAM
            </span>
          )}
        </div>
      )}
    </div>
  );
};
