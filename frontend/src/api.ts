import { 
  BuildJob, MbedTarget, ProjectFile, ProjectMetadata, TargetVendorGroup, 
  FrameworkType, SvdPeripheral, MemoryMapAnalysis, IncludeNode, SdkPackage,
  GitRepoStatus, GitCommitEntry, GitHubUser, UserSettings,
  AIChatContext, AIProvider, AISettings, AIModelCategory, ProjectSettings 
} from './types';

const API_BASE = '';

// Automatically attach JWT/session Bearer token to all /api requests
if (typeof window !== 'undefined' && !(window as any).__embedxlabFetchPatched) {
  (window as any).__embedxlabFetchPatched = true;
  const origFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (urlStr.startsWith('/api/') || urlStr.startsWith('http://localhost:3001/api/')) {
      let token = '';
      try { token = localStorage.getItem('embedxlab_token') || ''; } catch {}
      if (token) {
        const headers = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined));
        if (!headers.has('Authorization')) {
          headers.set('Authorization', `Bearer ${token}`);
        }
        return origFetch(input, { ...init, headers });
      }
    }
    return origFetch(input, init);
  };
}

export function getAuthHeaders(): Record<string, string> {
  try {
    const token = localStorage.getItem('embedxlab_token');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

export async function fetchTargets(): Promise<{ targets: MbedTarget[]; vendorGroups: TargetVendorGroup[] }> {
  const res = await fetch(`${API_BASE}/api/targets`);
  if (!res.ok) throw new Error('Failed to fetch targets');
  return res.json();
}

export async function fetchProjects(): Promise<ProjectMetadata[]> {
  const res = await fetch(`${API_BASE}/api/projects`, {
    headers: { ...getAuthHeaders() }
  });
  if (!res.ok) throw new Error('Failed to fetch projects');
  return res.json();
}

export async function fetchProject(id: string): Promise<{ metadata: ProjectMetadata; files: ProjectFile[] }> {
  const res = await fetch(`${API_BASE}/api/projects/${id}`, {
    headers: { ...getAuthHeaders() }
  });
  if (!res.ok) throw new Error('Failed to fetch project details');
  return res.json();
}

export async function createProject(
  name: string,
  target: string,
  buildType: 'Develop' | 'Debug' | 'Release' = 'Develop',
  framework: FrameworkType = 'mbed',
  templateType: 'standard' | 'empty' = 'standard'
): Promise<ProjectMetadata> {
  const res = await fetch(`${API_BASE}/api/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ name, target, buildType, framework, templateType })
  });
  if (!res.ok) throw new Error('Failed to create project');
  return res.json();
}

export async function saveFile(projectId: string, path: string, content: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/projects/${projectId}/file`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ path, content })
  });
  if (!res.ok) throw new Error('Failed to save file');
}

export async function createDirectory(projectId: string, path: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/projects/${projectId}/directory`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ path })
  });
  if (!res.ok) throw new Error('Failed to create directory');
}

export async function deleteProjectFile(projectId: string, path: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/projects/${projectId}/file`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ path })
  });
  if (!res.ok) throw new Error('Failed to delete file/folder');
}

export async function deleteProject(projectId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/projects/${projectId}`, {
    method: 'DELETE',
    headers: { ...getAuthHeaders() }
  });
  if (!res.ok) throw new Error('Failed to delete project');
}

export async function renameProjectFile(projectId: string, oldPath: string, newPath: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/projects/${projectId}/rename`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ oldPath, newPath })
  });
  if (!res.ok) throw new Error('Failed to rename file/folder');
}


export async function fetchProjectSettings(projectId: string): Promise<ProjectSettings> {
  const res = await fetch(`${API_BASE}/api/projects/${projectId}/settings`, {
    headers: { ...getAuthHeaders() }
  });
  if (!res.ok) throw new Error('Failed to fetch project settings');
  return res.json();
}

export async function fetchTargetSpecs(targetId: string): Promise<{ spec: any; defaults: ProjectSettings }> {
  const res = await fetch(`${API_BASE}/api/targets/${targetId}/specs`);
  if (!res.ok) throw new Error('Failed to fetch target specifications');
  return res.json();
}

export async function updateProjectSettings(
  projectId: string,
  targetOrSettings: string | ProjectSettings,
  buildType?: 'Develop' | 'Debug' | 'Release'
): Promise<ProjectMetadata> {
  const payload = typeof targetOrSettings === 'object'
    ? targetOrSettings
    : { target: targetOrSettings, buildType: buildType || 'Develop' };

  const res = await fetch(`${API_BASE}/api/projects/${projectId}/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Failed to update project settings');
  return res.json();
}

export async function triggerBuild(projectId: string, target?: string, buildType?: 'Develop' | 'Debug' | 'Release'): Promise<BuildJob> {
  const res = await fetch(`${API_BASE}/api/build`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ projectId, target, buildType })
  });
  if (!res.ok) throw new Error('Failed to trigger build');
  return res.json();
}

export async function fetchBuildJob(jobId: string): Promise<BuildJob> {
  const res = await fetch(`${API_BASE}/api/build/${jobId}`, {
    headers: { ...getAuthHeaders() }
  });
  if (!res.ok) throw new Error('Failed to fetch build job');
  return res.json();
}

export async function detectBoard(): Promise<{
  connected: boolean;
  drive?: string;
  boardName?: string;
  targetId?: string;
  version?: string;
  comPort?: string;
}> {
  const res = await fetch(`${API_BASE}/api/board/detect`);
  if (!res.ok) throw new Error('Failed to detect connected board');
  return res.json();
}

export async function flashProject(
  projectId: string,
  target?: string
): Promise<{ success: boolean; message: string; destPath?: string }> {
  const res = await fetch(`${API_BASE}/api/board/flash`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId, target })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to flash firmware to board');
  }
  return res.json();
}

export function connectWebSocket(
  onChunk: (jobId: string, chunk: string) => void,
  onStateChange: (job: BuildJob) => void
): WebSocket {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = window.location.host;
  let token = '';
  try { token = localStorage.getItem('embedxlab_token') || ''; } catch {}
  const wsUrl = `${protocol}//${host}/ws/logs${token ? `?token=${encodeURIComponent(token)}` : ''}`;

  const ws = new WebSocket(wsUrl);

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      if (data.type === 'BUILD_LOG_CHUNK') {
        onChunk(data.jobId, data.chunk);
      } else if (data.type === 'JOB_STATE_CHANGE') {
        onStateChange(data.job);
      }
    } catch (e) {
      console.error('Error parsing WebSocket message:', e);
    }
  };

  return ws;
}

export function connectSerialWebSocket(
  onData: (chunk: string) => void,
  onStatus: (status: { isOpen: boolean; portPath?: string; baudRate: number; error?: string }) => void
): WebSocket {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = window.location.host;
  let token = '';
  try { token = localStorage.getItem('embedxlab_token') || ''; } catch {}
  const wsUrl = `${protocol}//${host}/ws/serial${token ? `?token=${encodeURIComponent(token)}` : ''}`;

  const ws = new WebSocket(wsUrl);

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      if (data.type === 'SERIAL_DATA') {
        onData(data.data);
      } else if (data.type === 'SERIAL_STATUS') {
        onStatus(data.status);
      }
    } catch (e) {
      console.error('Error parsing Serial WebSocket message:', e);
    }
  };

  return ws;
}

export async function fetchSerialPorts(): Promise<any[]> {
  const res = await fetch(`${API_BASE}/api/serial/ports`);
  if (!res.ok) throw new Error('Failed to fetch serial ports');
  return res.json();
}

export async function connectSerial(port?: string, baudRate = 115200): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/api/serial/connect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ port, baudRate })
  });
  return res.json();
}

export async function disconnectSerial(): Promise<void> {
  await fetch(`${API_BASE}/api/serial/disconnect`, { method: 'POST' });
}

export async function releaseSerialPort(): Promise<void> {
  await fetch(`${API_BASE}/api/serial/release`, { method: 'POST' });
}

export async function sendSerialData(data: string): Promise<void> {
  await fetch(`${API_BASE}/api/serial/write`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data })
  });
}

export async function resetSerialBoard(): Promise<void> {
  await fetch(`${API_BASE}/api/serial/reset`, { method: 'POST' });
}

// 8. SVD Peripheral Inspection API
export async function fetchSvdPeripherals(target: string): Promise<SvdPeripheral[]> {
  const res = await fetch(`${API_BASE}/api/svd/peripherals/${encodeURIComponent(target)}`);
  if (!res.ok) return [];
  const data = await res.json();
  return data.peripherals || [];
}

export async function readSvdRegister(address: number, size = 4): Promise<{ success: boolean; value: number | null; hex: string | null }> {
  const res = await fetch(`${API_BASE}/api/svd/read-register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address, size })
  });
  return res.json();
}

export async function writeSvdRegister(address: number, value: number, size = 4): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/api/svd/write-register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address, value, size })
  });
  return res.json();
}

// 9. Memory Map Analyzer API
export async function fetchMemoryMap(jobId: string): Promise<MemoryMapAnalysis | null> {
  const res = await fetch(`${API_BASE}/api/build/${encodeURIComponent(jobId)}/memory-map`);
  if (!res.ok) return null;
  return res.json();
}

// 10. Project Includes & Framework Headers API
export async function fetchProjectIncludes(projectId: string): Promise<IncludeNode[]> {
  const res = await fetch(`${API_BASE}/api/projects/${encodeURIComponent(projectId)}/includes`);
  if (!res.ok) return [];
  const data = await res.json();
  return data.includes || [];
}

export async function fetchIncludeFileContent(path: string): Promise<string> {
  const res = await fetch(`${API_BASE}/api/includes/file?path=${encodeURIComponent(path)}`);
  if (!res.ok) throw new Error('Failed to fetch include file content');
  const data = await res.json();
  return data.content || '';
}

// 11. CMSIS & Vendor HAL Package Manager API
export async function fetchPackages(): Promise<SdkPackage[]> {
  const res = await fetch(`${API_BASE}/api/packages`);
  if (!res.ok) return [];
  const data = await res.json();
  return data.packages || [];
}

export async function installPackage(packageId: string): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE}/api/packages/install`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ packageId })
  });
  return res.json();
}

export async function uploadCustomPackage(
  packageId: string,
  name: string,
  vendor: string,
  category: 'cmsis' | 'hal',
  zipBase64: string
): Promise<{ success: boolean; package?: SdkPackage }> {
  const res = await fetch(`${API_BASE}/api/packages/upload`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ packageId, name, vendor, category, zipBase64 })
  });
  return res.json();
}

// 12. Git Version Control API
export async function fetchGitStatus(projectId: string): Promise<GitRepoStatus> {
  const res = await fetch(`${API_BASE}/api/git/${encodeURIComponent(projectId)}/status`);
  if (!res.ok) throw new Error('Failed to fetch git status');
  return res.json();
}

export async function initGitRepo(projectId: string): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/api/git/${encodeURIComponent(projectId)}/init`, {
    method: 'POST'
  });
  return res.json();
}

export async function stageGitFiles(projectId: string, files: string[]): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/api/git/${encodeURIComponent(projectId)}/stage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files })
  });
  return res.json();
}

export async function unstageGitFiles(projectId: string, files: string[]): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/api/git/${encodeURIComponent(projectId)}/unstage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files })
  });
  return res.json();
}

export async function commitGit(projectId: string, message: string): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/api/git/${encodeURIComponent(projectId)}/commit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message })
  });
  return res.json();
}

export async function fetchGitDiff(projectId: string, file?: string, staged = false): Promise<string> {
  const q = new URLSearchParams();
  if (file) q.set('file', file);
  if (staged) q.set('staged', 'true');
  const res = await fetch(`${API_BASE}/api/git/${encodeURIComponent(projectId)}/diff?${q.toString()}`);
  if (!res.ok) return '';
  const data = await res.json();
  return data.diff || '';
}

export async function fetchGitHistory(projectId: string, limit = 10): Promise<GitCommitEntry[]> {
  const res = await fetch(`${API_BASE}/api/git/${encodeURIComponent(projectId)}/history?limit=${limit}`);
  if (!res.ok) return [];
  const data = await res.json();
  return data.history || [];
}

export async function pushGit(
  projectId: string,
  remote = 'origin',
  branch = 'main',
  token?: string
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/api/git/${encodeURIComponent(projectId)}/push`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ remote, branch, token })
  });
  return res.json();
}

export async function pullGit(
  projectId: string,
  remote = 'origin',
  branch = 'main'
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/api/git/${encodeURIComponent(projectId)}/pull`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ remote, branch })
  });
  return res.json();
}

// 13. GitHub API
export async function testGitHubAuth(token: string): Promise<{ valid: boolean; user?: GitHubUser; error?: string }> {
  const res = await fetch(`${API_BASE}/api/github/auth-test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token })
  });
  return res.json();
}

export async function createGitHubRepo(
  token: string,
  name: string,
  description = '',
  isPrivate = false,
  projectId?: string
): Promise<{ success: boolean; repo?: any; error?: string }> {
  const res = await fetch(`${API_BASE}/api/github/create-repo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, name, description, isPrivate, projectId })
  });
  return res.json();
}

// 14. User Preferences & Settings
export async function fetchUserSettings(): Promise<UserSettings> {
  const res = await fetch(`${API_BASE}/api/settings`);
  if (!res.ok) {
    return {
      theme: 'dark',
      accentColor: '#58a6ff',
      editorFontSize: 13,
      editorTabSize: 4,
      monacoTheme: 'vs-dark'
    };
  }
  return res.json();
}

export async function updateUserSettings(settings: Partial<UserSettings>): Promise<UserSettings> {
  const res = await fetch(`${API_BASE}/api/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings)
  });
  return res.json();
}

// 15. In-IDE AI Assistant API
export async function sendAIChat(
  query: string,
  context?: AIChatContext,
  history?: Array<{ role: 'user' | 'assistant'; content: string }>,
  provider?: AIProvider,
  model?: string
): Promise<{ success: boolean; message: string; provider: AIProvider; model: string; error?: string }> {
  const res = await fetch(`${API_BASE}/api/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, context, history, provider, model })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'AI request failed' }));
    throw new Error(err.error || `AI request failed with status ${res.status}`);
  }
  return res.json();
}

export async function fetchAISettings(): Promise<AISettings> {
  const res = await fetch(`${API_BASE}/api/ai/settings`);
  if (!res.ok) {
    return {
      provider: 'offline',
      model: 'embedded-expert-v1',
      ollamaUrl: 'http://localhost:11434',
      temperature: 0.2,
      maxTokens: 2048
    };
  }
  return res.json();
}

export async function updateAISettings(settings: Partial<AISettings>): Promise<AISettings> {
  const res = await fetch(`${API_BASE}/api/ai/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings)
  });
  return res.json();
}

export async function fetchAIModels(): Promise<AIModelCategory[]> {
  const res = await fetch(`${API_BASE}/api/ai/models`);
  if (!res.ok) return [];
  const data = await res.json();
  return data.models || [];
}

export async function fetchExamples(filters?: { target?: string; framework?: string; category?: string; search?: string }): Promise<any[]> {
  const params = new URLSearchParams();
  if (filters?.target && filters.target !== 'ALL') params.set('target', filters.target);
  if (filters?.framework && filters.framework !== 'ALL') params.set('framework', filters.framework);
  if (filters?.category && filters.category !== 'ALL') params.set('category', filters.category);
  if (filters?.search) params.set('search', filters.search);
  const res = await fetch(`${API_BASE}/api/examples?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch examples');
  return res.json();
}

export async function loadExampleProject(
  exampleId: string, 
  projectName?: string,
  target?: string,
  framework?: string
): Promise<ProjectMetadata> {
  const res = await fetch(`${API_BASE}/api/examples/load`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ exampleId, projectName, target, framework })
  });
  if (!res.ok) throw new Error('Failed to load example project');
  return res.json();
}

// ─────────────────────────────────────────────────────────────
// Board Manager API
// ─────────────────────────────────────────────────────────────

export async function fetchBoardPlatforms(query?: string): Promise<any[]> {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  const res = await fetch(`${API_BASE}/api/boards/index?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch board platforms');
  const data = await res.json();
  return data.platforms || [];
}

export async function installBoardPlatform(id: string, version?: string): Promise<any> {
  const res = await fetch(`${API_BASE}/api/boards/install`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, version })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to install board platform');
  }
  return res.json();
}

export async function importZipBoardPlatform(zipBase64: string, originalFilename?: string): Promise<any> {
  const res = await fetch(`${API_BASE}/api/boards/import-zip`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ zipBase64, originalFilename })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to import board ZIP');
  }
  return res.json();
}

export async function uninstallBoardPlatform(id: string): Promise<any> {
  const res = await fetch(`${API_BASE}/api/boards/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error('Failed to uninstall board platform');
  return res.json();
}

// ─────────────────────────────────────────────────────────────
// Library Manager API
// ─────────────────────────────────────────────────────────────

export async function searchLibraries(query?: string, category?: string, architecture?: string): Promise<any[]> {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (category && category !== 'ALL') params.set('category', category);
  if (architecture && architecture !== 'ALL') params.set('architecture', architecture);

  const res = await fetch(`${API_BASE}/api/libraries/search?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to search libraries');
  const data = await res.json();
  return data.libraries || [];
}

export async function fetchProjectLibraries(projectId: string): Promise<any[]> {
  const res = await fetch(`${API_BASE}/api/libraries/project/${projectId}`);
  if (!res.ok) throw new Error('Failed to fetch project libraries');
  const data = await res.json();
  return data.libraries || [];
}

export async function installProjectLibrary(projectId: string, name: string, version?: string): Promise<any> {
  const res = await fetch(`${API_BASE}/api/libraries/project/${projectId}/install`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, version })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to install library');
  }
  return res.json();
}

export async function importZipProjectLibrary(projectId: string, zipBase64: string, originalFilename?: string): Promise<any> {
  const res = await fetch(`${API_BASE}/api/libraries/project/${projectId}/import-zip`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ zipBase64, originalFilename })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || 'Failed to import library ZIP');
  }
  return res.json();
}

export async function uninstallProjectLibrary(projectId: string, name: string): Promise<any> {
  const res = await fetch(`${API_BASE}/api/libraries/project/${projectId}/${encodeURIComponent(name)}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error('Failed to uninstall library');
  return res.json();
}





