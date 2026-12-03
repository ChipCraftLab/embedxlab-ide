import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  BuildJob,
  CompilerDiagnostic,
  MbedTarget,
  ProjectFile,
  ProjectMetadata
} from './types';
import {
  connectWebSocket,
  connectSerialWebSocket,
  createProject,
  createDirectory,
  deleteProjectFile,
  renameProjectFile,
  detectBoard,
  fetchBuildJob,
  fetchProject,
  fetchProjects,
  fetchTargets,
  flashProject,
  saveFile,
  triggerBuild,
  updateProjectSettings,
  fetchIncludeFileContent,
  loadExampleProject
} from './api';
import { sendAIChat } from './api';
import { HeaderBar } from './components/HeaderBar';
import { ProjectTree } from './components/ProjectTree';
import { MonacoEditorComponent, MonacoEditorHandle } from './components/MonacoEditor';
import { BuildOutputPanel } from './components/BuildOutputPanel';
import { NewProjectModal } from './components/NewProjectModal';
import { ExampleGalleryModal } from './components/ExampleGalleryModal';
import { AuthModal, AuthUser } from './components/AuthModal';
import { LoginPage } from './components/LoginPage';
import { FuturisticLandingPage } from './components/Landing/FuturisticLandingPage';
import { LogoutFeedbackModal } from './components/Modals/LogoutFeedbackModal';
import { SaveAsModal } from './components/SaveAsModal';
import { UartTerminalPanel } from './components/UartTerminalPanel';
import { HelpDocumentationModal } from './components/HelpDocumentationModal';
import { PackageManagerModal } from './components/PackageManagerModal';
import { LearningHubPage } from './components/LearningHubPage';
import { ThemeSelectorModal, applyThemeToDOM } from './components/ThemeSelectorModal';
import { GitHubAuthModal } from './components/GitHubAuthModal';
import { GitControlDrawer } from './components/GitControlDrawer';
import { DebugControlBar, DebugState } from './components/DebugControlBar';
import { DebugPanel } from './components/DebugPanel';
import { SvdRegisterView } from './components/SvdRegisterView';
import { MemoryMapViewer } from './components/MemoryMapViewer';
import { MemoryViewer } from './components/HardwareTooling/MemoryViewer';
import { InteractiveTerminal } from './components/Terminal/InteractiveTerminal';
import { SerialPlotter } from './components/SerialPlotter';
import { webHardwareService } from './services/webHardwareService';
import { AIChatPanel } from './components/AIChat/AIChatPanel';
import { AISettingsModal } from './components/AISettingsModal';
import { AIAutoFixModal, AIFixResult } from './components/AIAutoFixModal';
import { ProjectSettingsModal } from './components/ProjectSettingsModal';
import { PartitionTableModal } from './components/Modals/PartitionTableModal';
import { DeleteProjectModal } from './components/Modals/DeleteProjectModal';
import { ProjectBrowserModal } from './components/Modals/ProjectBrowserModal';
import { AdminPanelModal } from './components/Modals/AdminPanelModal';
import { SuperAdminSuiteModal } from './components/Modals/SuperAdminSuiteModal';
import { FeatureFlagProvider, useFeatureFlags } from './contexts/FeatureFlagContext';
import { LegalModal, LegalTab } from './components/Modals/LegalModal';
import { GlobalSearchPane } from './components/Search/GlobalSearchPane';
import { BreadcrumbsBar } from './components/Editor/BreadcrumbsBar';
import { ActivityBar, ActivityTab } from './components/Sidebar/ActivityBar';
import { BoardManagerDrawer } from './components/Drawers/BoardManagerDrawer';
import { LibraryManagerDrawer } from './components/Drawers/LibraryManagerDrawer';
import { fetchProjectLibraries } from './api';
import { webSerialEspFlasher } from './services/webSerialEspFlasher';
import { ChevronDown, ChevronUp, Bug, Activity, HardDrive, Cpu as SvdIcon, GitBranch, Sparkles, Terminal as TerminalIcon, AlertTriangle } from 'lucide-react';
import { FrameworkType, ThemePreset } from './types';
import { fetchUserSettings } from './api';

const AppContent: React.FC = () => {
  const { isFeatureEnabled, maintenance } = useFeatureFlags();
  const [projects, setProjects] = useState<ProjectMetadata[]>([]);
  const [activeProject, setActiveProject] = useState<ProjectMetadata | null>(null);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [openFiles, setOpenFiles] = useState<string[]>([]);
  const [activeFilePath, setActiveFilePath] = useState<string | null>(null);
  const [activeFileContent, setActiveFileContent] = useState<string>('');

  const [targets, setTargets] = useState<MbedTarget[]>([]);
  const [activeTarget, setActiveTarget] = useState<string>('NUCLEO_F401RE');
  const [buildType, setBuildType] = useState<'Develop' | 'Debug' | 'Release'>('Develop');

  const [activeJob, setActiveJob] = useState<BuildJob | null>(null);
  const [selectedDiagnostic, setSelectedDiagnostic] = useState<CompilerDiagnostic | null>(null);
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [isProjectBrowserOpen, setIsProjectBrowserOpen] = useState(false);
  const [isExampleModalOpen, setIsExampleModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSaveAsModalOpen, setIsSaveAsModalOpen] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [isPackageManagerOpen, setIsPackageManagerOpen] = useState(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [isGitHubModalOpen, setIsGitHubModalOpen] = useState(false);
  const [isAIChatOpen, setIsAIChatOpen] = useState(false);
  const [isAISettingsOpen, setIsAISettingsOpen] = useState(false);
  const [isProjectSettingsOpen, setIsProjectSettingsOpen] = useState(false);
  const [isPartitionTableOpen, setIsPartitionTableOpen] = useState(false);
  const [isDeleteProjectOpen, setIsDeleteProjectOpen] = useState(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<ProjectMetadata | null>(null);
  const [aiInitialPrompt, setAiInitialPrompt] = useState<string | null>(null);
  const [aiAutocompleteEnabled, setAiAutocompleteEnabled] = useState<boolean>(() => {
    try { return localStorage.getItem('embedxlab_ai_autocomplete') !== 'false'; } catch { return true; }
  });
  // AI Auto-Fix modal state
  const [isAutoFixOpen, setIsAutoFixOpen] = useState(false);
  const [autoFixLoading, setAutoFixLoading] = useState(false);
  const [autoFixResult, setAutoFixResult] = useState<AIFixResult | null>(null);
  const [autoFixError, setAutoFixError] = useState<string | null>(null);
  const [autoFixFilePath, setAutoFixFilePath] = useState<string>('');
  const [autoFixOriginalCode, setAutoFixOriginalCode] = useState<string>('');
  const [helpModalTab, setHelpModalTab] = useState<'getting-started' | 'supported-boards' | 'examples' | 'shortcuts' | 'about'>('getting-started');
  const [currentTheme, setCurrentTheme] = useState<ThemePreset>(() => {
    try {
      return (localStorage.getItem('embedxlab_theme') as ThemePreset) || 'dark';
    } catch {
      return 'dark';
    }
  });
  const [accentColor, setAccentColor] = useState<string>(() => {
    try {
      return localStorage.getItem('embedxlab_accent') || '#58a6ff';
    } catch {
      return '#58a6ff';
    }
  });
  const [editorFontSize, setEditorFontSize] = useState<number>(13);
  const [editorTabSize, setEditorTabSize] = useState<number>(4);
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem('embedxlab_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  // Authentication & Landing page view mode: 'landing' | 'login' | 'ide'
  const [viewMode, setViewMode] = useState<'landing' | 'login' | 'ide'>(() => {
    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        if (params.get('verified') !== null) {
          return 'login';
        }
      }
      const saved = localStorage.getItem('embedxlab_user');
      return saved ? 'ide' : 'landing';
    } catch {
      return 'landing';
    }
  });
  const [isLogoutFeedbackOpen, setIsLogoutFeedbackOpen] = useState(false);
  const [lastLoggedOutUsername, setLastLoggedOutUsername] = useState<string>('');

  const [isFlashing, setIsFlashing] = useState(false);
  const [connectedBoard, setConnectedBoard] = useState<{ connected: boolean; drive?: string; boardName?: string; comPort?: string } | null>(null);
  type BottomTab = 'output' | 'terminal' | 'serial' | 'plotter' | 'map' | 'memory' | 'svd' | 'debug';
  const [activeBottomTab, setActiveBottomTab] = useState<BottomTab>('output');
  const [sidebarTab, setSidebarTab] = useState<ActivityTab>('explorer');
  const [installedLibsCount, setInstalledLibsCount] = useState<number>(0);
  const [serialDataStream, setSerialDataStream] = useState<string[]>([]);
  const [debugError, setDebugError] = useState<string | null>(null);
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<LegalTab>('terms');

  useEffect(() => {
    // Apply local storage theme immediately
    applyThemeToDOM(currentTheme, accentColor);

    fetchUserSettings()
      .then((s) => {
        if (s) {
          const th = s.theme || 'dark';
          const ac = s.accentColor || '#58a6ff';
          setCurrentTheme(th);
          setAccentColor(ac);
          if (s.editorFontSize) setEditorFontSize(s.editorFontSize);
          if (s.editorTabSize) setEditorTabSize(s.editorTabSize);
          applyThemeToDOM(th, ac);
        }
      })
      .catch(() => { });
  }, []);

  // Hardware Debugger State
  const [debugState, setDebugState] = useState<DebugState>({
    isActive: false,
    isPaused: false,
    registers: {},
    variables: [],
    callStack: [],
    breakpoints: []
  });
  const [debugLogs, setDebugLogs] = useState<string[]>([]);
  const debugWsRef = useRef<WebSocket | null>(null);

  // Resizable Panes State
  const [sidebarWidth, setSidebarWidth] = useState<number>(240);
  const [bottomHeight, setBottomHeight] = useState<number>(240);
  const [isSidebarVisible, setIsSidebarVisible] = useState<boolean>(true);
  const [isBottomVisible, setIsBottomVisible] = useState<boolean>(true);

  const editorHandleRef = useRef<MonacoEditorHandle>(null);

  // Load initial targets, projects, and detect hardware board
  useEffect(() => {
    async function loadInitialData() {
      try {
        const targetData = await fetchTargets();
        setTargets(targetData.targets);

        let hasToken = false;
        try { hasToken = !!localStorage.getItem('embedxlab_token'); } catch { }
        if (hasToken) {
          const projectList = await fetchProjects();
          setProjects(projectList);

          if (projectList.length > 0) {
            loadProjectDetails(projectList[0].id);
          }
        }

        const board = await detectBoard();
        setConnectedBoard(board);
      } catch (err) {
        console.error('Failed to load initial server data:', err);
      }
    }
    loadInitialData();

    // Poll board status periodically
    const interval = setInterval(async () => {
      try {
        const board = await detectBoard();
        setConnectedBoard(board);
      } catch {
        // ignore
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [authUser?.id]);

  // Connect WebSocket for live build output & state
  useEffect(() => {
    if (!authUser) return;
    const ws = connectWebSocket(
      (jobId, chunk) => {
        setActiveJob((prev) => {
          if (!prev) {
            return {
              id: jobId,
              projectId: activeProject?.id || '',
              projectName: activeProject?.name || 'Project',
              target: activeTarget,
              buildType,
              status: 'building',
              createdAt: new Date().toISOString(),
              outputLog: chunk,
              diagnostics: [],
              artifacts: []
            };
          }
          if (prev.id !== jobId && prev.status !== 'building') return prev;
          return {
            ...prev,
            id: jobId,
            outputLog: prev.id === jobId ? prev.outputLog + chunk : chunk
          };
        });
      },
      (job) => {
        setActiveJob(job);
      }
    );

    return () => {
      ws.close();
    };
  }, [authUser?.id, activeProject, activeTarget, buildType]);

  // Connect WebSocket for live Serial / UART Telemetry stream
  useEffect(() => {
    if (!authUser) return;
    // 1. Local backend WebSocket stream
    const ws = connectSerialWebSocket(
      (chunk) => {
        setSerialDataStream((prev) => {
          const updated = [...prev, chunk];
          return updated.slice(-200);
        });
      },
      (status) => {
        if (status.isOpen) {
          setConnectedBoard((prev) => prev ? { ...prev, connected: true, comPort: status.portPath } : { connected: true, comPort: status.portPath });
        }
      }
    );

    // 2. Web Serial global stream
    const handleWebSerialData = (chunk: string) => {
      setSerialDataStream((prev) => {
        const updated = [...prev, chunk];
        return updated.slice(-200);
      });
    };
    webHardwareService.subscribe(handleWebSerialData);

    return () => {
      ws.close();
      webHardwareService.unsubscribe(handleWebSerialData);
    };
  }, []);

  // Setup global event listeners for Monaco context menu actions and other global events
  useEffect(() => {
    const handleExplain = (e: any) => {
      const { code, filePath: fp } = e.detail || {};
      setAiInitialPrompt(`Explain this code snippet from ${fp || 'editor'}:\n\`\`\`cpp\n${code}\n\`\`\``);
      setIsAIChatOpen(true);
    };

    const handleRefactor = (e: any) => {
      const { code, filePath: fp } = e.detail || {};
      setAiInitialPrompt(`Optimize and refactor this embedded code for ${activeTarget} (${fp || 'editor'}):\n\`\`\`cpp\n${code}\n\`\`\``);
      setIsAIChatOpen(true);
    };

    window.addEventListener('embedxlab:ai-explain', handleExplain);
    window.addEventListener('embedxlab:ai-refactor', handleRefactor);
    window.addEventListener('embedxlab:open-file', handleOpenFileEvent as any);

    return () => {
      window.removeEventListener('embedxlab:ai-explain', handleExplain);
      window.removeEventListener('embedxlab:ai-refactor', handleRefactor);
      window.removeEventListener('embedxlab:open-file', handleOpenFileEvent as any);
    };
  }, [activeProject, activeFilePath, activeTarget]);

  const handleOpenFileEvent = (e: CustomEvent<{ filePath: string }>) => {
    if (e.detail?.filePath && e.detail.filePath !== activeFilePath) {
      handleSelectFile(e.detail.filePath);
    }
  };

  // Load project files and metadata
  const loadProjectDetails = async (projectId: string, keepActiveFile?: string) => {
    try {
      const data = await fetchProject(projectId);
      setActiveProject(data.metadata);
      setFiles(data.files);
      setActiveTarget(data.metadata.target);
      setBuildType(data.metadata.buildType);

      const targetFileToOpen = keepActiveFile || activeFilePath;
      const matched = targetFileToOpen ? findFileInTree(data.files, targetFileToOpen) : null;

      if (matched) {
        setActiveFilePath(matched.path);
        setActiveFileContent(matched.content || '');
        setOpenFiles(prev => prev.includes(matched.path) ? prev : [...prev, matched.path]);
      } else {
        const primarySource = findFileInTree(data.files, 'main.cpp') ||
          findFileInTree(data.files, 'main.c') ||
          findFileInTree(data.files, 'main.py') ||
          findFileInTree(data.files, 'sketch.ino');
        if (primarySource) {
          setActiveFilePath(primarySource.path);
          setActiveFileContent(primarySource.content || '');
          setOpenFiles([primarySource.path]);
        } else if (data.files.length > 0 && !data.files[0].isDir) {
          setActiveFilePath(data.files[0].path);
          setActiveFileContent(data.files[0].content || '');
          setOpenFiles([data.files[0].path]);
        }
      }

      // Fetch installed libraries count for activity bar badge
      fetchProjectLibraries(projectId)
        .then(libs => setInstalledLibsCount(libs.length))
        .catch(() => setInstalledLibsCount(0));
    } catch (err) {
      console.error(`Error loading project ${projectId}:`, err);
    }
  };

  const handleCloseProject = () => {
    setActiveProject(null);
    setActiveFilePath(null);
    setActiveFileContent('');
    setOpenFiles([]);
    setFiles([]);
    setActiveJob(null);
  };

  const handleSelectProject = (projectId: string) => {
    if (!projectId) {
      handleCloseProject();
      return;
    }
    setOpenFiles([]);
    loadProjectDetails(projectId);
  };

  const findFileInTree = (nodes: ProjectFile[], filePath: string): ProjectFile | null => {
    for (const node of nodes) {
      if (!node.isDir && (node.path === filePath || node.name === filePath)) return node;
      if (node.isDir && node.children) {
        const found = findFileInTree(node.children, filePath);
        if (found) return found;
      }
    }
    return null;
  };

  // --- FILE & DIRECTORY CRUD HANDLERS ---
  const handleSelectFile = async (filePath: string) => {
    if (!activeProject) return;

    if (activeFilePath && activeFilePath !== filePath && !activeFilePath.startsWith('mbed-os/')) {
      await saveFile(activeProject.id, activeFilePath, activeFileContent);
    }

    const selected = findFileInTree(files, filePath);
    if (selected && !selected.isDir) {
      setActiveFilePath(selected.path);
      setActiveFileContent(selected.content || '');
      setSelectedDiagnostic(null);

      // Add to openFiles tabs adjacent to active tab if not already present
      setOpenFiles(prev => {
        if (prev.includes(selected.path)) return prev;
        const currIdx = prev.indexOf(activeFilePath || '');
        if (currIdx !== -1) {
          const next = [...prev];
          next.splice(currIdx + 1, 0, selected.path);
          return next;
        }
        return [...prev, selected.path];
      });
    }
  };

  const handleSelectIncludeFile = async (includePath: string, fileName: string) => {
    if (!activeProject) return;
    try {
      const content = await fetchIncludeFileContent(includePath);
      setActiveFilePath(includePath);
      setActiveFileContent(content);
      setSelectedDiagnostic(null);

      setOpenFiles(prev => {
        if (prev.includes(includePath)) return prev;
        const currIdx = prev.indexOf(activeFilePath || '');
        if (currIdx !== -1) {
          const next = [...prev];
          next.splice(currIdx + 1, 0, includePath);
          return next;
        }
        return [...prev, includePath];
      });
    } catch (err) {
      console.error('Failed to load include file:', err);
    }
  };

  const handleCloseTab = async (tabPath: string) => {
    if (!activeProject) return;

    // Save active file before closing if writable
    if (tabPath === activeFilePath && !tabPath.startsWith('mbed-os/')) {
      try {
        await saveFile(activeProject.id, tabPath, activeFileContent);
      } catch (_) { }
    }

    const idx = openFiles.indexOf(tabPath);
    const remaining = openFiles.filter(f => f !== tabPath);
    setOpenFiles(remaining);

    // If closing active file, switch to adjacent tab
    if (activeFilePath === tabPath) {
      if (remaining.length > 0) {
        const nextFile = idx > 0 ? remaining[idx - 1] : remaining[0];
        if (nextFile.startsWith('mbed-os/') || nextFile.startsWith('project-include/')) {
          try {
            const content = await fetchIncludeFileContent(nextFile);
            setActiveFilePath(nextFile);
            setActiveFileContent(content);
          } catch (_) { }
        } else {
          const node = findFileInTree(files, nextFile);
          setActiveFilePath(nextFile);
          setActiveFileContent(node?.content || '');
        }
      } else {
        setActiveFilePath(null);
        setActiveFileContent('');
      }
    }
  };

  const handleSaveFile = async () => {
    if (!activeProject || !activeFilePath || activeFilePath.startsWith('mbed-os/')) return;
    try {
      await saveFile(activeProject.id, activeFilePath, activeFileContent);
    } catch (err) {
      console.error('Failed to save file:', err);
    }
  };

  const handleCreateFile = async (filePath: string) => {
    if (!activeProject) return;
    try {
      const initialContent = filePath.endsWith('.h') || filePath.endsWith('.hpp')
        ? '#ifndef HEADER_H\n#define HEADER_H\n\n#include "mbed.h"\n\n#endif\n'
        : '#include "mbed.h"\n\n';
      await saveFile(activeProject.id, filePath, initialContent);
      setOpenFiles(prev => prev.includes(filePath) ? prev : [...prev, filePath]);
      await loadProjectDetails(activeProject.id, filePath);
    } catch (err) {
      console.error('Failed to create file:', err);
    }
  };

  const handleCreateFolder = async (folderPath: string) => {
    if (!activeProject) return;
    try {
      await createDirectory(activeProject.id, folderPath);
      await loadProjectDetails(activeProject.id, activeFilePath || undefined);
    } catch (err) {
      console.error('Failed to create directory:', err);
    }
  };

  const handleDeletePath = async (targetPath: string) => {
    if (!activeProject) return;
    try {
      await deleteProjectFile(activeProject.id, targetPath);
      const remaining = openFiles.filter(f => f !== targetPath && !f.startsWith(targetPath + '/'));
      setOpenFiles(remaining);

      if (activeFilePath === targetPath || activeFilePath?.startsWith(targetPath + '/')) {
        if (remaining.length > 0) {
          const nextFile = remaining[0];
          const node = findFileInTree(files, nextFile);
          setActiveFilePath(nextFile);
          setActiveFileContent(node?.content || '');
        } else {
          setActiveFilePath(null);
          setActiveFileContent('');
        }
      }
      await loadProjectDetails(activeProject.id);
    } catch (err) {
      console.error('Failed to delete path:', err);
    }
  };

  const handleRenamePath = async (oldPath: string, newPath: string) => {
    if (!activeProject) return;
    try {
      await renameProjectFile(activeProject.id, oldPath, newPath);
      const nextActive = activeFilePath === oldPath ? newPath : activeFilePath;
      await loadProjectDetails(activeProject.id, nextActive || undefined);
    } catch (err) {
      console.error('Failed to rename path:', err);
    }
  };

  const handleEditorChange = (newContent: string) => {
    setActiveFileContent(newContent);
  };

  const handleTargetChange = async (targetId: string) => {
    setActiveTarget(targetId);
    if (activeProject) {
      await updateProjectSettings(activeProject.id, targetId, buildType);
    }
  };

  const handleBuildTypeChange = async (type: 'Develop' | 'Debug' | 'Release') => {
    setBuildType(type);
    if (activeProject) {
      await updateProjectSettings(activeProject.id, activeTarget, type);
    }
  };

  const handleLoginSuccess = (user: AuthUser, token: string) => {
    setAuthUser(user);
    setViewMode('ide');
    setIsLogoutFeedbackOpen(false);
    try {
      localStorage.setItem('embedxlab_user', JSON.stringify(user));
      localStorage.setItem('embedxlab_token', token);
    } catch { }
  };

  const handleLogout = () => {
    if (authUser) {
      setLastLoggedOutUsername(authUser.name || authUser.username || '');
    }
    setAuthUser(null);
    setViewMode('landing');
    setIsLogoutFeedbackOpen(true);
    try {
      localStorage.removeItem('embedxlab_user');
      localStorage.removeItem('embedxlab_token');
    } catch { }
  };

  const handleQuickDemo = async () => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'demo', password: 'demo' })
      });
      const data = await res.json();
      if (data.success && data.user && data.token) {
        handleLoginSuccess(data.user, data.token);
      } else {
        setViewMode('login');
      }
    } catch {
      setViewMode('login');
    }
  };

  const handleSaveAs = async (newFileName: string) => {
    if (!activeProject) return;
    try {
      await saveFile(activeProject.id, newFileName, activeFileContent);
      await loadProjectDetails(activeProject.id, newFileName);
    } catch (err) {
      console.error('Failed to save file as:', err);
    }
  };

  const handleCreateProject = async (
    name: string,
    target: string,
    bType: 'Develop' | 'Debug' | 'Release' = 'Develop',
    framework: FrameworkType = 'mbed',
    templateChoice: 'standard' | 'empty' = 'standard'
  ) => {
    try {
      const newProj = await createProject(name, target, bType, framework, templateChoice);
      const updatedProjects = await fetchProjects();
      setProjects(updatedProjects);
      await loadProjectDetails(newProj.id);
    } catch (err) {
      console.error('Failed to create project:', err);
    }
  };

  const handleBuild = async () => {
    if (!activeProject) return;

    if (activeFilePath) {
      await saveFile(activeProject.id, activeFilePath, activeFileContent);
    }

    try {
      setActiveBottomTab('output');
      setIsBottomVisible(true);
      const job = await triggerBuild(activeProject.id, activeTarget, buildType);
      setActiveJob(job);

      const pollInterval = setInterval(async () => {
        try {
          const latest = await fetchBuildJob(job.id);
          setActiveJob(latest);
          if (latest.status === 'successful' || latest.status === 'failed') {
            clearInterval(pollInterval);
          }
        } catch {
          clearInterval(pollInterval);
        }
      }, 800);

      setTimeout(() => clearInterval(pollInterval), 15000);
    } catch (err) {
      console.error('Failed to trigger build:', err);
    }
  };

  const handleAutoFixAll = async () => {
    if (!activeJob || !activeFilePath || !activeProject) return;
    const errors = activeJob.diagnostics.filter(d => d.severity === 'error');
    if (errors.length === 0) return;

    setAutoFixFilePath(activeFilePath);
    setAutoFixOriginalCode(activeFileContent);
    setAutoFixResult(null);
    setAutoFixError(null);
    setAutoFixLoading(true);
    setIsAutoFixOpen(true);
    setIsBottomVisible(true);

    const errorSummary = errors
      .map(d => `  Line ${d.line}, Col ${d.column}: [${d.severity.toUpperCase()}] ${d.message}`)
      .join('\n');

    /**
     * Robust JSON extractor — handles all AI response styles:
     * - Raw JSON
     * - ```json ... ``` wrapped
     * - JSON embedded inside prose
     * - Mismatched escape sequences
     */
    const extractJSON = (raw: string): { fixedCode: string; explanation: string; errorsAddressed: string[] } | null => {
      // Strategy A: find the outermost { ... } block
      const firstBrace = raw.indexOf('{');
      const lastBrace = raw.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace > firstBrace) {
        const candidate = raw.slice(firstBrace, lastBrace + 1);
        // Strategy A: try direct parse
        try {
          const parsed = JSON.parse(candidate);
          if (parsed && typeof parsed.fixedCode === 'string') return parsed;
        } catch (_) { }
        // Strategy B: scan and fix unescaped control chars inside JSON string values
        try {
          let result = '';
          let inString = false;
          let escape = false;
          for (let i = 0; i < candidate.length; i++) {
            const ch = candidate[i];
            if (escape) { result += ch; escape = false; continue; }
            if (ch === '\\') { result += ch; escape = true; continue; }
            if (ch === '"') { inString = !inString; result += ch; continue; }
            if (inString) {
              // Escape bare control chars that break JSON
              if (ch === '\n') { result += '\\n'; continue; }
              if (ch === '\r') { result += '\\r'; continue; }
              if (ch === '\t') { result += '\\t'; continue; }
            }
            result += ch;
          }
          const parsed = JSON.parse(result);
          if (parsed && typeof parsed.fixedCode === 'string') return parsed;
        } catch (_) { }
      }
      return null;
    };

    /**
     * Fallback code extractor — looks for ```cpp / ```c / ``` fences
     */
    const extractCodeFence = (raw: string): string | null => {
      const match = raw.match(/```(?:cpp|c|cxx|h)?\n([\s\S]+?)```/);
      return match ? match[1].trim() : null;
    };

    // Strategy 1: Ask AI for structured JSON
    const jsonQuery = [
      `You are an expert embedded C/C++ engineer. Fix this build failure for target: ${activeTarget}.`,
      ``,
      `COMPILER ERRORS:`,
      errorSummary,
      ``,
      `SOURCE FILE (${activeFilePath.split(/[/\\]/).pop()}):`,
      '```cpp',
      activeFileContent,
      '```',
      ``,
      `Respond with ONLY this JSON object — no prose, no markdown, no extra text before or after:`,
      `{"fixedCode":"<entire corrected file as a single JSON string>","explanation":"<1-2 sentence summary>","errorsAddressed":["<error1>","<error2>"]}`,
    ].join('\n');

    try {
      const resp = await sendAIChat(
        jsonQuery,
        { target: activeTarget, framework: activeProject.framework, filePath: activeFilePath },
        [],
        undefined,
        undefined
      );
      const raw = resp.message || '';

      // Try JSON extraction first
      const parsed = extractJSON(raw);
      if (parsed && parsed.fixedCode.trim()) {
        // Unescape literal \n sequences if they came through as escaped
        const code = parsed.fixedCode.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\r/g, '');
        setAutoFixResult({
          fixedCode: code,
          explanation: parsed.explanation || 'AI fixed the compiler errors.',
          errorsAddressed: parsed.errorsAddressed || []
        });
        setAutoFixLoading(false);
        return;
      }

      // Fallback: extract code from a ```cpp fence in the response
      const fenceCode = extractCodeFence(raw);
      if (fenceCode && fenceCode.trim()) {
        setAutoFixResult({
          fixedCode: fenceCode,
          explanation: 'AI returned corrected code (extracted from code block).',
          errorsAddressed: errors.map(e => `L${e.line}: ${e.message.slice(0, 60)}`)
        });
        setAutoFixLoading(false);
        return;
      }

      // Strategy 2 fallback: ask with a simpler code-only prompt
      const codeQuery = [
        `You are an expert embedded C/C++ engineer.`,
        `Fix ALL compiler errors below and return the ENTIRE corrected source file inside a single \`\`\`cpp ... \`\`\` code block. Nothing else.`,
        ``,
        `ERRORS:`,
        errorSummary,
        ``,
        `FILE (${activeFilePath.split(/[/\\]/).pop()}):`,
        '```cpp',
        activeFileContent,
        '```',
      ].join('\n');

      const resp2 = await sendAIChat(
        codeQuery,
        { target: activeTarget, framework: activeProject.framework, filePath: activeFilePath },
        [],
        undefined,
        undefined
      );
      const raw2 = resp2.message || '';
      const fenceCode2 = extractCodeFence(raw2);
      if (fenceCode2 && fenceCode2.trim()) {
        setAutoFixResult({
          fixedCode: fenceCode2,
          explanation: 'AI returned corrected code.',
          errorsAddressed: errors.map(e => `L${e.line}: ${e.message.slice(0, 60)}`)
        });
      } else if (raw2.trim()) {
        // Last resort: use raw response as-is if it looks like code
        setAutoFixResult({
          fixedCode: raw2.trim(),
          explanation: 'AI returned corrected code (raw).',
          errorsAddressed: []
        });
      } else {
        throw new Error('AI did not return recognizable code in any format');
      }
    } catch (err: any) {
      setAutoFixError(err.message || 'AI failed to produce a valid fix. Check your AI provider settings.');
    } finally {
      setAutoFixLoading(false);
    }
  };

  const handleAutoFixApply = async (fixedCode: string) => {
    if (!activeProject || !activeFilePath) return;
    // 1. Update the editor immediately
    editorHandleRef.current?.replaceContent(fixedCode);
    setActiveFileContent(fixedCode);
    // 2. Save the fixed code to disk
    try {
      await saveFile(activeProject.id, activeFilePath, fixedCode);
    } catch (err) {
      console.warn('Auto-fix applied to editor but save failed:', err);
    }
    setIsAutoFixOpen(false);
    // 3. Automatically re-trigger build so user can see if fix worked
    await handleBuild();
  };

  const handleFlash = async () => {
    if (!activeProject) return;
    setIsFlashing(true);

    try {
      // 1. Attempt local server hardware flash
      const res = await flashProject(activeProject.id, activeTarget);
      setActiveJob((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          outputLog: prev.outputLog + `\n\n⚡ [LOCAL HARDWARE FLASH] ${res.message}\n`
        };
      });
      setActiveBottomTab('output');
      setIsBottomVisible(true);
    } catch (localErr: any) {
      // 2. Fallback to In-Browser Web Direct Flashing (for Cloud deployments!)
      if (webHardwareService.isFileSystemAccessSupported() && activeJob && activeJob.artifacts.length > 0) {
        try {
          const binArtifact = activeJob.artifacts.find(a => a.name.endsWith('.bin')) || activeJob.artifacts[0];
          const binRes = await fetch(`/api/build/${activeJob.id}/artifacts/${binArtifact.name}`);
          const arrayBuffer = await binRes.arrayBuffer();

          const webRes = await webHardwareService.flashFirmwareDirect(
            arrayBuffer,
            activeTarget,
            (msg) => {
              setActiveJob((prev) => prev ? { ...prev, outputLog: prev.outputLog + `\n🌐 [CLOUD WEB FLASH] ${msg}` } : prev);
            }
          );

          setActiveJob((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              outputLog: prev.outputLog + (webRes.success ? `\n\n⚡ [CLOUD WEB FLASH] ${webRes.message}\n` : `\n\n❌ [CLOUD WEB FLASH ERROR] ${webRes.message}\n`)
            };
          });
          setActiveBottomTab('output');
          setIsBottomVisible(true);
        } catch (webErr: any) {
          setActiveJob((prev) => prev ? { ...prev, outputLog: prev.outputLog + `\n\n❌ [FLASH ERROR] ${webErr.message}\n` } : prev);
        }
      } else {
        setActiveJob((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            outputLog: prev.outputLog + `\n\n❌ [HARDWARE FLASH ERROR] ${localErr.message}\n`
          };
        });
        setActiveBottomTab('output');
      }
    } finally {
      setIsFlashing(false);
    }
  };

  const handleWebSerialFlash = async () => {
    if (!activeProject || !activeJob || activeJob.artifacts.length === 0) return;
    setIsFlashing(true);
    setActiveBottomTab('output');
    setIsBottomVisible(true);

    try {
      const binArtifact = activeJob.artifacts.find(a => a.name.endsWith('.bin')) || activeJob.artifacts[0];
      const binRes = await fetch(`/api/build/${activeJob.id}/artifacts/${binArtifact.name}`);
      const arrayBuffer = await binRes.arrayBuffer();
      const uint8 = new Uint8Array(arrayBuffer);

      const isEsp8266 = activeTarget.toUpperCase().includes('ESP8266');
      const flashOffset = isEsp8266 ? 0x00000000 : 0x10000;

      setActiveJob(prev => prev ? {
        ...prev,
        outputLog: prev.outputLog + `\n\n🔌 [WEBSERIAL FLASH] Initializing direct in-browser flasher for ${activeTarget} (Base Offset: 0x${flashOffset.toString(16).toUpperCase()})...\n`
      } : prev);

      await webSerialEspFlasher.flashFiles(
        [{ offset: flashOffset, data: uint8, name: binArtifact.name }],
        115200,
        (progress) => {
          setActiveJob(prev => prev ? {
            ...prev,
            outputLog: prev.outputLog + `\n⚡ [WEBSERIAL] ${progress.message}`
          } : prev);
        }
      );
    } catch (err: any) {
      setActiveJob(prev => prev ? {
        ...prev,
        outputLog: prev.outputLog + `\n\n❌ [WEBSERIAL FLASH ERROR] ${err.message}\n`
      } : prev);
    } finally {
      setIsFlashing(false);
    }
  };

  // --- RESIZE SPLITTER DRAG HANDLERS ---
  const startResizingSidebar = useCallback((mouseDownEvent: React.MouseEvent) => {
    mouseDownEvent.preventDefault();
    const startX = mouseDownEvent.clientX;
    const startWidth = sidebarWidth;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const newWidth = Math.max(160, Math.min(600, startWidth + (moveEvent.clientX - startX)));
      setSidebarWidth(newWidth);
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }, [sidebarWidth]);

  const startResizingBottom = useCallback((mouseDownEvent: React.MouseEvent) => {
    mouseDownEvent.preventDefault();
    const startY = mouseDownEvent.clientY;
    const startHeight = bottomHeight;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const newHeight = Math.max(100, Math.min(window.innerHeight * 0.75, startHeight - (moveEvent.clientY - startY)));
      setBottomHeight(newHeight);
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }, [bottomHeight]);

  // --- GLOBAL KEYBOARD SHORTCUTS ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveFile();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setIsSidebarVisible(prev => !prev);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setIsBottomVisible(prev => !prev);
      } else if (e.key === 'F7' || ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'b')) {
        e.preventDefault();
        handleBuild();
      } else if (e.key === 'F9') {
        e.preventDefault();
        if (debugState.isActive) {
          handleToggleBreakpoint(cursorPosLine);
        } else {
          handleStartDebug();
        }
      } else if (e.key === 'F5') {
        e.preventDefault();
        if (debugState.isActive) {
          handleDebugContinue();
        } else {
          handleFlash();
        }
      } else if (e.key === 'F6' && debugState.isActive) {
        e.preventDefault();
        handleDebugPause();
      } else if (e.key === 'F10' && debugState.isActive) {
        e.preventDefault();
        handleDebugStepOver();
      } else if (e.key === 'F11' && !e.shiftKey && debugState.isActive) {
        e.preventDefault();
        handleDebugStepInto();
      } else if (e.key === 'F11' && e.shiftKey && debugState.isActive) {
        e.preventDefault();
        handleDebugStepOut();
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setIsExampleModalOpen(true);
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setIsAIChatOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeProject, activeFilePath, activeFileContent, activeTarget, buildType, debugState]);

  // Connect to Hardware Debugger WebSocket (mount once)
  useEffect(() => {
    const wsUrl = `ws://${window.location.hostname || 'localhost'}:3001/ws/debug`;
    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl);
      debugWsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'DEBUG_STATE' || msg.type === 'debug-state') {
            const st = msg.type === 'DEBUG_STATE' ? msg.state : (msg.data as DebugState);
            setDebugState(st);

            if (st.isActive && st.isPaused) {
              setActiveBottomTab('debug');
              setIsBottomVisible(true);

              // Automatically open the file where execution is paused
              if (st.currentFileFull) {
                // Use a standard backslash path for Windows
                const normalizedPath = st.currentFileFull.replace(/\//g, '\\');
                // We dispatch a custom event to trigger file selection to avoid stale closures in ws handler
                window.dispatchEvent(new CustomEvent('embedxlab:open-file', { detail: { filePath: normalizedPath } }));
              }
            }
            if (st.statusMessage?.startsWith('[ERROR]')) {
              setDebugError(st.statusMessage.replace('[ERROR] ', ''));
            }
          } else if (msg.type === 'DEBUG_OUTPUT') {
            setDebugLogs((prev) => [...prev.slice(-200), msg.data]);
          }
        } catch (e) {
          console.error('Error parsing debug WS message:', e);
        }
      };
    } catch (err) {
      console.warn('Debug WebSocket connection error:', err);
    }

    return () => {
      if (ws) ws.close();
    };
  }, []);

  const [cursorPosLine, setCursorPosLine] = useState<number>(1);

  const handleStartDebug = async () => {
    if (!activeProject || debugState.isActive) return;
    try {
      setDebugLogs([]);
      setActiveBottomTab('debug');
      setIsBottomVisible(true);
      const res = await fetch('http://localhost:3001/api/debug/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: activeProject.id, target: activeTarget })
      });
      const data = await res.json();
      if (data.state) setDebugState(data.state);
      else if (!data.success && data.error) {
        setDebugLogs((prev) => [...prev, `[DEBUG ERROR] ${data.error}`]);
      }
    } catch (err) {
      console.error('Failed to start debug session:', err);
    }
  };

  const handleStopDebug = async () => {
    try {
      setDebugState({
        isActive: false,
        isPaused: false,
        registers: {},
        variables: [],
        callStack: [],
        breakpoints: []
      });
      setDebugError(null);
      await fetch('http://localhost:3001/api/debug/stop', { method: 'POST' });
    } catch (err) {
      console.error('Failed to stop debug session:', err);
    }
  };

  const handleDebugContinue = () => {
    debugWsRef.current?.send(JSON.stringify({ type: 'CONTINUE' }));
  };

  const handleDebugPause = () => {
    debugWsRef.current?.send(JSON.stringify({ type: 'PAUSE' }));
  };

  const handleDebugStepOver = () => {
    debugWsRef.current?.send(JSON.stringify({ type: 'STEP_OVER' }));
  };

  const handleDebugStepInto = () => {
    debugWsRef.current?.send(JSON.stringify({ type: 'STEP_INTO' }));
  };

  const handleDebugStepOut = () => {
    debugWsRef.current?.send(JSON.stringify({ type: 'STEP_OUT' }));
  };

  const handleDebugRestart = () => {
    debugWsRef.current?.send(JSON.stringify({ type: 'RESTART' }));
  };

  const handleToggleBreakpoint = (line: number) => {
    if (!activeFilePath) return;
    const filename = activeFilePath.split(/[/\\]/).pop() || activeFilePath;
    const exists = debugState.breakpoints.some(
      (b) => (b.file === filename || activeFilePath.endsWith(b.file)) && b.line === line
    );

    debugWsRef.current?.send(JSON.stringify({
      type: exists ? 'REMOVE_BREAKPOINT' : 'ADD_BREAKPOINT',
      file: filename,
      line
    }));
  };

  const handleRemoveBreakpoint = (file: string, line: number) => {
    debugWsRef.current?.send(JSON.stringify({
      type: 'REMOVE_BREAKPOINT',
      file,
      line
    }));
  };

  const handleSendDebugCommand = (command: string) => {
    debugWsRef.current?.send(JSON.stringify({
      type: 'COMMAND',
      command
    }));
  };

  const handleSelectExample = async (example: any, boardOverride?: string, frameworkOverride?: any) => {
    try {
      const selectedTarget = boardOverride || example.target || activeTarget || 'NUCLEO_F401RE';
      const isEsp = selectedTarget.toUpperCase().includes('ESP8266') || selectedTarget.toUpperCase().includes('ESP32');
      const isAvr = selectedTarget.toUpperCase().startsWith('ARDUINO_');

      let selectedFw = (frameworkOverride || example.framework || (isEsp || isAvr ? 'arduino' : 'mbed')) as FrameworkType;
      if ((isEsp && !selectedTarget.toUpperCase().includes('ESP32') || isAvr) && selectedFw === 'mbed') {
        selectedFw = 'arduino';
      }

      const projectName = `Example: ${example.title.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim()}`;
      let newProj: ProjectMetadata;

      if (example.id) {
        newProj = await loadExampleProject(example.id, projectName, selectedTarget, selectedFw);
      } else {
        newProj = await createProject(projectName, selectedTarget, 'Develop', selectedFw, 'empty');
        const filename = example.language === 'python' ? 'main.py' : example.language === 'c' ? 'main.c' : 'main.cpp';
        await saveFile(newProj.id, filename, example.code);
      }

      // Sync active state immediately to the selected target and framework!
      setActiveTarget(newProj.target);
      setBuildType(newProj.buildType);
      const updatedProjects = await fetchProjects();
      setProjects(updatedProjects);
      setActiveJob(null);
      await loadProjectDetails(newProj.id);
    } catch (err) {
      console.error('Failed to open example project:', err);
    }
  };

  if (!authUser && viewMode === 'landing') {
    return (
      <>
        <FuturisticLandingPage
          onEnterLogin={() => setViewMode('login')}
          onQuickDemo={handleQuickDemo}
          onOpenLegal={(tab) => {
            setLegalModalTab(tab);
            setIsLegalModalOpen(true);
          }}
          onOpenHelpModal={() => {
            setHelpModalTab('getting-started');
            setIsHelpModalOpen(true);
          }}
        />
        <LogoutFeedbackModal
          isOpen={isLogoutFeedbackOpen}
          onClose={() => setIsLogoutFeedbackOpen(false)}
          onReLogin={() => {
            setIsLogoutFeedbackOpen(false);
            setViewMode('login');
          }}
          username={lastLoggedOutUsername}
        />
        {isLegalModalOpen && (
          <LegalModal
            isOpen={isLegalModalOpen}
            onClose={() => setIsLegalModalOpen(false)}
            initialTab={legalModalTab}
          />
        )}
        {isHelpModalOpen && (
          <HelpDocumentationModal
            isOpen={isHelpModalOpen}
            onClose={() => setIsHelpModalOpen(false)}
            initialTab={helpModalTab}
          />
        )}
      </>
    );
  }

  if (!authUser && viewMode === 'login') {
    return (
      <>
        <LoginPage
          onLoginSuccess={handleLoginSuccess}
          onBackToLanding={() => setViewMode('landing')}
          onOpenLegal={(tab) => {
            setLegalModalTab(tab);
            setIsLegalModalOpen(true);
          }}
        />
        {isLegalModalOpen && (
          <LegalModal
            isOpen={isLegalModalOpen}
            onClose={() => setIsLegalModalOpen(false)}
            initialTab={legalModalTab}
          />
        )}
      </>
    );
  }

  return (
    <div style={styles.appContainer}>
      <HeaderBar
        projects={projects}
        activeProject={activeProject}
        targets={targets}
        activeTarget={activeTarget}
        buildType={buildType}
        activeJob={activeJob}
        isFlashing={isFlashing}
        connectedBoard={connectedBoard}
        activeFilePath={activeFilePath}
        onSelectProject={handleSelectProject}
        onCloseProject={handleCloseProject}
        onDeleteProject={() => { setProjectToDelete(activeProject); setIsDeleteProjectOpen(true); }}
        onDeleteSpecificProject={(p) => { setProjectToDelete(p); setIsDeleteProjectOpen(true); }}
        onOpenProjectBrowser={() => setIsProjectBrowserOpen(true)}
        onNewProject={() => setIsNewProjectModalOpen(true)}
        onNewFile={() => handleCreateFile('new_file.cpp')}
        onNewFolder={() => handleCreateFolder('new_folder')}
        onSaveFile={handleSaveFile}
        onSaveAsFile={() => setIsSaveAsModalOpen(true)}
        onDeleteActiveFile={() => activeFilePath && handleDeletePath(activeFilePath)}
        onSelectExample={handleSelectExample}
        onOpenExamplesModal={() => setIsExampleModalOpen(true)}
        authUser={authUser}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onLogout={handleLogout}
        onUndo={() => editorHandleRef.current?.undo()}
        onRedo={() => editorHandleRef.current?.redo()}
        onFormatCode={() => editorHandleRef.current?.format()}
        onFind={() => editorHandleRef.current?.find()}
        onToggleSidebar={() => setIsSidebarVisible(!isSidebarVisible)}
        onToggleBottomTab={(tab) => {
          if (tab === 'build') setActiveBottomTab('output');
          else if (tab === 'uart') setActiveBottomTab('serial');
          else if (tab === 'debug') setActiveBottomTab('debug');
          setIsBottomVisible(true);
        }}
        onTargetChange={handleTargetChange}
        onBuildTypeChange={handleBuildTypeChange}
        onBuild={handleBuild}
        onFlash={handleFlash}
        onStartDebug={handleStartDebug}
        onStopDebug={handleStopDebug}
        isDebugging={debugState.isActive}
        onOpenPackageManager={() => setIsPackageManagerOpen(true)}
        onOpenThemeModal={() => setIsThemeModalOpen(true)}
        onOpenGitHubModal={() => setIsGitHubModalOpen(true)}
        onToggleAIChat={() => setIsAIChatOpen(!isAIChatOpen)}
        isAIChatOpen={isAIChatOpen}
        onOpenAISettings={() => setIsAISettingsOpen(true)}
        onOpenProjectSettings={() => setIsProjectSettingsOpen(true)}
        onOpenPartitionTable={() => setIsPartitionTableOpen(true)}
        onWebSerialFlash={handleWebSerialFlash}
        onOpenHelpModal={(tab) => {
          if (tab) setHelpModalTab(tab);
          setIsHelpModalOpen(true);
        }}
        onOpenAdminPanel={() => setIsAdminPanelOpen(true)}
      />

      {/* Global Maintenance Announcement Banner */}
      {(maintenance?.isMaintenanceMode || Boolean(maintenance?.announcementBanner)) && (
        <div style={{
          backgroundColor: maintenance?.isMaintenanceMode ? '#d97706' : '#1f6feb',
          color: '#ffffff',
          padding: '6px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          fontSize: '12px',
          fontWeight: 600,
          zIndex: 9999,
          boxShadow: '0 2px 8px rgba(0,0,0,0.25)'
        }}>
          <AlertTriangle size={15} />
          <span>{maintenance?.announcementBanner || 'Platform is currently in Maintenance Mode. Non-administrative builds may be restricted.'}</span>
        </div>
      )}

      {debugError && (
        <div style={{ backgroundColor: '#f85149', color: '#ffffff', padding: '8px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', fontWeight: 600, zIndex: 9999 }}>
          <span>{debugError}</span>
          <button onClick={() => setDebugError(null)} style={{ background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer', fontSize: '16px' }}>×</button>
        </div>
      )}

      {/* Floating / Active Debugger Control Bar */}
      {debugState.isActive && (
        <DebugControlBar
          debugState={debugState}
          probeType={activeProject?.settings?.debugger?.probeType?.toUpperCase() || 'GDB Server'}
          onContinue={handleDebugContinue}
          onPause={handleDebugPause}
          onStepOver={handleDebugStepOver}
          onStepInto={handleDebugStepInto}
          onStepOut={handleDebugStepOut}
          onRestart={handleDebugRestart}
          onStop={handleStopDebug}
        />
      )}

      {!activeProject ? (
        <LearningHubPage
          projects={projects}
          onSelectProject={loadProjectDetails}
          onNewProject={() => setIsNewProjectModalOpen(true)}
          onOpenExamples={() => setIsExampleModalOpen(true)}
          onOpenPackageManager={() => setIsPackageManagerOpen(true)}
          onOpenThemeModal={() => setIsThemeModalOpen(true)}
          onDeleteProject={(p) => {
            setProjectToDelete(p);
            setIsDeleteProjectOpen(true);
          }}
          onOpenProjectBrowser={() => setIsProjectBrowserOpen(true)}
        />
      ) : (
        <>
          <div style={styles.mainLayout}>
            {/* Activity Bar */}
            <ActivityBar
              activeTab={sidebarTab}
              onSelectTab={(tab) => {
                setSidebarTab(tab);
                setIsSidebarVisible(true);
              }}
              isSidebarOpen={isSidebarVisible}
              onToggleSidebar={() => setIsSidebarVisible(!isSidebarVisible)}
              onOpenProjectSettings={() => setIsProjectSettingsOpen(true)}
              installedLibsCount={installedLibsCount}
            />

            {/* Resizable Sidebar Drawer */}
            {isSidebarVisible && (
              <>
                <div style={{ ...styles.sidebarWrapper, width: `${sidebarWidth}px` }}>
                  {sidebarTab === 'explorer' && (
                    <ProjectTree
                      projectId={activeProject?.id}
                      projectName={activeProject?.name}
                      framework={activeProject?.framework}
                      target={activeProject?.target}
                      files={files}
                      activeFile={activeFilePath}
                      onSelectFile={handleSelectFile}
                      onSelectIncludeFile={handleSelectIncludeFile}
                      onCreateFile={handleCreateFile}
                      onCreateFolder={handleCreateFolder}
                      onDeletePath={handleDeletePath}
                      onRenamePath={handleRenamePath}
                      onRefresh={() => activeProject && loadProjectDetails(activeProject.id)}
                    />
                  )}

                  {sidebarTab === 'search' && activeProject && (
                    <GlobalSearchPane
                      projectId={activeProject.id}
                      onOpenFile={(file, line) => {
                        handleSelectFile(file);
                        // Briefly dispatch an event so the editor navigates to the line
                        setTimeout(() => {
                          window.dispatchEvent(new CustomEvent('embedxlab:scroll-to-line', { detail: { filePath: file, line } }));
                        }, 50);
                      }}
                      onClose={() => setSidebarTab('explorer')}
                    />
                  )}

                  {sidebarTab === 'boards' && (
                    <BoardManagerDrawer
                      onRefreshProjectTree={() => {
                        fetchTargets().then(res => setTargets(res.targets)).catch(() => { });
                        if (activeProject) loadProjectDetails(activeProject.id);
                      }}
                    />
                  )}

                  {sidebarTab === 'libraries' && (
                    <LibraryManagerDrawer
                      projectId={activeProject?.id}
                      projectName={activeProject?.name}
                      onRefreshProjectTree={() => {
                        if (activeProject) {
                          loadProjectDetails(activeProject.id);
                          fetchProjectLibraries(activeProject.id)
                            .then(libs => setInstalledLibsCount(libs.length))
                            .catch(() => { });
                        }
                      }}
                    />
                  )}

                  {sidebarTab === 'git' && (
                    <GitControlDrawer
                      projectId={activeProject?.id || ''}
                      projectName={activeProject?.name || ''}
                      onOpenGitHubModal={() => setIsGitHubModalOpen(true)}
                    />
                  )}
                </div>
                {/* Draggable Vertical Splitter Handle */}
                <div
                  onMouseDown={startResizingSidebar}
                  style={styles.verticalSplitter}
                  title="Drag to resize sidebar drawer"
                />
              </>
            )}

            {/* Editor Area */}
            <div style={styles.editorContainer}>
              {!activeFilePath && (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-app)' }}>
                  <Sparkles size={48} color="var(--border-color)" style={{ marginBottom: '16px' }} />
                  <h2 style={{ color: 'var(--text-primary)', margin: '0 0 8px 0' }}>Welcome to EmbedXLab IDE</h2>
                  <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Select a file from the explorer to start coding.</p>
                </div>
              )}
              {activeFilePath && (
                <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                  <BreadcrumbsBar filePath={activeFilePath} projectName={activeProject?.name} projectId={activeProject?.id} />
                  <div style={{ flex: 1, position: 'relative' }}>
                    <MonacoEditorComponent
                      ref={editorHandleRef}
                      filePath={activeFilePath}
                      openFiles={openFiles}
                      onSelectTab={handleSelectFile}
                      onCloseTab={handleCloseTab}
                      content={activeFileContent}
                      onChange={handleEditorChange}
                      onSave={handleSaveFile}
                      diagnostics={activeJob?.diagnostics || []}
                      selectedDiagnostic={selectedDiagnostic}
                      breakpoints={debugState.breakpoints}
                      onToggleBreakpoint={handleToggleBreakpoint}
                      currentExecutionLine={
                        debugState.isActive && debugState.isPaused && (debugState.currentFile === activeFilePath || activeFilePath?.endsWith(debugState.currentFile || ''))
                          ? debugState.currentLine
                          : null
                      }
                      theme={currentTheme}
                      fontSize={editorFontSize}
                      tabSize={editorTabSize}
                      accentColor={accentColor}
                      debugIsPaused={debugState.isActive && debugState.isPaused}
                      aiEnabled={aiAutocompleteEnabled}
                      onGetAICompletion={async ({ prefix, suffix, language, filePath: fp }) => {
                        // Build a focused completion prompt
                        const maxCtx = 1500;
                        const prefixSnippet = prefix.length > maxCtx ? prefix.slice(-maxCtx) : prefix;
                        const suffixSnippet = suffix.length > 400 ? suffix.slice(0, 400) : suffix;
                        const query = [
                          `You are an expert embedded C/C++ code completion engine for ${activeTarget}.`,
                          `File: ${fp}, Language: ${language}`,
                          `Return ONLY the completion text to insert at the cursor. No markdown, no explanation, no triple backticks.`,
                          `CODE BEFORE CURSOR:\n\`\`\`${language}\n${prefixSnippet}`,
                          `CODE AFTER CURSOR:\n${suffixSnippet}\n\`\`\``,
                          `COMPLETION:`
                        ].join('\n');
                        const resp = await sendAIChat(
                          query,
                          { target: activeTarget, framework: activeProject?.framework, filePath: fp },
                          [],
                          undefined,
                          undefined
                        );
                        // Strip any accidental markdown fences
                        let completion = resp.message || '';
                        completion = completion.replace(/^```[\w]*\n?/m, '').replace(/\n?```$/m, '').trim();
                        return completion;
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* In-IDE AI Assistant Panel */}
            {isAIChatOpen && isFeatureEnabled('ai_assistant') && (
              <AIChatPanel
                isOpen={isAIChatOpen}
                onClose={() => setIsAIChatOpen(false)}
                onOpenSettings={() => setIsAISettingsOpen(true)}
                activeProject={activeProject}
                activeFilePath={activeFilePath || undefined}
                activeFileContent={activeFileContent}
                selectedCode={editorHandleRef.current?.getSelectedText()}
                activeTarget={activeTarget}
                compilerDiagnostics={activeJob?.diagnostics}
                compilerErrorLog={activeJob?.status === 'failed' ? activeJob?.outputLog : undefined}
                onInsertAtCursor={(code) => editorHandleRef.current?.insertAtCursor(code)}
                onReplaceFile={(code) => {
                  editorHandleRef.current?.replaceContent(code);
                  handleSaveFile();
                }}
                onBuild={handleBuild}
                initialPrompt={aiInitialPrompt}
                onClearInitialPrompt={() => setAiInitialPrompt(null)}
              />
            )}
          </div>

          {/* Resizable Bottom Drawer */}
          <div style={{ ...styles.bottomDrawerContainer, height: isBottomVisible ? `${bottomHeight}px` : '32px' }}>
            {/* Draggable Horizontal Splitter Handle */}
            {isBottomVisible && (
              <div
                onMouseDown={startResizingBottom}
                style={styles.horizontalSplitter}
                title="Drag to resize bottom terminal drawer"
              />
            )}

            <div style={styles.bottomTabHeader}>
              <button
                onClick={() => { setActiveBottomTab('terminal'); setIsBottomVisible(true); }}
                style={{
                  ...styles.bottomTabBtn,
                  color: activeBottomTab === 'terminal' && isBottomVisible ? 'var(--color-accent)' : 'var(--text-secondary)',
                  borderBottom: activeBottomTab === 'terminal' && isBottomVisible ? '2px solid var(--color-accent)' : '2px solid transparent',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <TerminalIcon size={13} color={activeBottomTab === 'terminal' && isBottomVisible ? 'var(--color-accent)' : 'var(--text-secondary)'} />
                <span>Terminal</span>
              </button>
              <button
                onClick={() => { setActiveBottomTab('output'); setIsBottomVisible(true); }}
                style={{
                  ...styles.bottomTabBtn,
                  color: activeBottomTab === 'output' && isBottomVisible ? 'var(--color-accent)' : 'var(--text-secondary)',
                  borderBottom: activeBottomTab === 'output' && isBottomVisible ? '2px solid var(--color-accent)' : '2px solid transparent'
                }}
              >
                Build Console & Diagnostics
              </button>
              {isFeatureEnabled('serial_monitor') && (
                <button
                  onClick={() => { setActiveBottomTab('serial'); setIsBottomVisible(true); }}
                  style={{
                    ...styles.bottomTabBtn,
                    color: activeBottomTab === 'serial' && isBottomVisible ? '#3fb950' : 'var(--text-secondary)',
                    borderBottom: activeBottomTab === 'serial' && isBottomVisible ? '2px solid #3fb950' : '2px solid transparent'
                  }}
                >
                  UART Serial Terminal
                </button>
              )}
              {isFeatureEnabled('serial_plotter') && (
                <button
                  onClick={() => { setActiveBottomTab('plotter'); setIsBottomVisible(true); }}
                  style={{
                    ...styles.bottomTabBtn,
                    color: activeBottomTab === 'plotter' && isBottomVisible ? 'var(--color-accent)' : 'var(--text-secondary)',
                    borderBottom: activeBottomTab === 'plotter' && isBottomVisible ? '2px solid var(--color-accent)' : '2px solid transparent',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Activity size={13} color={activeBottomTab === 'plotter' && isBottomVisible ? 'var(--color-accent)' : 'var(--text-secondary)'} />
                  <span>Serial Plotter</span>
                </button>
              )}
              {isFeatureEnabled('memory_map_viewer') && (
                <button
                  onClick={() => { setActiveBottomTab('map'); setIsBottomVisible(true); }}
                  style={{
                    ...styles.bottomTabBtn,
                    color: activeBottomTab === 'map' && isBottomVisible ? '#d29922' : 'var(--text-secondary)',
                    borderBottom: activeBottomTab === 'map' && isBottomVisible ? '2px solid #d29922' : '2px solid transparent',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <HardDrive size={13} color={activeBottomTab === 'map' && isBottomVisible ? '#d29922' : 'var(--text-secondary)'} />
                  <span>Memory Map (.map)</span>
                </button>
              )}
              {isFeatureEnabled('memory_inspector') && (
                <button
                  onClick={() => { setActiveBottomTab('memory'); setIsBottomVisible(true); }}
                  style={{
                    ...styles.bottomTabBtn,
                    color: activeBottomTab === 'memory' && isBottomVisible ? '#bc8cff' : 'var(--text-secondary)',
                    borderBottom: activeBottomTab === 'memory' && isBottomVisible ? '2px solid #bc8cff' : '2px solid transparent'
                  }}
                >
                  Memory Inspector
                </button>
              )}
              {isFeatureEnabled('svd_registers') && (
                <button
                  onClick={() => { setActiveBottomTab('svd'); setIsBottomVisible(true); }}
                  style={{
                    ...styles.bottomTabBtn,
                    color: activeBottomTab === 'svd' && isBottomVisible ? '#bc8cff' : 'var(--text-secondary)',
                    borderBottom: activeBottomTab === 'svd' && isBottomVisible ? '2px solid #bc8cff' : '2px solid transparent',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <SvdIcon size={13} color={activeBottomTab === 'svd' && isBottomVisible ? '#bc8cff' : 'var(--text-secondary)'} />
                  <span>Registers (SVD)</span>
                </button>
              )}
              {isFeatureEnabled('hardware_debugger') && (
                <button
                  onClick={() => { setActiveBottomTab('debug'); setIsBottomVisible(true); }}
                  style={{
                    ...styles.bottomTabBtn,
                    color: activeBottomTab === 'debug' && isBottomVisible ? '#f0883e' : 'var(--text-secondary)',
                    borderBottom: activeBottomTab === 'debug' && isBottomVisible ? '2px solid #f0883e' : '2px solid transparent',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Bug size={13} color={activeBottomTab === 'debug' && isBottomVisible ? '#f0883e' : 'var(--text-secondary)'} />
                  <span>Hardware Debugger (GDB)</span>
                  {debugState.isActive && (
                    <span style={{ fontSize: '9px', fontWeight: 700, backgroundColor: '#f0883e33', color: '#f0883e', padding: '1px 5px', borderRadius: '3px' }}>
                      ACTIVE
                    </span>
                  )}
                </button>
              )}

              {/* Toggle Minimize/Maximize Button */}
              <button
                onClick={() => setIsBottomVisible(!isBottomVisible)}
                style={styles.collapseBtn}
                title={isBottomVisible ? "Collapse Terminal (Ctrl+J)" : "Expand Terminal (Ctrl+J)"}
              >
                {isBottomVisible ? <ChevronDown size={14} color="var(--text-secondary)" /> : <ChevronUp size={14} color="var(--text-secondary)" />}
              </button>
            </div>

            {isBottomVisible && (
              <div style={styles.bottomTabContent}>
                {activeBottomTab === 'output' && (
                  <BuildOutputPanel
                    activeJob={activeJob}
                    onSelectDiagnostic={(diag) => {
                      setSelectedDiagnostic(diag);
                      if (diag.file) handleSelectFile(diag.file);
                    }}
                    onFixWithAI={(prompt) => {
                      setAiInitialPrompt(prompt);
                      setIsAIChatOpen(true);
                    }}
                    onAutoFixAll={handleAutoFixAll}
                  />
                )}
                {activeBottomTab === 'terminal' && (
                  <InteractiveTerminal />
                )}
                {activeBottomTab === 'serial' && (
                  <UartTerminalPanel />
                )}
                {activeBottomTab === 'plotter' ? (
                  <SerialPlotter
                    serialDataStream={serialDataStream}
                    isConnected={connectedBoard?.connected || false}
                  />
                ) : activeBottomTab === 'map' ? (
                  <MemoryMapViewer activeJob={activeJob} isDebugging={debugState.isActive} />
                ) : activeBottomTab === 'memory' ? (
                  <MemoryViewer isPaused={debugState.isActive && debugState.isPaused} />
                ) : activeBottomTab === 'svd' ? (
                  <SvdRegisterView target={activeTarget} isDebugging={debugState.isActive} />
                ) : activeBottomTab === 'debug' ? (
                  <DebugPanel
                    debugState={debugState}
                    debugLogs={debugLogs}
                    onSendCommand={handleSendDebugCommand}
                    onRemoveBreakpoint={handleRemoveBreakpoint}
                    onSelectFrame={(file, line) => {
                      handleSelectFile(file);
                      setTimeout(() => editorHandleRef.current?.revealLine(line), 50);
                    }}
                  />
                ) : null}
              </div>
            )}
          </div>
        </>
      )}

      {isNewProjectModalOpen && (
        <NewProjectModal
          targets={targets}
          onClose={() => setIsNewProjectModalOpen(false)}
          onCreate={handleCreateProject}
          onOpenExamples={() => setIsExampleModalOpen(true)}
        />
      )}

      {isExampleModalOpen && (
        <ExampleGalleryModal
          isOpen={isExampleModalOpen}
          onClose={() => setIsExampleModalOpen(false)}
          onSelectExample={handleSelectExample}
          activeTarget={activeTarget}
          activeFramework={activeProject?.framework || 'mbed'}
          targets={targets}
        />
      )}

      {isSaveAsModalOpen && (
        <SaveAsModal
          isOpen={isSaveAsModalOpen}
          initialFileName={activeFilePath || 'main.cpp'}
          onClose={() => setIsSaveAsModalOpen(false)}
          onSave={handleSaveAs}
        />
      )}

      {isAuthModalOpen && (
        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onLoginSuccess={handleLoginSuccess}
        />
      )}

      {isHelpModalOpen && (
        <HelpDocumentationModal
          isOpen={isHelpModalOpen}
          onClose={() => setIsHelpModalOpen(false)}
          initialTab={helpModalTab}
          onLoadExample={handleSelectExample}
        />
      )}

      {isPackageManagerOpen && (
        <PackageManagerModal
          isOpen={isPackageManagerOpen}
          onClose={() => setIsPackageManagerOpen(false)}
          onPackageInstalled={() => activeProject && loadProjectDetails(activeProject.id)}
        />
      )}

      {isThemeModalOpen && (
        <ThemeSelectorModal
          isOpen={isThemeModalOpen}
          onClose={() => setIsThemeModalOpen(false)}
          onThemeChanged={(theme, color, fSize, tSize) => {
            setCurrentTheme(theme);
            setAccentColor(color);
            if (fSize) setEditorFontSize(fSize);
            if (tSize) setEditorTabSize(tSize);
          }}
        />
      )}

      {isGitHubModalOpen && (
        <GitHubAuthModal
          isOpen={isGitHubModalOpen}
          onClose={() => setIsGitHubModalOpen(false)}
          activeProjectId={activeProject?.id}
          activeProjectName={activeProject?.name}
        />
      )}

      {isAISettingsOpen && (
        <AISettingsModal
          isOpen={isAISettingsOpen}
          onClose={() => setIsAISettingsOpen(false)}
          autocompleteEnabled={aiAutocompleteEnabled}
          onToggleAutocomplete={(enabled) => {
            setAiAutocompleteEnabled(enabled);
            try { localStorage.setItem('embedxlab_ai_autocomplete', enabled ? 'true' : 'false'); } catch { }
          }}
        />
      )}

      {/* AI Auto-Fix Modal */}
      <AIAutoFixModal
        isOpen={isAutoFixOpen}
        onClose={() => setIsAutoFixOpen(false)}
        originalCode={autoFixOriginalCode}
        filePath={autoFixFilePath}
        diagnostics={activeJob?.diagnostics || []}
        fixResult={autoFixResult}
        isLoading={autoFixLoading}
        error={autoFixError}
        onApply={handleAutoFixApply}
        onRetry={() => {
          setAutoFixResult(null);
          setAutoFixError(null);
          handleAutoFixAll();
        }}
      />

      {/* Project Settings / Options for Target Modal (Keil & CubeIDE Parity) */}
      {isProjectSettingsOpen && (
        <ProjectSettingsModal
          isOpen={isProjectSettingsOpen}
          onClose={() => setIsProjectSettingsOpen(false)}
          activeProject={activeProject}
          targets={targets}
          onSettingsSaved={(updatedMeta) => {
            setActiveProject(updatedMeta);
            if (updatedMeta.target) setActiveTarget(updatedMeta.target);
            if (updatedMeta.buildType) setBuildType(updatedMeta.buildType);
            setProjects(prev => prev.map(p => p.id === updatedMeta.id ? updatedMeta : p));
          }}
          onRebuildProject={() => handleBuild()}
        />
      )}

      {/* ESP32 Partition Table Modal */}
      {isPartitionTableOpen && (
        <PartitionTableModal
          isOpen={isPartitionTableOpen}
          onClose={() => setIsPartitionTableOpen(false)}
          target={activeTarget}
        />
      )}

      {/* Project Workspace Directory Browser Modal */}
      {isProjectBrowserOpen && (
        <ProjectBrowserModal
          isOpen={isProjectBrowserOpen}
          onClose={() => setIsProjectBrowserOpen(false)}
          projects={projects}
          activeProjectId={activeProject?.id}
          onSelectProject={loadProjectDetails}
          onDeleteProject={(p) => {
            setProjectToDelete(p);
            setIsDeleteProjectOpen(true);
          }}
          onNewProject={() => setIsNewProjectModalOpen(true)}
        />
      )}

      {/* Delete Project Modal */}
      {isDeleteProjectOpen && (
        <DeleteProjectModal
          isOpen={isDeleteProjectOpen}
          onClose={() => {
            setIsDeleteProjectOpen(false);
            setProjectToDelete(null);
          }}
          project={projectToDelete || activeProject}
          onProjectDeleted={(deletedId) => {
            setProjects(prev => prev.filter(p => p.id !== deletedId));
            if (activeProject?.id === deletedId) {
              handleCloseProject();
            }
            setProjectToDelete(null);
          }}
        />
      )}

      {/* Role-Based Access Control Admin Panel Modal / Super Admin Suite */}
      {isAdminPanelOpen && (
        authUser?.role === 'SuperAdmin' ? (
          <SuperAdminSuiteModal
            isOpen={isAdminPanelOpen}
            onClose={() => setIsAdminPanelOpen(false)}
            authToken={localStorage.getItem('embedxlab_token') || ''}
            currentUserId={authUser?.id}
          />
        ) : (
          <AdminPanelModal
            isOpen={isAdminPanelOpen}
            onClose={() => setIsAdminPanelOpen(false)}
            authToken={localStorage.getItem('embedxlab_token') || ''}
            currentUserId={authUser?.id}
          />
        )
      )}

      {/* FOOTER STATUS BAR & LEGAL COPYRIGHT BANNER */}
      <footer style={styles.footerBar}>
        {/* Left: System Status & Hardware Target */}
        <div style={styles.footerLeft}>
          <span style={styles.footerPill} title="Embedded Target Board">
            <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#2da44e', display: 'inline-block' }} />
            {activeTarget} ({buildType})
          </span>
          {connectedBoard?.connected && (
            <span style={{ ...styles.footerPill, color: '#38bdf8' }} title="Hardware Port">
              COM: {connectedBoard.comPort || 'WebSerial'}
            </span>
          )}
          {activeProject && (
            <span style={styles.footerItem}>
              Workspace: <b>{activeProject.name}</b>
            </span>
          )}
        </div>

        {/* Center: Copyright Notice Banner */}
        <div style={styles.footerCenter}>
          <span>Copyright &copy; 2026 Naina Sharma / ChipCraftLab. All rights reserved.</span>
        </div>

        {/* Right: Terms of Service, Privacy & Compliance Links */}
        <div style={styles.footerRight}>
          <button
            onClick={() => { setLegalModalTab('terms'); setIsLegalModalOpen(true); }}
            style={styles.footerLinkBtn}
            title="View Terms of Use"
          >
            Terms of Use
          </button>
          <span style={styles.footerDivider}>•</span>
          <button
            onClick={() => { setLegalModalTab('privacy'); setIsLegalModalOpen(true); }}
            style={styles.footerLinkBtn}
            title="View Privacy Policy"
          >
            Privacy Policy
          </button>
          <span style={styles.footerDivider}>•</span>
          <button
            onClick={() => { setLegalModalTab('acceptable-use'); setIsLegalModalOpen(true); }}
            style={styles.footerLinkBtn}
            title="View Acceptable Use Policy"
          >
            Acceptable Use
          </button>
          <span style={styles.footerDivider}>•</span>
          <button
            onClick={() => { setLegalModalTab('cookies'); setIsLegalModalOpen(true); }}
            style={styles.footerLinkBtn}
            title="View Cookie Policy"
          >
            Cookies
          </button>
        </div>
      </footer>

      {/* Legal & Compliance Documentation Modal */}
      {isLegalModalOpen && (
        <LegalModal
          isOpen={isLegalModalOpen}
          onClose={() => setIsLegalModalOpen(false)}
          initialTab={legalModalTab}
        />
      )}
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  appContainer: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    width: '100vw',
    backgroundColor: 'var(--bg-app)',
    color: 'var(--text-primary)',
    overflow: 'hidden'
  },
  mainLayout: {
    flex: 1,
    display: 'flex',
    overflow: 'hidden',
    position: 'relative'
  },
  sidebarWrapper: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    overflow: 'hidden'
  },
  verticalSplitter: {
    width: '5px',
    backgroundColor: 'var(--border-subtle)',
    cursor: 'col-resize',
    zIndex: 10,
    transition: 'background-color 0.2s',
    userSelect: 'none'
  },
  horizontalSplitter: {
    height: '5px',
    backgroundColor: 'var(--border-subtle)',
    cursor: 'row-resize',
    zIndex: 10,
    transition: 'background-color 0.2s',
    userSelect: 'none'
  },
  editorContainer: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    overflow: 'hidden'
  },
  bottomDrawerContainer: {
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--bg-app)',
    borderTop: '1px solid var(--border-color)',
    position: 'relative'
  },
  bottomTabHeader: {
    height: '32px',
    backgroundColor: 'var(--bg-surface)',
    borderBottom: '1px solid var(--border-subtle)',
    display: 'flex',
    alignItems: 'center',
    paddingLeft: '12px',
    paddingRight: '12px',
    gap: '12px'
  },
  bottomTabBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    fontSize: '12px',
    fontWeight: 600,
    padding: '6px 12px',
    cursor: 'pointer'
  },
  collapseBtn: {
    marginLeft: 'auto',
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    padding: '4px'
  },
  bottomTabContent: {
    flex: 1,
    overflow: 'hidden'
  },
  footerBar: {
    height: '24px',
    backgroundColor: 'var(--bg-surface)',
    borderTop: '1px solid var(--border-color)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 12px',
    fontSize: '11px',
    color: 'var(--text-secondary)',
    userSelect: 'none',
    zIndex: 20,
    flexShrink: 0
  },
  footerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },
  footerPill: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--border-subtle)',
    padding: '1px 7px',
    borderRadius: '3px',
    fontSize: '10.5px',
    fontWeight: 500,
    color: 'var(--text-primary)'
  },
  footerItem: {
    fontSize: '11px',
    color: 'var(--text-secondary)'
  },
  footerCenter: {
    display: 'flex',
    alignItems: 'center',
    fontWeight: 500,
    color: 'var(--text-secondary)',
    letterSpacing: '0.2px'
  },
  footerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
  },
  footerLinkBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    fontSize: '11px',
    cursor: 'pointer',
    padding: '1px 3px',
    textDecoration: 'underline',
    textUnderlineOffset: '2px',
    transition: 'color 0.15s ease'
  },
  footerDivider: {
    color: 'var(--border-color)',
    fontSize: '10px'
  }
};

export const App: React.FC = () => {
  return (
    <FeatureFlagProvider>
      <AppContent />
    </FeatureFlagProvider>
  );
};
