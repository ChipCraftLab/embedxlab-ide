import React from 'react';
import { 
  Folder, Cpu, BookOpen, GitBranch, Settings, Sparkles, Terminal, Search
} from 'lucide-react';
import { useFeatureFlags } from '../../contexts/FeatureFlagContext';

export type ActivityTab = 'explorer' | 'search' | 'boards' | 'libraries' | 'git';

interface ActivityBarProps {
  activeTab: ActivityTab;
  onSelectTab: (tab: ActivityTab) => void;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  onOpenProjectSettings?: () => void;
  installedLibsCount?: number;
}

export const ActivityBar: React.FC<ActivityBarProps> = ({
  activeTab,
  onSelectTab,
  isSidebarOpen,
  onToggleSidebar,
  onOpenProjectSettings,
  installedLibsCount = 0
}) => {
  const { isFeatureEnabled } = useFeatureFlags();

  const handleTabClick = (tab: ActivityTab) => {
    if (activeTab === tab && isSidebarOpen) {
      onToggleSidebar();
    } else {
      onSelectTab(tab);
      if (!isSidebarOpen) {
        onToggleSidebar();
      }
    }
  };

  return (
    <div style={styles.activityBar}>
      {/* Top Main Navigation Tabs */}
      <div style={styles.topSection}>
        {/* Explorer */}
        <button
          onClick={() => handleTabClick('explorer')}
          title="Project File Explorer (Ctrl+Shift+E)"
          style={{
            ...styles.tabBtn,
            color: activeTab === 'explorer' && isSidebarOpen ? 'var(--color-accent)' : 'var(--text-secondary)',
            borderLeftColor: activeTab === 'explorer' && isSidebarOpen ? 'var(--color-accent)' : 'transparent'
          }}
        >
          <Folder size={18} />
        </button>

        {/* Search */}
        <button
          onClick={() => handleTabClick('search')}
          title="Global Search (Ctrl+Shift+F)"
          style={{
            ...styles.tabBtn,
            color: activeTab === 'search' && isSidebarOpen ? 'var(--color-accent)' : 'var(--text-secondary)',
            borderLeftColor: activeTab === 'search' && isSidebarOpen ? 'var(--color-accent)' : 'transparent'
          }}
        >
          <Search size={18} />
        </button>

        {/* Board Manager */}
        <button
          onClick={() => handleTabClick('boards')}
          title="Board & Core Manager (Toolchains)"
          style={{
            ...styles.tabBtn,
            color: activeTab === 'boards' && isSidebarOpen ? '#38bdf8' : 'var(--text-secondary)',
            borderLeftColor: activeTab === 'boards' && isSidebarOpen ? '#38bdf8' : 'transparent'
          }}
        >
          <Cpu size={18} />
        </button>

        {/* Library Manager */}
        {isFeatureEnabled('package_manager') && (
          <button
            onClick={() => handleTabClick('libraries')}
            title="Arduino Library Manager (Drivers & Middleware)"
            style={{
              ...styles.tabBtn,
              color: activeTab === 'libraries' && isSidebarOpen ? '#4ade80' : 'var(--text-secondary)',
              borderLeftColor: activeTab === 'libraries' && isSidebarOpen ? '#4ade80' : 'transparent',
              position: 'relative'
            }}
          >
            <BookOpen size={18} />
            {installedLibsCount > 0 && (
              <span style={styles.badge}>{installedLibsCount}</span>
            )}
          </button>
        )}

        {/* Git Version Control */}
        {isFeatureEnabled('git_integration') && (
          <button
            onClick={() => handleTabClick('git')}
            title="Source Control & Git"
            style={{
              ...styles.tabBtn,
              color: activeTab === 'git' && isSidebarOpen ? '#f472b6' : 'var(--text-secondary)',
              borderLeftColor: activeTab === 'git' && isSidebarOpen ? '#f472b6' : 'transparent'
            }}
          >
            <GitBranch size={18} />
          </button>
        )}
      </div>

      {/* Bottom Options / Settings */}
      {onOpenProjectSettings && (
        <div style={styles.bottomSection}>
          <button
            onClick={onOpenProjectSettings}
            title="Project Settings & Hardware Configuration"
            style={{
              ...styles.tabBtn,
              color: 'var(--text-secondary)'
            }}
          >
            <Settings size={18} />
          </button>
        </div>
      )}
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  activityBar: {
    width: '44px',
    backgroundColor: 'var(--bg-surface)',
    borderRight: '1px solid var(--border-color)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '4px 0',
    userSelect: 'none',
    flexShrink: 0
  },
  topSection: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    width: '100%',
    gap: '4px'
  },
  bottomSection: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    width: '100%',
    paddingBottom: '4px'
  },
  tabBtn: {
    width: '100%',
    height: '42px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'none',
    border: 'none',
    borderLeft: '2.5px solid transparent',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    position: 'relative'
  },
  badge: {
    position: 'absolute',
    top: '6px',
    right: '6px',
    backgroundColor: '#238636',
    color: '#ffffff',
    fontSize: '9px',
    fontWeight: 700,
    borderRadius: '8px',
    padding: '1px 4px',
    lineHeight: '1'
  }
};
