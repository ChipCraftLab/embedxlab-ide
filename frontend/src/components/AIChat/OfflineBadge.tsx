import React from 'react';
import { Zap, ShieldCheck, Cpu } from 'lucide-react';

interface OfflineBadgeProps {
  activeTarget?: string;
  source?: string;
  isCompact?: boolean;
}

export const OfflineBadge: React.FC<OfflineBadgeProps> = ({
  activeTarget,
  source,
  isCompact = false
}) => {
  if (isCompact) {
    return (
      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        backgroundColor: 'rgba(56, 139, 253, 0.12)',
        border: '1px solid rgba(56, 139, 253, 0.3)',
        borderRadius: '4px',
        padding: '1px 6px',
        fontSize: '10px',
        color: '#58a6ff',
        fontWeight: 600
      }}>
        <Zap size={11} color="#e3b341" fill="#e3b341" />
        <span>0 Tokens · Offline KB</span>
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: 'rgba(56, 139, 253, 0.08)',
      border: '1px solid rgba(56, 139, 253, 0.25)',
      borderRadius: '6px',
      padding: '6px 10px',
      margin: '6px 0 10px 0',
      fontSize: '11px',
      color: '#c9d1d9'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <div style={{
          backgroundColor: 'rgba(210, 153, 34, 0.2)',
          border: '1px solid rgba(210, 153, 34, 0.4)',
          borderRadius: '4px',
          padding: '3px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <Zap size={13} color="#e3b341" fill="#e3b341" />
        </div>
        <div>
          <div style={{ fontWeight: 600, color: '#f0f6fc', display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span>Offline Embedded Expert</span>
            <span style={{
              fontSize: '9.5px',
              backgroundColor: 'rgba(46, 160, 67, 0.2)',
              color: '#3fb950',
              border: '1px solid rgba(46, 160, 67, 0.3)',
              borderRadius: '3px',
              padding: '0 4px'
            }}>Active</span>
          </div>
          <div style={{ fontSize: '10px', color: '#8b949e' }}>
            {source || `Zero-Token Deterministic KB · ${activeTarget || 'STM32 / NXP / RP2040'}`}
          </div>
        </div>
      </div>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
        fontSize: '10px',
        color: '#7ee787'
      }}>
        <ShieldCheck size={12} color="#7ee787" />
        <span>No API Key Required</span>
      </div>
    </div>
  );
};
