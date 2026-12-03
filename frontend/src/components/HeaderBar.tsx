import React, { useState, useRef, useEffect } from 'react';
import { 
  Play, Download, Plus, Cpu, Settings, Cpu as BoardIcon, 
  CheckCircle2, AlertCircle, Loader2, Zap, Radio, 
  FileText, FolderPlus, Save, Undo, Redo, 
  Search, Code, Layout, HelpCircle, ChevronDown, 
  FilePlus, Trash2, ChevronRight, BookOpen, Folder, FileCode,
  User, LogIn, LogOut, Keyboard, Info, Bug, Package,
  Palette, Github, GitBranch, XCircle, FolderMinus, Home,
  Sparkles, Bot, Layers, FolderOpen, Check, X, ShieldCheck, Crown
} from 'lucide-react';
import { BuildJob, MbedTarget, ProjectMetadata } from '../types';
import { MBED_EXAMPLES, MbedExample } from '../examples';
import { useFeatureFlags } from '../contexts/FeatureFlagContext';

interface HeaderBarProps {
  projects: ProjectMetadata[];
  activeProject: ProjectMetadata | null;
  targets: MbedTarget[];
  activeTarget: string;
  buildType: 'Develop' | 'Debug' | 'Release';
  activeJob: BuildJob | null;
  isFlashing?: boolean;
  isDebugging?: boolean;
  connectedBoard?: { connected: boolean; drive?: string; boardName?: string; comPort?: string } | null;
  activeFilePath?: string | null;
  onSelectProject: (id: string) => void;
  onCloseProject?: () => void;
  onDeleteProject?: () => void;
  onDeleteSpecificProject?: (project: ProjectMetadata) => void;
  onOpenProjectBrowser?: () => void;
  onNewProject: () => void;
  onNewFile: () => void;
  onNewFolder: () => void;
  onSaveFile: () => void;
  onSaveAsFile?: () => void;
  onDeleteActiveFile?: () => void;
  onSelectExample: (example: MbedExample, target?: string, framework?: string) => void;
  onOpenExamplesModal?: () => void;
  onOpenPackageManager?: () => void;
  onOpenThemeModal?: () => void;
  onOpenGitHubModal?: () => void;
  onToggleAIChat?: () => void;
  isAIChatOpen?: boolean;
  onOpenAISettings?: () => void;
  onOpenProjectSettings?: () => void;
  authUser?: { id: string; username: string; name: string; email: string; role: string } | null;
  onOpenAuthModal?: () => void;
  onLogout?: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onFormatCode: () => void;
  onFind: () => void;
  onToggleSidebar: () => void;
  onToggleBottomTab: (tab?: 'build' | 'uart' | 'debug') => void;
  onTargetChange: (targetId: string) => void;
  onBuildTypeChange: (type: 'Develop' | 'Debug' | 'Release') => void;
  onBuild: () => void;
  onFlash?: () => void;
  onWebSerialFlash?: () => void;
  onOpenPartitionTable?: () => void;
  onStartDebug?: () => void;
  onStopDebug?: () => void;
  onOpenHelpModal?: (tab?: 'getting-started' | 'supported-boards' | 'examples' | 'shortcuts' | 'about') => void;
  onOpenAdminPanel?: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  projects,
  activeProject,
  targets,
  activeTarget,
  buildType,
  activeJob,
  isFlashing = false,
  connectedBoard,
  activeFilePath,
  onSelectProject,
  onCloseProject,
  onDeleteProject,
  onDeleteSpecificProject,
  onOpenProjectBrowser,
  onNewProject,
  onNewFile,
  onNewFolder,
  onSaveFile,
  onSaveAsFile,
  onDeleteActiveFile,
  onSelectExample,
  onOpenExamplesModal,
  onOpenPackageManager,
  onOpenThemeModal,
  onOpenGitHubModal,
  authUser,
  onOpenAuthModal,
  onLogout,
  onUndo,
  onRedo,
  onFormatCode,
  onFind,
  onToggleSidebar,
  onToggleBottomTab,
  onTargetChange,
  onBuildTypeChange,
  onBuild,
  onFlash,
  onStartDebug,
  onStopDebug,
  isDebugging = false,
  onToggleAIChat,
  isAIChatOpen = false,
  onOpenAISettings,
  onOpenProjectSettings,
  onOpenPartitionTable,
  onWebSerialFlash,
  onOpenHelpModal,
  onOpenAdminPanel
}) => {
  const { isFeatureEnabled } = useFeatureFlags();
  const isBuilding = activeJob?.status === 'queued' || activeJob?.status === 'building';
  const hasSuccessfulArtifacts = activeJob?.status === 'successful' && activeJob.artifacts.length > 0;

  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [hoverSubmenu, setHoverSubmenu] = useState<string | null>(null);
  const [hoverCategory, setHoverCategory] = useState<string | null>(null);
  const [isFlashDropdownOpen, setIsFlashDropdownOpen] = useState(false);
  const [isProjectDropdownOpen, setIsProjectDropdownOpen] = useState(false);
  const [projectSearch, setProjectSearch] = useState('');
  const menuBarRef = useRef<HTMLDivElement>(null);
  const projectDropdownRef = useRef<HTMLDivElement>(null);

  // Close menus on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuBarRef.current && !menuBarRef.current.contains(e.target as Node)) {
        setActiveMenu(null);
        setHoverSubmenu(null);
        setHoverCategory(null);
        setIsFlashDropdownOpen(false);
      }
      if (projectDropdownRef.current && !projectDropdownRef.current.contains(e.target as Node)) {
        setIsProjectDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Global Alt+F7 shortcut for Project Settings / Options for Target
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === 'F7' || e.code === 'F7')) {
        e.preventDefault();
        if (onOpenProjectSettings) onOpenProjectSettings();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onOpenProjectSettings]);

  const handleMenuClick = (menu: string) => {
    setActiveMenu(activeMenu === menu ? null : menu);
    setHoverSubmenu(null);
    setHoverCategory(null);
  };

  const closeMenu = () => {
    setActiveMenu(null);
    setHoverSubmenu(null);
    setHoverCategory(null);
  };

  const filteredToolbarProjects = projects.filter(p =>
    !projectSearch ||
    p.name.toLowerCase().includes(projectSearch.toLowerCase()) ||
    p.target.toLowerCase().includes(projectSearch.toLowerCase()) ||
    (p.framework && p.framework.toLowerCase().includes(projectSearch.toLowerCase()))
  );

  return (
    <header style={styles.header} ref={menuBarRef}>
      {/* ROW 1: TOP APPLICATION TITLE & MENU BAR */}
      <div style={styles.titleBarRow}>
        <div style={styles.appTitleGroup}>
          <Cpu size={15} color="#58a6ff" />
          <span style={styles.appTitle}>EmbedXLab</span>
          <span style={styles.versionBadge}>Cloud IDE</span>
        </div>

        <div style={styles.sectionDivider} />

        {/* TOP LEVEL MENUS: File, Edit, View, Project, Build, Tools, Help */}
        <div style={styles.menus}>
          {/* FILE MENU */}
          <div style={styles.menuItem}>
            <button
              onClick={() => handleMenuClick('file')}
              style={{ ...styles.menuButton, backgroundColor: activeMenu === 'file' ? '#21262d' : 'transparent' }}
            >
              File <ChevronDown size={11} style={{ marginLeft: 2 }} />
            </button>
            {activeMenu === 'file' && (
              <div style={styles.dropdown}>
                <button 
                  style={styles.dropdownItem} 
                  onClick={() => { onNewFile(); closeMenu(); }}
                  onMouseEnter={() => { setHoverSubmenu(null); setHoverCategory(null); }}
                >
                  <FilePlus size={13} style={styles.dropIcon} /> New File <span style={styles.shortcut}>Ctrl+N</span>
                </button>
                <button 
                  style={styles.dropdownItem} 
                  onClick={() => { onNewFolder(); closeMenu(); }}
                  onMouseEnter={() => { setHoverSubmenu(null); setHoverCategory(null); }}
                >
                  <FolderPlus size={13} style={styles.dropIcon} /> New Folder
                </button>
                <div style={styles.divider} />
                <button 
                  style={styles.dropdownItem} 
                  onClick={() => { onNewProject(); closeMenu(); }}
                  onMouseEnter={() => { setHoverSubmenu(null); setHoverCategory(null); }}
                >
                  <Plus size={13} style={styles.dropIcon} /> New Project <span style={styles.shortcut}>Ctrl+Shift+N</span>
                </button>
                <button 
                  style={styles.dropdownItem} 
                  onClick={() => { onOpenExamplesModal && onOpenExamplesModal(); closeMenu(); }}
                  onMouseEnter={() => { setHoverSubmenu(null); setHoverCategory(null); }}
                >
                  <BookOpen size={13} style={styles.dropIcon} color="#38bdf8" /> Examples Project Gallery... <span style={styles.shortcut}>Ctrl+Shift+E</span>
                </button>
                {activeProject && (
                  <button 
                    style={{ ...styles.dropdownItem, color: '#f85149' }} 
                    onClick={() => { onCloseProject && onCloseProject(); closeMenu(); }}
                    onMouseEnter={() => { setHoverSubmenu(null); setHoverCategory(null); }}
                  >
                    <FolderMinus size={13} style={styles.dropIcon} color="#f85149" /> Close Project (Learning Hub)
                  </button>
                )}

                <div style={styles.divider} />
                <button 
                  style={styles.dropdownItem} 
                  onClick={() => { onSaveFile(); closeMenu(); }}
                  onMouseEnter={() => { setHoverSubmenu(null); setHoverCategory(null); }}
                >
                  <Save size={13} style={styles.dropIcon} color="#7ee787" /> Save <span style={styles.shortcut}>Ctrl+S</span>
                </button>
                <button 
                  style={styles.dropdownItem} 
                  onClick={() => { onSaveAsFile && onSaveAsFile(); closeMenu(); }}
                  onMouseEnter={() => { setHoverSubmenu(null); setHoverCategory(null); }}
                >
                  <Save size={13} style={styles.dropIcon} /> Save As... <span style={styles.shortcut}>Ctrl+Shift+S</span>
                </button>
                {onOpenProjectSettings && (
                  <button 
                    style={styles.dropdownItem} 
                    onClick={() => { onOpenProjectSettings(); closeMenu(); }}
                    onMouseEnter={() => { setHoverSubmenu(null); setHoverCategory(null); }}
                  >
                    <Settings size={13} style={styles.dropIcon} color="#58a6ff" /> Options for Target... <span style={styles.shortcut}>Alt+F7</span>
                  </button>
                )}
                {activeFilePath && (
                  <button 
                    style={{ ...styles.dropdownItem, color: '#f85149' }} 
                    onClick={() => { onDeleteActiveFile && onDeleteActiveFile(); closeMenu(); }}
                    onMouseEnter={() => { setHoverSubmenu(null); setHoverCategory(null); }}
                  >
                    <Trash2 size={13} style={styles.dropIcon} /> Delete Active File
                  </button>
                )}
              </div>
            )}
          </div>

          {/* EDIT MENU */}
          <div style={styles.menuItem}>
            <button
              onClick={() => handleMenuClick('edit')}
              style={{ ...styles.menuButton, backgroundColor: activeMenu === 'edit' ? '#21262d' : 'transparent' }}
            >
              Edit <ChevronDown size={11} style={{ marginLeft: 2 }} />
            </button>
            {activeMenu === 'edit' && (
              <div style={styles.dropdown}>
                <button style={styles.dropdownItem} onClick={() => { onUndo && onUndo(); closeMenu(); }}>
                  <Undo size={13} style={styles.dropIcon} /> Undo <span style={styles.shortcut}>Ctrl+Z</span>
                </button>
                <button style={styles.dropdownItem} onClick={() => { onRedo && onRedo(); closeMenu(); }}>
                  <Redo size={13} style={styles.dropIcon} /> Redo <span style={styles.shortcut}>Ctrl+Y</span>
                </button>
                <div style={styles.divider} />
                <button style={styles.dropdownItem} onClick={() => { onFind && onFind(); closeMenu(); }}>
                  <Search size={13} style={styles.dropIcon} /> Find in File <span style={styles.shortcut}>Ctrl+F</span>
                </button>
                <button style={styles.dropdownItem} onClick={() => { onFormatCode && onFormatCode(); closeMenu(); }}>
                  <Code size={13} style={styles.dropIcon} /> Format Code <span style={styles.shortcut}>Shift+Alt+F</span>
                </button>
              </div>
            )}
          </div>

          {/* VIEW MENU */}
          <div style={styles.menuItem}>
            <button
              onClick={() => handleMenuClick('view')}
              style={{ ...styles.menuButton, backgroundColor: activeMenu === 'view' ? '#21262d' : 'transparent' }}
            >
              View <ChevronDown size={11} style={{ marginLeft: 2 }} />
            </button>
            {activeMenu === 'view' && (
              <div style={styles.dropdown}>
                <button style={styles.dropdownItem} onClick={() => { onToggleSidebar && onToggleSidebar(); closeMenu(); }}>
                  <Layout size={13} style={styles.dropIcon} /> Toggle File Explorer <span style={styles.shortcut}>Ctrl+B</span>
                </button>
                <div style={styles.divider} />
                <button style={styles.dropdownItem} onClick={() => { onToggleBottomTab && onToggleBottomTab('build'); closeMenu(); }}>
                  <Code size={13} style={styles.dropIcon} /> Build Output Panel <span style={styles.shortcut}>Ctrl+`</span>
                </button>
                <button style={styles.dropdownItem} onClick={() => { onToggleBottomTab && onToggleBottomTab('uart'); closeMenu(); }}>
                  <Radio size={13} style={styles.dropIcon} color="#7ee787" /> Web Serial Terminal
                </button>
                <button style={styles.dropdownItem} onClick={() => { onToggleBottomTab && onToggleBottomTab('debug'); closeMenu(); }}>
                  <Bug size={13} style={styles.dropIcon} color="#ffa657" /> Hardware Debug Console
                </button>
                <div style={styles.divider} />
                <button style={styles.dropdownItem} onClick={() => { onOpenThemeModal && onOpenThemeModal(); closeMenu(); }}>
                  <Palette size={13} style={styles.dropIcon} color="#58a6ff" /> Theme &amp; Typography Settings...
                </button>
              </div>
            )}
          </div>

          {/* PROJECT MENU (Keil / CubeIDE Parity) */}
          <div style={styles.menuItem}>
            <button
              onClick={() => handleMenuClick('project')}
              style={{ ...styles.menuButton, backgroundColor: activeMenu === 'project' ? '#21262d' : 'transparent' }}
            >
              Project <ChevronDown size={11} style={{ marginLeft: 2 }} />
            </button>
            {activeMenu === 'project' && (
              <div style={styles.dropdown}>
                <button style={styles.dropdownItem} onClick={() => { onNewProject(); closeMenu(); }}>
                  <Plus size={13} style={styles.dropIcon} /> New Project... <span style={styles.shortcut}>Ctrl+Shift+N</span>
                </button>
                <button style={styles.dropdownItem} onClick={() => { onOpenExamplesModal && onOpenExamplesModal(); closeMenu(); }}>
                  <BookOpen size={13} style={styles.dropIcon} color="#7ee787" /> Examples Project Gallery...
                </button>
                <div style={styles.divider} />
                {onOpenProjectSettings && (
                  <button style={styles.dropdownItem} onClick={() => { onOpenProjectSettings(); closeMenu(); }}>
                    <Settings size={13} style={styles.dropIcon} color="#58a6ff" /> Options for Target '{activeProject?.name || 'Target'}'... <span style={styles.shortcut}>Alt+F7</span>
                  </button>
                )}
                <button style={styles.dropdownItem} onClick={() => { onOpenPackageManager && onOpenPackageManager(); closeMenu(); }}>
                  <Package size={13} style={styles.dropIcon} color="#bc8cff" /> Manage CMSIS &amp; HAL Packs...
                </button>
                {onOpenPartitionTable && (
                  <button style={styles.dropdownItem} onClick={() => { onOpenPartitionTable(); closeMenu(); }}>
                    <Layers size={13} style={styles.dropIcon} color="#3fb950" /> ESP32 Partition Table Editor...
                  </button>
                )}
                <button style={styles.dropdownItem} onClick={() => { onOpenGitHubModal && onOpenGitHubModal(); closeMenu(); }}>
                  <Github size={13} style={styles.dropIcon} /> Version Control &amp; GitHub Sync...
                </button>
                <div style={styles.divider} />
                <button 
                  style={styles.dropdownItem} 
                  onClick={() => { onBuild(); closeMenu(); }}
                  disabled={isBuilding || !activeProject}
                >
                  <Play size={13} style={styles.dropIcon} color="#3fb950" /> Build Active Target <span style={styles.shortcut}>F7</span>
                </button>
                <button 
                  style={styles.dropdownItem} 
                  onClick={() => { onBuild(); closeMenu(); }}
                  disabled={isBuilding || !activeProject}
                >
                  <Play size={13} style={styles.dropIcon} color="#3fb950" /> Rebuild All Target Files <span style={styles.shortcut}>Ctrl+F7</span>
                </button>
                {activeProject && (
                  <>
                    <div style={styles.divider} />
                    <button style={styles.dropdownItem} onClick={() => { onCloseProject && onCloseProject(); closeMenu(); }}>
                      <FolderMinus size={13} style={styles.dropIcon} color="#8b949e" /> Close Project
                    </button>
                    <button style={{ ...styles.dropdownItem, color: '#f85149' }} onClick={() => { onDeleteProject && onDeleteProject(); closeMenu(); }}>
                      <Trash2 size={13} style={styles.dropIcon} color="#f85149" /> Delete Project...
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* BUILD MENU */}
          <div style={styles.menuItem}>
            <button
              onClick={() => handleMenuClick('build')}
              style={{ ...styles.menuButton, backgroundColor: activeMenu === 'build' ? '#21262d' : 'transparent' }}
            >
              Build <ChevronDown size={11} style={{ marginLeft: 2 }} />
            </button>
            {activeMenu === 'build' && (
              <div style={styles.dropdown}>
                <button 
                  style={styles.dropdownItem} 
                  onClick={() => { onBuild(); closeMenu(); }}
                  disabled={isBuilding || !activeProject}
                >
                  <Play size={13} style={styles.dropIcon} color="#3fb950" /> Build Project <span style={styles.shortcut}>F7</span>
                </button>
                <button 
                  style={styles.dropdownItem} 
                  onClick={() => { onBuild(); closeMenu(); }}
                  disabled={isBuilding || !activeProject}
                >
                  <Play size={13} style={styles.dropIcon} color="#3fb950" /> Clean &amp; Rebuild <span style={styles.shortcut}>Ctrl+F7</span>
                </button>
                <div style={styles.divider} />
                <button 
                  style={styles.dropdownItem} 
                  onClick={() => { onFlash && onFlash(); closeMenu(); }}
                  disabled={!hasSuccessfulArtifacts || isFlashing}
                >
                  <Zap size={13} style={styles.dropIcon} color="#ffc53d" /> Burn Firmware to Board <span style={styles.shortcut}>F5</span>
                </button>
                {onStartDebug && (
                  <button 
                    style={styles.dropdownItem} 
                    onClick={() => {
                      if (isDebugging && onStopDebug) {
                        onStopDebug();
                      } else {
                        onStartDebug();
                      }
                      closeMenu();
                    }}
                  >
                    <Bug size={13} style={styles.dropIcon} color="#ffa657" /> {isDebugging ? 'Stop Hardware Debugger' : 'Start Hardware Debugger (GDB)'} <span style={styles.shortcut}>F9</span>
                  </button>
                )}
                <div style={styles.divider} />
                {hasSuccessfulArtifacts && activeJob ? (
                  <a
                    href={`/api/build/${activeJob.id}/artifacts/${(activeJob.artifacts.find(a => a.name.endsWith('.bin')) || activeJob.artifacts[0]).name}`}
                    download
                    style={{ ...styles.dropdownItem, textDecoration: 'none' }}
                    onClick={closeMenu}
                  >
                    <Download size={13} style={styles.dropIcon} color="#58a6ff" /> Download Binary (.bin)
                  </a>
                ) : (
                  <div style={{ ...styles.dropdownItem, opacity: 0.5 }}>
                    <Download size={13} style={styles.dropIcon} color="#8b949e" /> Download Binary (Build first)
                  </div>
                )}
              </div>
            )}
          </div>

          {/* TOOLS MENU */}
          <div style={styles.menuItem}>
            <button
              onClick={() => handleMenuClick('tools')}
              style={{ ...styles.menuButton, backgroundColor: activeMenu === 'tools' ? '#21262d' : 'transparent' }}
            >
              Tools <ChevronDown size={11} style={{ marginLeft: 2 }} />
            </button>
            {activeMenu === 'tools' && (
              <div style={styles.dropdown}>
                {onOpenProjectSettings && (
                  <button style={styles.dropdownItem} onClick={() => { onOpenProjectSettings(); closeMenu(); }}>
                    <Settings size={13} style={styles.dropIcon} color="#58a6ff" /> Options for Target (Project Settings)... <span style={styles.shortcut}>Alt+F7</span>
                  </button>
                )}
                <button style={styles.dropdownItem} onClick={() => { onOpenPackageManager && onOpenPackageManager(); closeMenu(); }}>
                  <Package size={13} style={styles.dropIcon} color="#bc8cff" /> CMSIS Packs &amp; Device Drivers...
                </button>
                <button style={styles.dropdownItem} onClick={() => { onOpenGitHubModal && onOpenGitHubModal(); closeMenu(); }}>
                  <Github size={13} style={styles.dropIcon} /> GitHub Repository Manager...
                </button>
                <button style={styles.dropdownItem} onClick={() => { onOpenThemeModal && onOpenThemeModal(); closeMenu(); }}>
                  <Palette size={13} style={styles.dropIcon} color="#58a6ff" /> Theme &amp; Font Preferences...
                </button>
                <div style={styles.divider} />
                <button style={styles.dropdownItem} onClick={() => { onToggleAIChat && onToggleAIChat(); closeMenu(); }}>
                  <Sparkles size={13} style={styles.dropIcon} color="#bc8cff" /> Toggle AI Embedded Assistant <span style={styles.shortcut}>Ctrl+Shift+A</span>
                </button>
                {onOpenAISettings && (
                  <button style={styles.dropdownItem} onClick={() => { onOpenAISettings(); closeMenu(); }}>
                    <Bot size={13} style={styles.dropIcon} color="#bc8cff" /> AI Provider &amp; Model Configuration...
                  </button>
                )}
                {(authUser?.role === 'SuperAdmin' || authUser?.role === 'Admin') && onOpenAdminPanel && (
                  <>
                    <div style={styles.divider} />
                    <button 
                      style={{ ...styles.dropdownItem, color: authUser?.role === 'SuperAdmin' ? '#f0883e' : '#ff7b72', fontWeight: 600 }} 
                      onClick={() => { onOpenAdminPanel(); closeMenu(); }}
                    >
                      {authUser?.role === 'SuperAdmin' ? (
                        <Crown size={13} style={styles.dropIcon} color="#f0883e" />
                      ) : (
                        <ShieldCheck size={13} style={styles.dropIcon} color="#ff7b72" />
                      )}
                      {authUser?.role === 'SuperAdmin' ? 'Super Admin Suite (22 Modules)...' : 'Admin Portal (Users & RBAC)...'}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* HELP MENU */}
          <div style={styles.menuItem}>
            <button
              onClick={() => handleMenuClick('help')}
              style={{ ...styles.menuButton, backgroundColor: activeMenu === 'help' ? '#21262d' : 'transparent' }}
            >
              Help <ChevronDown size={11} style={{ marginLeft: 2 }} />
            </button>
            {activeMenu === 'help' && (
              <div style={styles.dropdown}>
                <button 
                  style={styles.dropdownItem} 
                  onClick={() => { onOpenExamplesModal && onOpenExamplesModal(); closeMenu(); }}
                >
                  <BookOpen size={13} style={styles.dropIcon} color="#7ee787" /> Examples Project Gallery... <span style={styles.shortcut}>Ctrl+Shift+E</span>
                </button>

                {/* --- EXAMPLES CASCADING SUBMENU --- */}
                <div 
                  style={styles.submenuParent}
                  onMouseEnter={() => setHoverSubmenu('help-examples')}
                >
                  <button style={styles.dropdownItem}>
                    <Code size={13} style={styles.dropIcon} color="#58a6ff" /> Quick Examples Browser <ChevronRight size={12} style={{ marginLeft: 'auto' }} />
                  </button>

                  {hoverSubmenu === 'help-examples' && (
                    <div style={styles.cascadingSubmenu}>
                      <div style={styles.catHeader}>VERIFIED EMBEDDED EXAMPLES</div>
                      {MBED_EXAMPLES.map((cat) => (
                        <div 
                          key={cat.category}
                          style={styles.submenuParent}
                          onMouseEnter={() => setHoverCategory(cat.category)}
                        >
                          <button style={styles.dropdownItem}>
                            <Folder size={12} style={styles.dropIcon} color="#bc8cff" />
                            {cat.category}
                            <ChevronRight size={11} style={{ marginLeft: 'auto' }} />
                          </button>

                          {hoverCategory === cat.category && (
                            <div style={styles.cascadingSubmenu2}>
                              <div style={styles.catHeader}>{cat.category.toUpperCase()}</div>
                              {cat.examples.map((ex) => (
                                <button
                                  key={ex.id}
                                  style={styles.dropdownItem}
                                  onClick={() => {
                                    const targetBrd = ex.target || (cat.targetHint && !cat.targetHint.includes('/') && !cat.targetHint.includes(',') ? cat.targetHint : activeTarget);
                                    const fw = ex.framework || cat.framework || 'mbed';
                                    onSelectExample(ex, targetBrd, fw);
                                    closeMenu();
                                  }}
                                >
                                  <FileCode size={12} style={styles.dropIcon} color="#79c0ff" />
                                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                                    <span style={{ fontSize: '11.5px', fontWeight: 500 }}>{ex.title}</span>
                                    <span style={{ fontSize: '9.5px', color: 'var(--text-secondary)' }}>{ex.target || 'Universal'}</span>
                                  </div>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div style={styles.divider} />
                <button 
                  style={styles.dropdownItem} 
                  onClick={() => { onOpenHelpModal && onOpenHelpModal('getting-started'); closeMenu(); }}
                >
                  <BookOpen size={13} style={styles.dropIcon} color="#7ee787" /> Getting Started Guide
                </button>
                <button 
                  style={styles.dropdownItem} 
                  onClick={() => { onOpenHelpModal && onOpenHelpModal('supported-boards'); closeMenu(); }}
                >
                  <BoardIcon size={13} style={styles.dropIcon} color="#58a6ff" /> Supported Hardware Boards
                </button>
                <button 
                  style={styles.dropdownItem} 
                  onClick={() => { onOpenHelpModal && onOpenHelpModal('shortcuts'); closeMenu(); }}
                >
                  <Keyboard size={13} style={styles.dropIcon} color="#ffa657" /> Keyboard Shortcuts Reference
                </button>
                <div style={styles.divider} />
                <button 
                  style={styles.dropdownItem} 
                  onClick={() => { onOpenHelpModal && onOpenHelpModal('about'); closeMenu(); }}
                >
                  <Info size={13} style={styles.dropIcon} color="#d29922" /> About EmbedXLab Cloud IDE
                </button>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT AREA: Connected Board HW Badge + User Auth Profile */}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Connected Board HW Badge */}
          {connectedBoard?.connected ? (
            <div style={styles.hwBadge} title={`Drive ${connectedBoard.drive || 'USB'} | Serial ${connectedBoard.comPort || 'N/A'}`}>
              <Radio size={12} color="#3fb950" className="pulse" />
              <span style={{ color: '#3fb950', fontWeight: 600 }}>{connectedBoard.boardName || 'Hardware Board'}</span>
              <span style={{ color: '#8b949e', fontSize: '10.5px' }}>({connectedBoard.drive || ''} {connectedBoard.comPort || ''})</span>
            </div>
          ) : (
            <div style={styles.hwBadgeOff} className="hide-on-compact">
              <span style={{ color: '#8b949e', fontSize: '10.5px' }}>No hardware board connected</span>
            </div>
          )}

          {authUser ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              {(authUser.role === 'SuperAdmin' || authUser.role === 'Admin') && (
                <button
                  onClick={onOpenAdminPanel}
                  title="Open Super Admin Command Suite (22 Modules)"
                  style={{
                    backgroundColor: 'rgba(240, 136, 62, 0.15)',
                    border: '1px solid rgba(240, 136, 62, 0.4)',
                    color: '#f0883e',
                    borderRadius: '12px',
                    padding: '2px 10px',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px'
                  }}
                >
                  <Crown size={12} color="#f0883e" /> Super Admin Suite
                </button>
              )}
              <div style={styles.menuItem}>
                <button
                  onClick={() => handleMenuClick('user')}
                  style={{
                    ...styles.menuButton,
                    backgroundColor: activeMenu === 'user' ? '#21262d' : 'rgba(56, 139, 253, 0.1)',
                    color: '#58a6ff',
                    borderColor: 'rgba(56, 139, 253, 0.3)',
                    border: '1px solid',
                    borderRadius: '12px',
                    padding: '2px 8px',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  <User size={12} style={{ marginRight: 4 }} /> {authUser.name} <span style={{ fontSize: '9.5px', color: authUser.role === 'SuperAdmin' ? '#f0883e' : '#7ee787', marginLeft: 4 }}>({authUser.role})</span>
                  <ChevronDown size={11} style={{ marginLeft: 3 }} />
                </button>
                {activeMenu === 'user' && (
                  <div style={{ ...styles.dropdown, right: 0, left: 'auto', width: '240px', zIndex: 2000 }}>
                    <div style={styles.dropdownHeader}>{authUser.name}</div>
                    <div style={{ padding: '4px 12px', fontSize: '11px', color: '#8b949e' }}>
                      @{authUser.username} • {authUser.email}
                    </div>
                    {(authUser.role === 'SuperAdmin' || authUser.role === 'Admin') && (
                      <>
                        <div style={styles.divider} />
                        <button
                          style={{ ...styles.dropdownItem, color: '#f0883e', fontWeight: 600 }}
                          onClick={() => { onOpenAdminPanel && onOpenAdminPanel(); closeMenu(); }}
                        >
                          <Crown size={13} style={styles.dropIcon} color="#f0883e" /> Super Admin Suite (22 Modules)
                        </button>
                      </>
                    )}
                    <div style={styles.divider} />
                    <button style={{ ...styles.dropdownItem, color: '#f85149' }} onClick={() => { onLogout && onLogout(); closeMenu(); }}>
                      <LogOut size={13} style={styles.dropIcon} /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <button
              onClick={onOpenAuthModal}
              style={{
                backgroundColor: '#238636',
                border: 'none',
                borderRadius: '12px',
                color: '#ffffff',
                fontSize: '11px',
                fontWeight: 600,
                padding: '2px 10px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <LogIn size={12} /> Sign In
            </button>
          )}
        </div>
      </div>

      {/* ROW 2: ACTION TOOLBAR (Project, Target, Build, Flash/Download Dropdown, Debug, AI) */}
      <div style={styles.toolbarRow}>
        <div style={styles.leftSection}>
          {/* Project Selector with Inline Delete & Directory Browser */}
          <div style={{ position: 'relative' }} ref={projectDropdownRef}>
            <div style={styles.selectWrapper}>
              <span style={styles.label}>Project:</span>
              <button
                type="button"
                style={styles.customProjectTrigger}
                onClick={() => setIsProjectDropdownOpen(!isProjectDropdownOpen)}
                title="Select or Manage Projects"
              >
                <Folder size={13} color="#58a6ff" style={{ flexShrink: 0 }} />
                <span style={styles.customProjectName}>
                  {activeProject ? activeProject.name : '[ No Project / Learning Hub ]'}
                </span>
                {activeProject && (
                  <span style={styles.customProjectChip}>
                    {activeProject.framework || 'mbed'}
                  </span>
                )}
                <ChevronDown size={12} color="#8b949e" style={{ marginLeft: 'auto', flexShrink: 0 }} />
              </button>

              <button style={styles.iconBtn} onClick={onNewProject} title="Create New Project (Ctrl+Shift+N)">
                <Plus size={14} color="#58a6ff" />
              </button>
              {activeProject && (
                <button style={styles.iconBtn} onClick={onCloseProject} title="Close Active Project (Open Learning Hub)">
                  <FolderMinus size={14} color="#f85149" />
                </button>
              )}
            </div>

            {/* Custom Project Dropdown Menu */}
            {isProjectDropdownOpen && (
              <div style={styles.projectDropdownMenu}>
                <div style={styles.projectDropdownSearchWrapper}>
                  <Search size={12} color="#8b949e" style={{ marginRight: 6 }} />
                  <input
                    type="text"
                    placeholder="Search recent projects..."
                    value={projectSearch}
                    onChange={(e) => setProjectSearch(e.target.value)}
                    style={styles.projectDropdownSearchInput}
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
                  />
                  {projectSearch && (
                    <button 
                      style={styles.clearSearchBtn}
                      onClick={(e) => { e.stopPropagation(); setProjectSearch(''); }}
                    >
                      <X size={11} color="#8b949e" />
                    </button>
                  )}
                </div>

                <div style={styles.projectDropdownList}>
                  <button
                    type="button"
                    style={{
                      ...styles.projectDropdownItem,
                      backgroundColor: !activeProject ? 'rgba(88, 166, 255, 0.12)' : 'transparent'
                    }}
                    onClick={() => {
                      onCloseProject && onCloseProject();
                      setIsProjectDropdownOpen(false);
                    }}
                  >
                    <FolderMinus size={13} color="#f85149" style={{ flexShrink: 0 }} />
                    <span style={{ fontSize: '12px', color: 'var(--text-primary)', fontWeight: 500 }}>
                      [ No Project / Learning Hub ]
                    </span>
                  </button>

                  {filteredToolbarProjects.length === 0 ? (
                    <div style={styles.projectDropdownEmpty}>
                      No projects matching "{projectSearch}"
                    </div>
                  ) : (
                    filteredToolbarProjects.map((p) => {
                      const isCurrent = p.id === activeProject?.id;
                      return (
                        <div
                          key={p.id}
                          style={{
                            ...styles.projectDropdownItem,
                            backgroundColor: isCurrent ? 'rgba(88, 166, 255, 0.15)' : 'transparent'
                          }}
                          onClick={() => {
                            onSelectProject(p.id);
                            setIsProjectDropdownOpen(false);
                          }}
                        >
                          <Folder size={13} color={isCurrent ? 'var(--color-accent)' : 'var(--text-secondary)'} style={{ flexShrink: 0 }} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span style={{
                                fontSize: '12px',
                                fontWeight: isCurrent ? 600 : 500,
                                color: isCurrent ? 'var(--color-accent)' : 'var(--text-primary)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis'
                              }}>
                                {p.name}
                              </span>
                              {isCurrent && (
                                <Check size={11} color="var(--color-accent)" />
                              )}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '10px', color: 'var(--text-secondary)' }}>
                              <span>{p.target}</span>
                              <span>•</span>
                              <span style={{ color: 'var(--color-accent)', textTransform: 'uppercase' }}>
                                {p.framework || 'mbed'}
                              </span>
                            </div>
                          </div>

                          {/* Inline Delete Button */}
                          <button
                            type="button"
                            style={styles.dropdownDeleteBtn}
                            onClick={(e) => {
                              e.stopPropagation();
                              setIsProjectDropdownOpen(false);
                              if (onDeleteSpecificProject) {
                                onDeleteSpecificProject(p);
                              } else if (p.id === activeProject?.id && onDeleteProject) {
                                onDeleteProject();
                              }
                            }}
                            title={`Delete project "${p.name}"`}
                          >
                            <Trash2 size={12} color="#f85149" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Dropdown Footer: Directory Browser Link */}
                <div style={styles.projectDropdownFooter}>
                  <button
                    type="button"
                    style={styles.browseDirectoryBtn}
                    onClick={() => {
                      setIsProjectDropdownOpen(false);
                      onOpenProjectBrowser && onOpenProjectBrowser();
                    }}
                  >
                    <FolderOpen size={13} color="#58a6ff" style={{ marginRight: 6 }} />
                    Browse Workspace Directory...
                  </button>
                </div>
              </div>
            )}
          </div>

          <div style={styles.sectionDivider} />

          {/* Quick File Action Buttons */}
          <div style={styles.quickActions}>
            <button style={styles.toolBtn} onClick={onNewFile} title="New File (Ctrl+N)">
              <FilePlus size={14} color="#c9d1d9" />
            </button>
            <button style={styles.toolBtn} onClick={onNewFolder} title="New Folder">
              <FolderPlus size={14} color="#c9d1d9" />
            </button>
            <button style={styles.toolBtn} onClick={onSaveFile} title="Save Active File (Ctrl+S)">
              <Save size={14} color="#7ee787" />
            </button>
            <button style={styles.toolBtn} onClick={onOpenExamplesModal} title="Open Examples Gallery (Ctrl+Shift+E)">
              <BookOpen size={14} color="#58a6ff" />
            </button>
            <button style={styles.toolBtn} onClick={onOpenPackageManager} title="CMSIS & Vendor HAL Package Manager">
              <Package size={14} color="#bc8cff" />
            </button>
            <button style={styles.toolBtn} onClick={onOpenGitHubModal} title="GitHub Version Control & Publish Hub">
              <Github size={14} color="#f0f6fc" />
            </button>
            <button style={styles.toolBtn} onClick={onOpenThemeModal} title="Theme & Color Customizer">
              <Palette size={14} color="#58a6ff" />
            </button>
            <div style={styles.toolDivider} />
            <button style={styles.toolBtn} onClick={onUndo} title="Undo (Ctrl+Z)">
              <Undo size={14} color="#c9d1d9" />
            </button>
            <button style={styles.toolBtn} onClick={onRedo} title="Redo (Ctrl+Y)">
              <Redo size={14} color="#c9d1d9" />
            </button>
          </div>
        </div>

        <div style={styles.centerSection}>
          {/* Target Board Selector */}
          <div style={styles.targetWrapper}>
            <BoardIcon size={14} color="#7ee787" />
            <span style={styles.label}>Target:</span>
            <select
              value={activeTarget}
              onChange={(e) => onTargetChange(e.target.value)}
              style={styles.selectTarget}
            >
              {targets.map((t) => (
                <option key={t.id} value={t.id}>
                  [{t.vendor}] {t.name}
                </option>
              ))}
            </select>
          </div>

          {/* Auto-selected Programmer / Flasher Indicator Badge */}
          {(() => {
            const currentT = targets.find(t => t.id === activeTarget || t.id.toLowerCase() === activeTarget.toLowerCase());
            const prog = currentT?.programmer;
            const progName = prog?.name || (activeTarget.toUpperCase().includes('ESP') ? 'esptool (ESP Bootloader)' : activeTarget.toUpperCase().includes('UNO_R4') ? 'dfu-util (Renesas RA4M1)' : activeTarget.toUpperCase().startsWith('ARDUINO_') ? 'avrdude (Optiboot)' : 'ST-Link / DAPLink');
            
            return (
              <div 
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  backgroundColor: 'rgba(210, 153, 34, 0.12)',
                  border: '1px solid rgba(210, 153, 34, 0.35)',
                  borderRadius: '5px',
                  padding: '3px 7px',
                  cursor: 'help'
                }}
                title={`Flasher / Programmer: ${progName}\nProtocol: ${prog?.protocol || 'Hardware Debug / Bootloader'}\nInterface: ${prog?.interface || 'Auto'}`}
              >
                <Zap size={11} color="#e3b341" style={{ fill: '#e3b341' }} />
                <span style={{ fontSize: '10px', fontWeight: 600, color: '#e3b341', whiteSpace: 'nowrap' }}>
                  {progName.split('(')[0].trim() || 'Flasher'}
                </span>
              </div>
            );
          })()}

          {/* Quick Options for Target (Keil / CubeIDE Parity Button) */}
          {onOpenProjectSettings && (
            <button
              style={{
                ...styles.toolBtn,
                backgroundColor: 'rgba(88, 166, 255, 0.1)',
                border: '1px solid rgba(88, 166, 255, 0.3)',
                color: '#58a6ff',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 8px',
                borderRadius: '5px',
                cursor: 'pointer'
              }}
              onClick={onOpenProjectSettings}
              title="Options for Target / Project Settings (Alt+F7)"
            >
              <Settings size={13} color="#58a6ff" />
              <span style={{ fontSize: '11px', fontWeight: 600, color: '#58a6ff' }}>Options</span>
            </button>
          )}

          {/* Build Type Selector */}
          <div style={styles.selectWrapper}>
            <Settings size={13} color="#8b949e" />
            <select
              value={buildType}
              onChange={(e) => onBuildTypeChange(e.target.value as any)}
              style={styles.selectSmall}
            >
              <option value="Develop">Develop</option>
              <option value="Debug">Debug</option>
              <option value="Release">Release</option>
            </select>
          </div>
        </div>

        <div style={styles.rightSection}>
          {/* Status Indicator */}
          {activeJob && (
            <div style={styles.jobStatusIndicator}>
              {isBuilding && (
                <span style={{ ...styles.statusTag, backgroundColor: 'rgba(210, 153, 34, 0.15)', color: '#d29922', borderColor: 'rgba(210, 153, 34, 0.4)' }}>
                  <Loader2 size={13} className="spin" style={{ marginRight: 5 }} /> Building...
                </span>
              )}
              {activeJob.status === 'successful' && (
                <span style={{ ...styles.statusTag, backgroundColor: 'rgba(46, 160, 67, 0.15)', color: '#3fb950', borderColor: 'rgba(46, 160, 67, 0.4)' }}>
                  <CheckCircle2 size={13} style={{ marginRight: 5 }} /> Success ({activeJob.durationMs ? (activeJob.durationMs / 1000).toFixed(1) + 's' : ''})
                </span>
              )}
              {activeJob.status === 'failed' && (
                <span style={{ ...styles.statusTag, backgroundColor: 'rgba(248, 81, 73, 0.15)', color: '#f85149', borderColor: 'rgba(248, 81, 73, 0.4)' }}>
                  <AlertCircle size={13} style={{ marginRight: 5 }} /> Failed
                </span>
              )}
            </div>
          )}

          {/* BUILD BUTTON */}
          <button
            onClick={onBuild}
            disabled={isBuilding || !activeProject}
            style={{
              ...styles.buildBtn,
              opacity: isBuilding || !activeProject ? 0.6 : 1,
              cursor: isBuilding || !activeProject ? 'not-allowed' : 'pointer'
            }}
          >
            {isBuilding ? (
              <>
                <Loader2 size={14} className="spin" style={{ marginRight: 5 }} /> Compiling...
              </>
            ) : (
              <>
                <Play size={14} style={{ marginRight: 5, fill: '#ffffff' }} /> BUILD
              </>
            )}
          </button>

          {/* UNIFIED SPLIT FLASH / DOWNLOAD BUTTON WITH DROPDOWN */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'stretch',
              borderRadius: '5px',
              overflow: 'hidden',
              border: '1px solid #d29922',
              backgroundColor: '#9a6700',
              boxShadow: '0 0 8px rgba(210, 153, 34, 0.3)',
              height: '28px'
            }}>
              <button
                onClick={onFlash}
                disabled={!hasSuccessfulArtifacts || isFlashing}
                style={{
                  ...styles.flashBtn,
                  border: 'none',
                  borderRadius: '0',
                  boxShadow: 'none',
                  padding: '4px 10px',
                  opacity: !hasSuccessfulArtifacts || isFlashing ? 0.5 : 1,
                  cursor: !hasSuccessfulArtifacts || isFlashing ? 'not-allowed' : 'pointer'
                }}
                title="Burn firmware to connected board (F5)"
              >
                {isFlashing ? (
                  <>
                    <Loader2 size={13} className="spin" style={{ marginRight: 4 }} /> Flashing...
                  </>
                ) : (
                  <>
                    <Zap size={13} style={{ marginRight: 4, fill: '#ffc53d' }} color="#ffc53d" /> FLASH
                  </>
                )}
              </button>

              <button
                onClick={() => setIsFlashDropdownOpen(!isFlashDropdownOpen)}
                style={{
                  backgroundColor: 'rgba(0, 0, 0, 0.25)',
                  border: 'none',
                  borderLeft: '1px solid rgba(255, 255, 255, 0.25)',
                  color: '#ffffff',
                  padding: '0 6px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background-color 0.15s ease'
                }}
                title="Burn & Download Options (.bin, .hex, .map)"
              >
                <ChevronDown size={12} />
              </button>
            </div>

            {isFlashDropdownOpen && (
              <div style={{
                ...styles.dropdown,
                right: 0,
                left: 'auto',
                top: '32px',
                minWidth: '240px',
                zIndex: 9999
              }}>
                <div style={styles.dropdownHeader}>Flash &amp; Artifact Downloads</div>
                
                <button
                  style={{
                    ...styles.dropdownItem,
                    color: connectedBoard?.connected && hasSuccessfulArtifacts ? '#e3b341' : 'var(--text-secondary)',
                    opacity: connectedBoard?.connected && hasSuccessfulArtifacts ? 1 : 0.6
                  }}
                  disabled={!connectedBoard?.connected || !hasSuccessfulArtifacts || isFlashing}
                  onClick={() => {
                    setIsFlashDropdownOpen(false);
                    if (onFlash) onFlash();
                  }}
                >
                  <Zap size={13} style={styles.dropIcon} color="#e3b341" />
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{ fontWeight: 600 }}>Burn to Board</div>
                    <div style={{ fontSize: '10px', color: '#8b949e' }}>{connectedBoard?.boardName || 'No board connected'}</div>
                  </div>
                  <span style={styles.shortcut}>F5</span>
                </button>

                {onWebSerialFlash && (
                  <button
                    style={{
                      ...styles.dropdownItem,
                      color: hasSuccessfulArtifacts ? '#58a6ff' : 'var(--text-secondary)',
                      opacity: hasSuccessfulArtifacts ? 1 : 0.6
                    }}
                    disabled={!hasSuccessfulArtifacts || isFlashing}
                    onClick={() => {
                      setIsFlashDropdownOpen(false);
                      onWebSerialFlash();
                    }}
                  >
                    <Cpu size={13} style={styles.dropIcon} color="#58a6ff" />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <div style={{ fontWeight: 600 }}>WebSerial Direct Flasher</div>
                      <div style={{ fontSize: '10px', color: '#8b949e' }}>ESP32 / S3 / C3 / ARM USB CDC</div>
                    </div>
                    <span style={{ fontSize: '9px', padding: '1px 4px', borderRadius: '3px', backgroundColor: 'rgba(88,166,255,0.2)', color: '#58a6ff', marginLeft: 'auto' }}>Browser</span>
                  </button>
                )}

                <div style={styles.divider} />

                {hasSuccessfulArtifacts && activeJob ? (
                  <a
                    href={`/api/build/${activeJob.id}/artifacts/${(activeJob.artifacts.find(a => a.name.endsWith('.bin')) || activeJob.artifacts[0]).name}`}
                    download
                    style={{ ...styles.dropdownItem, textDecoration: 'none' }}
                    onClick={() => setIsFlashDropdownOpen(false)}
                  >
                    <Download size={13} style={styles.dropIcon} color="#58a6ff" />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <div style={{ fontWeight: 500 }}>Download Binary (.bin)</div>
                      <div style={{ fontSize: '10px', color: '#8b949e' }}>Raw firmware for USB drag-and-drop</div>
                    </div>
                  </a>
                ) : (
                  <div style={{ ...styles.dropdownItem, opacity: 0.5 }}>
                    <Download size={13} style={styles.dropIcon} color="#8b949e" />
                    <span>Download Binary (.bin) (Build first)</span>
                  </div>
                )}

                {hasSuccessfulArtifacts && activeJob && (
                  <a
                    href={`/api/build/${activeJob.id}/artifacts/${activeJob.artifacts.find(a => a.name.endsWith('.hex'))?.name || 'mbed_app.hex'}`}
                    download
                    style={{ ...styles.dropdownItem, textDecoration: 'none' }}
                    onClick={() => setIsFlashDropdownOpen(false)}
                  >
                    <FileText size={13} style={styles.dropIcon} color="#bc8cff" />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <div style={{ fontWeight: 500 }}>Download Intel HEX (.hex)</div>
                      <div style={{ fontSize: '10px', color: '#8b949e' }}>For ST-Link Utility / J-Flash</div>
                    </div>
                  </a>
                )}

                {hasSuccessfulArtifacts && activeJob && (
                  <a
                    href={`/api/build/${activeJob.id}/artifacts/${activeJob.artifacts.find(a => a.name.endsWith('.map') || a.name.endsWith('.asm'))?.name || 'mbed_app.map'}`}
                    download
                    style={{ ...styles.dropdownItem, textDecoration: 'none' }}
                    onClick={() => setIsFlashDropdownOpen(false)}
                  >
                    <FileCode size={13} style={styles.dropIcon} color="#7ee787" />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <div style={{ fontWeight: 500 }}>Download Memory Map (.map)</div>
                      <div style={{ fontSize: '10px', color: '#8b949e' }}>Section sizes and memory layout</div>
                    </div>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* HARDWARE DEBUGGER BUTTON */}
          {onStartDebug && isFeatureEnabled('hardware_debugger') && (
            <button
              type="button"
              onClick={() => {
                if (isDebugging && onStopDebug) {
                  onStopDebug();
                } else {
                  onStartDebug();
                }
              }}
              style={{
                ...styles.debugBtn,
                backgroundColor: isDebugging ? '#f0883e' : 'rgba(240, 136, 62, 0.15)',
                color: isDebugging ? '#ffffff' : '#ffa657',
                borderColor: '#f0883e'
              }}
              title={isDebugging ? "Stop Hardware Debug Session" : "Start Hardware GDB Debugger (DAPLink / ST-Link / OpenSDA)"}
            >
              <Bug size={14} style={{ marginRight: 4 }} color={isDebugging ? '#ffffff' : '#ffa657'} />
              <span>{isDebugging ? 'STOP DEBUG' : 'DEBUG'}</span>
            </button>
          )}

          {/* IN-IDE AI ASSISTANT BUTTON */}
          {onToggleAIChat && isFeatureEnabled('ai_assistant') && (
            <button
              type="button"
              onClick={onToggleAIChat}
              style={{
                ...styles.actionBtn,
                height: '28px',
                padding: '0 10px',
                borderRadius: '4px',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                backgroundColor: isAIChatOpen ? 'rgba(188, 140, 255, 0.25)' : 'rgba(188, 140, 255, 0.12)',
                color: isAIChatOpen ? '#ffffff' : '#d2a8ff',
                border: isAIChatOpen ? '1px solid #bc8cff' : '1px solid rgba(188, 140, 255, 0.4)',
                boxShadow: isAIChatOpen ? '0 0 10px rgba(188, 140, 255, 0.3)' : 'none',
                transition: 'all 0.15s ease'
              }}
              title="Toggle In-IDE AI Assistant Panel (Multi-Provider: Gemini / OpenAI / Claude / Ollama / Offline) (Ctrl+Shift+A)"
            >
              <Sparkles size={14} style={{ marginRight: 4 }} color={isAIChatOpen ? '#ffffff' : '#bc8cff'} />
              <span>AI ASSISTANT</span>
            </button>
          )}

          {/* SUPER ADMIN / ADMIN PORTAL BUTTON (Visible to Administrators) */}
          {authUser && (authUser.role === 'SuperAdmin' || authUser.role === 'Admin') && onOpenAdminPanel && (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              style={{
                ...styles.actionBtn,
                height: '28px',
                padding: '0 10px',
                borderRadius: '4px',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                backgroundColor: authUser.role === 'SuperAdmin' ? 'rgba(240, 136, 62, 0.2)' : 'rgba(218, 54, 51, 0.2)',
                color: authUser.role === 'SuperAdmin' ? '#f0883e' : '#ff7b72',
                border: authUser.role === 'SuperAdmin' ? '1px solid #f0883e' : '1px solid #da3633',
                boxShadow: authUser.role === 'SuperAdmin' ? '0 0 10px rgba(240, 136, 62, 0.3)' : '0 0 10px rgba(218, 54, 51, 0.3)',
                transition: 'all 0.15s ease'
              }}
              title={authUser.role === 'SuperAdmin' ? "Open Super Admin Command Suite (All 22 Platform Modules)" : "Open Admin Portal (Manage Users & Rights)"}
            >
              {authUser.role === 'SuperAdmin' ? (
                <Crown size={14} style={{ marginRight: 4 }} color="#f0883e" />
              ) : (
                <ShieldCheck size={14} style={{ marginRight: 4 }} color="#ff7b72" />
              )}
              <span>{authUser.role === 'SuperAdmin' ? 'SUPER ADMIN SUITE' : 'ADMIN PORTAL'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  header: {
    backgroundColor: 'var(--bg-surface)',
    borderBottom: '1px solid var(--border-color)',
    display: 'flex',
    flexDirection: 'column',
    userSelect: 'none',
    position: 'relative',
    zIndex: 9999,
    overflow: 'visible'
  },
  titleBarRow: {
    height: '32px',
    backgroundColor: 'var(--bg-app)',
    borderBottom: '1px solid var(--border-subtle)',
    display: 'flex',
    alignItems: 'center',
    padding: '0 10px',
    userSelect: 'none',
    boxSizing: 'border-box'
  },
  appTitleGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    marginRight: '12px'
  },
  appTitle: {
    fontSize: '12px',
    fontWeight: 700,
    color: 'var(--text-primary)',
    letterSpacing: '0.3px'
  },
  versionBadge: {
    fontSize: '9px',
    fontWeight: 600,
    backgroundColor: 'rgba(88, 166, 255, 0.2)',
    color: 'var(--color-accent)',
    borderRadius: '4px',
    padding: '1px 5px',
    border: '1px solid rgba(88, 166, 255, 0.3)'
  },
  tagline: {
    fontSize: '10.5px',
    color: 'var(--text-secondary)',
    marginLeft: '6px',
    fontWeight: 400
  },
  menus: {
    display: 'flex',
    alignItems: 'center',
    gap: '2px'
  },
  sectionDivider: {
    width: '1px',
    height: '20px',
    backgroundColor: 'var(--border-color)',
    margin: '0 6px'
  },
  menuItem: {
    position: 'relative'
  },
  menuButton: {
    backgroundColor: 'transparent',
    border: 'none',
    color: 'var(--text-primary)',
    fontSize: '12px',
    padding: '3px 8px',
    borderRadius: '4px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center'
  },
  dropdown: {
    position: 'absolute',
    top: '28px',
    left: 0,
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '6px',
    boxShadow: '0 16px 40px rgba(0,0,0,0.85)',
    minWidth: '220px',
    padding: '4px 0',
    zIndex: 99999
  },
  submenuParent: {
    position: 'relative'
  },
  cascadingSubmenu: {
    position: 'absolute',
    top: 0,
    left: '100%',
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '6px',
    boxShadow: '0 16px 40px rgba(0,0,0,0.85)',
    minWidth: '260px',
    padding: '4px 0',
    zIndex: 100000
  },
  cascadingSubmenu2: {
    position: 'absolute',
    top: 0,
    left: '100%',
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '6px',
    boxShadow: '0 16px 40px rgba(0,0,0,0.85)',
    minWidth: '320px',
    padding: '4px 0',
    zIndex: 100001
  },
  catHeader: {
    padding: '6px 12px',
    fontSize: '11px',
    fontWeight: 700,
    color: 'var(--color-accent)',
    borderBottom: '1px solid var(--border-subtle)'
  },
  dropdownHeader: {
    padding: '6px 12px',
    fontSize: '11px',
    fontWeight: 700,
    color: 'var(--text-primary)',
    borderBottom: '1px solid var(--border-subtle)'
  },
  dropdownItem: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'transparent',
    border: 'none',
    color: 'var(--text-primary)',
    fontSize: '12px',
    padding: '6px 12px',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'background-color 0.15s ease'
  },
  dropIcon: {
    marginRight: '8px',
    flexShrink: 0
  },
  shortcut: {
    marginLeft: 'auto',
    fontSize: '10px',
    color: 'var(--text-secondary)'
  },
  divider: {
    height: '1px',
    backgroundColor: 'var(--border-subtle)',
    margin: '4px 0'
  },
  toolbarRow: {
    height: '38px',
    minHeight: '38px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 8px',
    gap: '6px',
    position: 'relative',
    overflow: 'visible',
    width: '100%',
    boxSizing: 'border-box',
    zIndex: 9999
  },
  leftSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    flexShrink: 0
  },
  quickActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '2px',
    backgroundColor: 'var(--bg-app)',
    padding: '2px 4px',
    borderRadius: '6px',
    border: '1px solid var(--border-color)'
  },
  toolBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: '3px 4px',
    borderRadius: '3px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  toolDivider: {
    width: '1px',
    height: '14px',
    backgroundColor: 'var(--border-color)',
    margin: '0 2px'
  },
  centerSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    flexShrink: 1,
    minWidth: 0
  },
  rightSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    flexShrink: 0,
    marginLeft: 'auto'
  },
  selectWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px'
  },
  targetWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: 'var(--bg-app)',
    padding: '2px 6px',
    borderRadius: '6px',
    border: '1px solid var(--border-color)',
    maxWidth: '220px'
  },
  label: {
    fontSize: '11px',
    color: 'var(--text-secondary)',
    fontWeight: 600
  },
  select: {
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-color)',
    borderRadius: '5px',
    padding: '3px 6px',
    fontSize: '11.5px',
    outline: 'none',
    maxWidth: '150px'
  },
  customProjectTrigger: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-color)',
    borderRadius: '5px',
    padding: '4px 8px',
    fontSize: '11.5px',
    cursor: 'pointer',
    maxWidth: '220px',
    textAlign: 'left',
    outline: 'none'
  },
  customProjectName: {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    fontWeight: 600,
    fontSize: '11.5px'
  },
  customProjectChip: {
    fontSize: '9.5px',
    textTransform: 'uppercase',
    padding: '1px 4px',
    borderRadius: '3px',
    backgroundColor: 'rgba(88, 166, 255, 0.15)',
    color: '#58a6ff',
    fontWeight: 700
  },
  projectDropdownMenu: {
    position: 'absolute',
    top: 'calc(100% + 4px)',
    left: 0,
    width: '320px',
    maxHeight: '380px',
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)',
    zIndex: 1000,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden'
  },
  projectDropdownSearchWrapper: {
    display: 'flex',
    alignItems: 'center',
    padding: '8px 10px',
    borderBottom: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--bg-app)'
  },
  projectDropdownSearchInput: {
    flex: 1,
    background: 'transparent',
    border: 'none',
    outline: 'none',
    color: 'var(--text-primary)',
    fontSize: '12px'
  },
  clearSearchBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: 2,
    display: 'flex',
    alignItems: 'center',
    color: 'var(--text-secondary)'
  },
  projectDropdownList: {
    flex: 1,
    overflowY: 'auto',
    maxHeight: '260px',
    padding: '4px'
  },
  projectDropdownItem: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '7px 8px',
    borderRadius: '6px',
    border: 'none',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'background-color 0.15s ease',
    marginBottom: '2px'
  },
  projectDropdownEmpty: {
    padding: '16px',
    textAlign: 'center',
    fontSize: '11.5px',
    color: 'var(--text-secondary)'
  },
  dropdownDeleteBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '4px',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.75,
    marginLeft: 'auto'
  },
  projectDropdownFooter: {
    padding: '6px',
    borderTop: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--bg-app)'
  },
  browseDirectoryBtn: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'var(--bg-surface-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: '6px',
    color: 'var(--text-primary)',
    fontSize: '11.5px',
    fontWeight: 600,
    padding: '6px 10px',
    cursor: 'pointer'
  },
  selectTarget: {
    backgroundColor: 'transparent',
    color: 'var(--color-accent)',
    border: 'none',
    fontSize: '11.5px',
    fontWeight: 600,
    outline: 'none',
    cursor: 'pointer',
    maxWidth: '140px',
    textOverflow: 'ellipsis'
  },
  selectSmall: {
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-color)',
    borderRadius: '5px',
    padding: '3px 6px',
    fontSize: '11px',
    outline: 'none'
  },
  iconBtn: {
    backgroundColor: 'var(--bg-surface-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: '5px',
    padding: '3px 5px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  buildBtn: {
    backgroundColor: '#238636',
    color: '#ffffff',
    border: '1px solid rgba(240,246,252,0.2)',
    borderRadius: '5px',
    padding: '4px 10px',
    fontSize: '11.5px',
    fontWeight: 700,
    height: '28px',
    display: 'flex',
    alignItems: 'center',
    boxShadow: '0 2px 6px rgba(35, 134, 54, 0.3)',
    transition: 'all 0.15s ease',
    whiteSpace: 'nowrap'
  },
  flashBtn: {
    backgroundColor: '#9a6700',
    color: '#ffffff',
    border: '1px solid #d29922',
    borderRadius: '5px',
    padding: '4px 10px',
    fontSize: '11.5px',
    fontWeight: 700,
    height: '28px',
    display: 'flex',
    alignItems: 'center',
    boxShadow: '0 0 8px rgba(210, 153, 34, 0.3)',
    transition: 'all 0.15s ease',
    whiteSpace: 'nowrap'
  },
  downloadBtn: {
    backgroundColor: 'var(--bg-surface-secondary)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-color)',
    borderRadius: '5px',
    padding: '4px 8px',
    fontSize: '11px',
    fontWeight: 600,
    height: '28px',
    display: 'flex',
    alignItems: 'center',
    transition: 'all 0.15s ease',
    cursor: 'pointer',
    whiteSpace: 'nowrap'
  },
  debugBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'rgba(240, 136, 62, 0.15)',
    border: '1px solid #f0883e',
    borderRadius: '5px',
    color: '#ffa657',
    fontSize: '11.5px',
    fontWeight: 700,
    padding: '4px 10px',
    cursor: 'pointer',
    letterSpacing: '0.3px',
    height: '28px',
    boxShadow: '0 0 8px rgba(240, 136, 62, 0.25)',
    transition: 'all 0.15s ease',
    whiteSpace: 'nowrap'
  },
  simBtn: {
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-surface-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: '5px',
    padding: '4px 8px',
    fontSize: '11px',
    fontWeight: 600,
    height: '28px',
    display: 'flex',
    alignItems: 'center',
    transition: 'all 0.15s ease',
    whiteSpace: 'nowrap'
  },
  hwBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: 'rgba(46, 160, 67, 0.15)',
    border: '1px solid rgba(46, 160, 67, 0.4)',
    padding: '2px 6px',
    borderRadius: '5px',
    fontSize: '10.5px',
    whiteSpace: 'nowrap'
  },
  hwBadgeOff: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--border-subtle)',
    padding: '2px 6px',
    borderRadius: '5px',
    fontSize: '10.5px'
  },
  jobStatusIndicator: {
    marginRight: '4px'
  },
  statusTag: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '3px 8px',
    borderRadius: '10px',
    fontSize: '11px',
    fontWeight: 600,
    border: '1px solid'
  }
};
