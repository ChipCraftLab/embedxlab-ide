import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, Search, CheckCircle2, Download, Trash2, RefreshCw, 
  ExternalLink, Layers, Sparkles, Filter, Tag, Box, ArrowRight,
  Upload, FileArchive, Globe, Check
} from 'lucide-react';
import { ArduinoLibrary } from '../../types/packages';
import { searchLibraries, fetchProjectLibraries, installProjectLibrary, uninstallProjectLibrary, importZipProjectLibrary } from '../../api';

interface LibraryManagerDrawerProps {
  projectId?: string;
  projectName?: string;
  onRefreshProjectTree?: () => void;
}

export const LibraryManagerDrawer: React.FC<LibraryManagerDrawerProps> = ({
  projectId,
  projectName,
  onRefreshProjectTree
}) => {
  const [activeTab, setActiveTab] = useState<'catalog' | 'installed'>('catalog');
  const [allLibraries, setAllLibraries] = useState<ArduinoLibrary[]>([]);
  const [installedLibraries, setInstalledLibraries] = useState<ArduinoLibrary[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [loading, setLoading] = useState(false);
  const [installingName, setInstallingName] = useState<string | null>(null);
  const [versionMap, setVersionMap] = useState<{ [name: string]: string }>({});
  const [isImportingZip, setIsImportingZip] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Debounce search input by 300ms for fast responsive live search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const loadCatalog = async () => {
    setLoading(true);
    try {
      const results = await searchLibraries(debouncedQuery, selectedCategory);
      setAllLibraries(results);
    } catch (err) {
      console.error('Failed to search libraries:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadInstalled = async () => {
    if (!projectId) return;
    try {
      const installed = await fetchProjectLibraries(projectId);
      setInstalledLibraries(installed);
    } catch (err) {
      console.error('Failed to fetch installed project libraries:', err);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, [debouncedQuery, selectedCategory]);

  useEffect(() => {
    loadInstalled();
  }, [projectId]);

  const handleInstall = async (lib: ArduinoLibrary) => {
    if (!projectId) {
      alert('Please open or create a project first before installing libraries.');
      return;
    }
    const ver = versionMap[lib.name] || lib.version;
    setInstallingName(lib.name);
    try {
      await installProjectLibrary(projectId, lib.name, ver);
      await loadInstalled();
      await loadCatalog();
      if (onRefreshProjectTree) onRefreshProjectTree();
    } catch (err: any) {
      alert(`Install error: ${err.message}`);
    } finally {
      setInstallingName(null);
    }
  };

  const handleUninstall = async (libName: string) => {
    if (!projectId) return;
    if (!window.confirm(`Uninstall library "${libName}" from ${projectName || 'project'}?`)) return;
    setInstallingName(libName);
    try {
      await uninstallProjectLibrary(projectId, libName);
      await loadInstalled();
      await loadCatalog();
      if (onRefreshProjectTree) onRefreshProjectTree();
    } catch (err: any) {
      alert(`Uninstall error: ${err.message}`);
    } finally {
      setInstallingName(null);
    }
  };

  // Handle custom 3rd-party .ZIP library import
  const handleZipFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !projectId) return;

    setIsImportingZip(true);
    setImportNotice(`Importing ${file.name}...`);

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64Data = (reader.result as string).split(',')[1];
          const result = await importZipProjectLibrary(projectId, base64Data, file.name);
          setImportNotice(`Successfully imported ${result.library.name}!`);
          await loadInstalled();
          await loadCatalog();
          setActiveTab('installed');
          if (onRefreshProjectTree) onRefreshProjectTree();
          setTimeout(() => setImportNotice(null), 4000);
        } catch (err: any) {
          alert(`Failed to import ZIP library: ${err.message}`);
          setImportNotice(null);
        } finally {
          setIsImportingZip(false);
          if (fileInputRef.current) fileInputRef.current.value = '';
        }
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      alert(`File read error: ${err.message}`);
      setIsImportingZip(false);
      setImportNotice(null);
    }
  };

  const categories = ['ALL', 'Display', 'Sensors', 'Communication', 'Data Processing', 'Device Control'];

  const displayedList = activeTab === 'installed'
    ? installedLibraries.filter(l => !searchQuery.trim() || l.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : allLibraries;

  const isLiveOnlineSearch = debouncedQuery.trim().length >= 3;

  return (
    <div style={styles.container}>
      {/* Hidden File Input for .ZIP import */}
      <input
        type="file"
        ref={fileInputRef}
        accept=".zip"
        onChange={handleZipFileSelected}
        style={{ display: 'none' }}
      />

      {/* Header */}
      <div style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <BookOpen size={15} color="#4ade80" />
          <span style={styles.headerTitle}>LIBRARY MANAGER</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {/* Import .ZIP Button */}
          <button
            onClick={() => {
              if (!projectId) {
                alert('Please select or create a project first before importing a library.');
                return;
              }
              fileInputRef.current?.click();
            }}
            style={styles.importZipBtn}
            title="Import 3rd-party Arduino Library from .ZIP"
            disabled={isImportingZip}
          >
            <Upload size={12} />
            <span>Import .ZIP</span>
          </button>
          <button onClick={() => { loadCatalog(); loadInstalled(); }} style={styles.iconBtn} title="Refresh Libraries">
            <RefreshCw size={13} color="#94a3b8" />
          </button>
        </div>
      </div>

      {/* Import Notice Banner */}
      {importNotice && (
        <div style={styles.importNotice}>
          <Check size={12} color="#4ade80" />
          <span>{importNotice}</span>
        </div>
      )}

      {/* Tabs */}
      <div style={styles.tabBar}>
        <button
          onClick={() => setActiveTab('catalog')}
          style={{
            ...styles.tabBtn,
            borderBottomColor: activeTab === 'catalog' ? 'var(--color-accent)' : 'transparent',
            color: activeTab === 'catalog' ? 'var(--color-accent)' : 'var(--text-secondary)',
            fontWeight: activeTab === 'catalog' ? 600 : 400
          }}
        >
          Catalog Index
        </button>
        <button
          onClick={() => setActiveTab('installed')}
          style={{
            ...styles.tabBtn,
            borderBottomColor: activeTab === 'installed' ? 'var(--color-accent)' : 'transparent',
            color: activeTab === 'installed' ? 'var(--color-accent)' : 'var(--text-secondary)',
            fontWeight: activeTab === 'installed' ? 600 : 400
          }}
        >
          Installed ({installedLibraries.length})
        </button>
      </div>

      {/* Search Bar with 3-character live indicator */}
      <div style={styles.searchBox}>
        <Search size={13} color="var(--text-secondary)" style={{ marginRight: 6 }} />
        <input
          type="text"
          placeholder="Type 3+ letters to search online Arduino database..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={styles.searchInput}
        />
        {isLiveOnlineSearch && (
          <span style={styles.liveBadge} title="Searching live Arduino official registry (5,000+ libraries)">
            <Globe size={10} color="#38bdf8" /> Online
          </span>
        )}
      </div>

      {/* Category Pills (for Catalog view) */}
      {activeTab === 'catalog' && (
        <div style={styles.categoryBar}>
          {categories.map(c => (
            <button
              key={c}
              onClick={() => setSelectedCategory(c)}
              style={{
                ...styles.catBtn,
                backgroundColor: selectedCategory === c ? 'rgba(74, 222, 128, 0.15)' : 'transparent',
                borderColor: selectedCategory === c ? 'var(--color-accent)' : 'transparent',
                color: selectedCategory === c ? 'var(--color-accent)' : 'var(--text-secondary)',
                fontWeight: selectedCategory === c ? 600 : 400
              }}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {/* Library List */}
      <div style={styles.list}>
        {loading && displayedList.length === 0 ? (
          <div style={styles.loadingState}>
            <Sparkles size={14} color="#4ade80" style={{ display: 'inline', marginRight: 6 }} />
            Searching Arduino database & registry...
          </div>
        ) : displayedList.length === 0 ? (
          <div style={styles.emptyState}>
            {activeTab === 'installed' 
              ? 'No libraries currently installed in this project\'s lib/ directory.'
              : 'No matching libraries found. You can import any 3rd-party library using the "Import .ZIP" button above.'}
          </div>
        ) : (
          displayedList.map(lib => {
            const isInstalledInProject = installedLibraries.some(l => l.name.toLowerCase() === lib.name.toLowerCase());
            const isBusy = installingName === lib.name;
            const currentVer = versionMap[lib.name] || lib.version;

            return (
              <div key={lib.name} style={styles.card}>
                {/* Header */}
                <div style={styles.cardHeader}>
                  <div>
                    <div style={styles.libName}>{lib.name}</div>
                    <div style={styles.authorText}>by {lib.author}</div>
                  </div>
                  {isInstalledInProject ? (
                    <span style={styles.installedBadge}>
                      <CheckCircle2 size={10} color="#3fb950" /> INSTALLED
                    </span>
                  ) : (
                    <span style={styles.categoryBadge}>{lib.category || 'General'}</span>
                  )}
                </div>

                {/* Description Sentence */}
                <div style={styles.descriptionText}>{lib.sentence || lib.paragraph}</div>

                {/* Dependencies badges if any */}
                {lib.dependencies && lib.dependencies.length > 0 && (
                  <div style={styles.depsContainer}>
                    <span style={{ fontSize: '10px', color: '#8b949e' }}>Requires: </span>
                    {lib.dependencies.map(d => (
                      <span key={d.name} style={styles.depBadge}>{d.name}</span>
                    ))}
                  </div>
                )}

                {/* Action & Version Row */}
                <div style={styles.actionRow}>
                  <select
                    value={currentVer}
                    disabled={isBusy}
                    onChange={(e) => setVersionMap({ ...versionMap, [lib.name]: e.target.value })}
                    style={styles.versionSelect}
                  >
                    {(lib.versions || [lib.version]).map(v => (
                      <option key={v} value={v}>v{v}</option>
                    ))}
                  </select>

                  {isInstalledInProject ? (
                    <button
                      onClick={() => handleUninstall(lib.name)}
                      disabled={isBusy}
                      style={styles.uninstallBtn}
                      title="Uninstall Library from lib/"
                    >
                      <Trash2 size={11} color="#f85149" />
                      <span>Remove</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleInstall(lib)}
                      disabled={isBusy}
                      style={styles.installBtn}
                    >
                      <Download size={11} color="#ffffff" />
                      <span>{isBusy ? 'Installing...' : 'Install'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    backgroundColor: 'var(--bg-app)',
    borderRight: '1px solid var(--border-color)',
    overflow: 'hidden'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 12px',
    backgroundColor: 'var(--bg-surface)',
    borderBottom: '1px solid var(--border-color)'
  },
  headerTitle: {
    fontSize: '11px',
    fontWeight: 700,
    color: 'var(--text-primary)',
    letterSpacing: '0.5px'
  },
  importZipBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: 'var(--bg-surface-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    color: 'var(--color-accent)',
    fontSize: '10.5px',
    fontWeight: 600,
    padding: '3px 8px',
    cursor: 'pointer'
  },
  importNotice: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'rgba(74, 222, 128, 0.12)',
    borderBottom: '1px solid rgba(74, 222, 128, 0.3)',
    color: '#4ade80',
    fontSize: '11px',
    padding: '6px 12px'
  },
  iconBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '3px',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    color: 'var(--text-primary)'
  },
  tabBar: {
    display: 'flex',
    backgroundColor: 'var(--bg-surface)',
    borderBottom: '1px solid var(--border-color)'
  },
  tabBtn: {
    flex: 1,
    padding: '7px 10px',
    fontSize: '11.5px',
    background: 'none',
    border: 'none',
    borderBottom: '2px solid transparent',
    cursor: 'pointer',
    textAlign: 'center'
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    padding: '6px 10px',
    margin: '8px 10px',
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '6px'
  },
  searchInput: {
    background: 'none',
    border: 'none',
    outline: 'none',
    color: 'var(--text-primary)',
    fontSize: '11.5px',
    width: '100%'
  },
  liveBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '3px',
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    border: '1px solid rgba(56, 189, 248, 0.3)',
    color: '#38bdf8',
    fontSize: '9.5px',
    fontWeight: 600,
    padding: '1px 5px',
    borderRadius: '6px',
    whiteSpace: 'nowrap'
  },
  categoryBar: {
    display: 'flex',
    gap: '4px',
    padding: '0 10px 8px 10px',
    overflowX: 'auto',
    borderBottom: '1px solid var(--border-color)'
  },
  catBtn: {
    padding: '2px 7px',
    fontSize: '10px',
    borderRadius: '10px',
    border: '1px solid transparent',
    cursor: 'pointer',
    whiteSpace: 'nowrap'
  },
  list: {
    flex: 1,
    overflowY: 'auto',
    padding: '10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  loadingState: {
    textAlign: 'center',
    padding: '20px',
    color: 'var(--text-secondary)',
    fontSize: '12px'
  },
  emptyState: {
    textAlign: 'center',
    padding: '25px 15px',
    color: 'var(--text-secondary)',
    fontSize: '11.5px',
    lineHeight: '1.4'
  },
  card: {
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    padding: '10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '6px'
  },
  libName: {
    fontSize: '12px',
    fontWeight: 600,
    color: 'var(--text-primary)'
  },
  authorText: {
    fontSize: '10px',
    color: 'var(--text-secondary)',
    marginTop: '1px'
  },
  categoryBadge: {
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    border: '1px solid rgba(56, 189, 248, 0.3)',
    color: '#38bdf8',
    fontSize: '9px',
    fontWeight: 600,
    padding: '1px 5px',
    borderRadius: '8px'
  },
  installedBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '3px',
    backgroundColor: 'rgba(63, 185, 80, 0.15)',
    border: '1px solid rgba(63, 185, 80, 0.4)',
    color: '#3fb950',
    fontSize: '9px',
    fontWeight: 700,
    padding: '1px 5px',
    borderRadius: '8px'
  },
  descriptionText: {
    fontSize: '11px',
    color: 'var(--text-secondary)',
    lineHeight: '1.35'
  },
  depsContainer: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '4px',
    marginTop: '2px'
  },
  depBadge: {
    backgroundColor: 'rgba(210, 153, 34, 0.15)',
    border: '1px solid rgba(210, 153, 34, 0.3)',
    color: '#d29922',
    fontSize: '9px',
    padding: '1px 4px',
    borderRadius: '4px'
  },
  actionRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    marginTop: '4px'
  },
  versionSelect: {
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    color: 'var(--text-primary)',
    fontSize: '10.5px',
    padding: '2px 5px',
    outline: 'none',
    cursor: 'pointer'
  },
  installBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: '#238636',
    border: 'none',
    borderRadius: '4px',
    color: '#ffffff',
    fontSize: '10.5px',
    fontWeight: 600,
    padding: '4px 9px',
    cursor: 'pointer'
  },
  uninstallBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: 'rgba(248, 81, 73, 0.1)',
    border: '1px solid rgba(248, 81, 73, 0.3)',
    borderRadius: '4px',
    color: '#f85149',
    fontSize: '10.5px',
    fontWeight: 600,
    padding: '4px 9px',
    cursor: 'pointer'
  }
};
