import React, { useState, useEffect, useRef } from 'react';
import { 
  Cpu, Search, CheckCircle2, Download, Trash2, RefreshCw, 
  ExternalLink, Layers, AlertCircle, Sparkles, Filter, Upload, Globe, Check, X,
  ChevronRight, Box
} from 'lucide-react';
import { BoardPlatform } from '../../types/packages';
import { fetchBoardPlatforms, installBoardPlatform, uninstallBoardPlatform, importZipBoardPlatform } from '../../api';

interface BoardManagerDrawerProps {
  onRefreshProjectTree?: () => void;
}

export const BoardManagerDrawer: React.FC<BoardManagerDrawerProps> = ({
  onRefreshProjectTree
}) => {
  const [platforms, setPlatforms] = useState<BoardPlatform[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedVendor, setSelectedVendor] = useState('ALL');
  const [loading, setLoading] = useState(false);
  const [installingId, setInstallingId] = useState<string | null>(null);
  const [versionMap, setVersionMap] = useState<{ [id: string]: string }>({});
  const [isImportingZip, setIsImportingZip] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  // Modal State for Viewing All Supported Boards in a Platform
  const [modalPlatform, setModalPlatform] = useState<BoardPlatform | null>(null);
  const [modalBoardSearch, setModalBoardSearch] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Debounce search query by 300ms for fast responsive search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const loadData = async () => {
    setLoading(true);
    try {
      const list = await fetchBoardPlatforms(debouncedQuery);
      setPlatforms(list);
    } catch (err) {
      console.error('Failed to load board platforms:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [debouncedQuery]);

  const handleInstall = async (platform: BoardPlatform) => {
    const ver = versionMap[platform.id] || platform.version;
    setInstallingId(platform.id);
    try {
      await installBoardPlatform(platform.id, ver);
      await loadData();
      if (onRefreshProjectTree) onRefreshProjectTree();
    } catch (err) {
      console.error('Failed to install platform:', err);
    } finally {
      setInstallingId(null);
    }
  };

  const handleUninstall = async (platform: BoardPlatform) => {
    if (!window.confirm(`Are you sure you want to uninstall ${platform.name}?`)) return;
    setInstallingId(platform.id);
    try {
      await uninstallBoardPlatform(platform.id);
      await loadData();
      if (onRefreshProjectTree) onRefreshProjectTree();
    } catch (err) {
      console.error('Failed to uninstall platform:', err);
    } finally {
      setInstallingId(null);
    }
  };

  // Handle custom 3rd-party .ZIP board core package import
  const handleZipFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImportingZip(true);
    setImportNotice(`Importing ${file.name}...`);

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64Data = (reader.result as string).split(',')[1];
          const result = await importZipBoardPlatform(base64Data, file.name);
          setImportNotice(`Successfully imported ${result.platform.name}!`);
          await loadData();
          if (onRefreshProjectTree) onRefreshProjectTree();
          setTimeout(() => setImportNotice(null), 4000);
        } catch (err: any) {
          alert(`Failed to import ZIP board core: ${err.message}`);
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

  const vendors = ['ALL', 'Espressif', 'Arduino', 'STMicroelectronics', 'Raspberry Pi'];

  const filtered = platforms.filter(p => {
    if (selectedVendor !== 'ALL' && p.category.toLowerCase() !== selectedVendor.toLowerCase()) {
      return false;
    }
    if (debouncedQuery.trim()) {
      const q = debouncedQuery.toLowerCase();
      const matchName = p.name.toLowerCase().includes(q);
      const matchArch = p.architecture.toLowerCase().includes(q);
      const matchBoards = p.boards.some(b => b.name.toLowerCase().includes(q) || b.fqbn.toLowerCase().includes(q));
      if (!matchName && !matchArch && !matchBoards) return false;
    }
    return true;
  });

  const isLiveOnlineSearch = debouncedQuery.trim().length >= 3;

  // Filtered boards for popup modal
  const modalFilteredBoards = modalPlatform
    ? modalPlatform.boards.filter(b => 
        !modalBoardSearch || 
        b.name.toLowerCase().includes(modalBoardSearch.toLowerCase()) ||
        b.fqbn.toLowerCase().includes(modalBoardSearch.toLowerCase())
      )
    : [];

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
          <Cpu size={15} color="#38bdf8" />
          <span style={styles.headerTitle}>BOARD MANAGER</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {/* Import .ZIP Button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            style={styles.importZipBtn}
            title="Import 3rd-party Hardware Board Core from .ZIP"
            disabled={isImportingZip}
          >
            <Upload size={12} />
            <span>Import .ZIP</span>
          </button>
          <button onClick={loadData} style={styles.iconBtn} title="Refresh Cores">
            <RefreshCw size={13} color="#94a3b8" />
          </button>
        </div>
      </div>

      {/* Import Notice Banner */}
      {importNotice && (
        <div style={styles.importNotice}>
          <Check size={12} color="#38bdf8" />
          <span>{importNotice}</span>
        </div>
      )}

      {/* Search Input */}
      <div style={styles.searchBox}>
        <Search size={13} color="#64748b" style={{ marginRight: 6 }} />
        <input
          type="text"
          placeholder="Type 3+ letters to search boards (e.g. ESP8266, ESP32, AVR, STM32)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={styles.searchInput}
        />
        {isLiveOnlineSearch && (
          <span style={styles.liveBadge} title="Searching live Arduino Board registry">
            <Globe size={10} color="#38bdf8" /> Online
          </span>
        )}
      </div>

      {/* Vendor Filter Tabs */}
      <div style={styles.vendorBar}>
        {vendors.map(v => (
          <button
            key={v}
            onClick={() => setSelectedVendor(v)}
            style={{
              ...styles.vendorBtn,
              backgroundColor: selectedVendor === v ? '#1f6feb22' : 'transparent',
              borderColor: selectedVendor === v ? '#58a6ff' : 'transparent',
              color: selectedVendor === v ? '#58a6ff' : '#8b949e',
              fontWeight: selectedVendor === v ? 600 : 400
            }}
          >
            {v === 'ALL' ? 'All Vendors' : v}
          </button>
        ))}
      </div>

      {/* Platforms List */}
      <div style={styles.list}>
        {loading && platforms.length === 0 ? (
          <div style={styles.loadingState}>
            <Sparkles size={14} color="#38bdf8" style={{ display: 'inline', marginRight: 6 }} />
            Searching board core packages...
          </div>
        ) : filtered.length === 0 ? (
          <div style={styles.emptyState}>
            No matching board packages found. You can import any 3rd-party core using the "Import .ZIP" button above.
          </div>
        ) : (
          filtered.map(p => {
            const isInstalled = p.status === 'installed';
            const isBusy = installingId === p.id;
            const currentVer = versionMap[p.id] || p.version;

            return (
              <div key={p.id} style={styles.card}>
                {/* Title & Status */}
                <div style={styles.cardHeader}>
                  <div>
                    <div style={styles.cardTitle}>{p.name}</div>
                    <div style={styles.maintainerText}>by {p.maintainer}</div>
                  </div>
                  {isInstalled ? (
                    <span style={styles.installedBadge}>
                      <CheckCircle2 size={11} color="#3fb950" /> INSTALLED
                    </span>
                  ) : (
                    <span style={styles.availableBadge}>AVAILABLE</span>
                  )}
                </div>

                {/* Included Boards summary with interactive +more popup trigger */}
                <div style={styles.boardsSummary}>
                  <span style={{ color: '#8b949e', fontSize: '11px', fontWeight: 500 }}>Boards: </span>
                  <span style={{ color: '#cbd5e1', fontSize: '11px' }}>
                    {p.boards.map(b => b.name).slice(0, 3).join(', ')}
                  </span>
                  {p.boards.length > 3 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setModalPlatform(p);
                        setModalBoardSearch('');
                      }}
                      style={styles.moreBoardsBtn}
                      title={`Click to view all ${p.boards.length} supported boards`}
                    >
                      +{p.boards.length - 3} more
                    </button>
                  )}
                </div>

                {/* Version Selector & Action Controls */}
                <div style={styles.actionRow}>
                  <select
                    value={currentVer}
                    disabled={isBusy}
                    onChange={(e) => setVersionMap({ ...versionMap, [p.id]: e.target.value })}
                    style={styles.versionSelect}
                  >
                    {p.versions.map(v => (
                      <option key={v} value={v}>Version {v}</option>
                    ))}
                  </select>

                  {isInstalled ? (
                    <button
                      onClick={() => handleUninstall(p)}
                      disabled={isBusy}
                      style={styles.uninstallBtn}
                      title="Uninstall Core"
                    >
                      <Trash2 size={12} color="#f85149" />
                      <span>Uninstall</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleInstall(p)}
                      disabled={isBusy}
                      style={styles.installBtn}
                    >
                      <Download size={12} color="#ffffff" />
                      <span>{isBusy ? 'Installing...' : 'Install'}</span>
                    </button>
                  )}
                </div>

                {/* Progress message if installing */}
                {isBusy && p.statusMessage && (
                  <div style={styles.progressText}>{p.statusMessage}</div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* MODAL POPUP: VIEW ALL SUPPORTED BOARDS IN PACKAGE */}
      {modalPlatform && (
        <div style={styles.modalBackdrop} onClick={() => setModalPlatform(null)}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div style={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Cpu size={18} color="#38bdf8" />
                <div>
                  <div style={styles.modalTitle}>{modalPlatform.name}</div>
                  <div style={styles.modalSubtitle}>
                    by {modalPlatform.maintainer} &bull; Architecture: <span style={{ color: '#58a6ff' }}>{modalPlatform.architecture}</span> &bull; v{modalPlatform.version}
                  </div>
                </div>
              </div>
              <button onClick={() => setModalPlatform(null)} style={styles.closeBtn}>
                <X size={16} color="#8b949e" />
              </button>
            </div>

            {/* Modal Search Bar & Count */}
            <div style={styles.modalSearchRow}>
              <div style={styles.modalSearchBox}>
                <Search size={13} color="#8b949e" style={{ marginRight: 6 }} />
                <input
                  type="text"
                  placeholder="Filter supported boards / FQBN..."
                  value={modalBoardSearch}
                  onChange={(e) => setModalBoardSearch(e.target.value)}
                  style={styles.modalSearchInput}
                  autoFocus
                />
              </div>
              <div style={styles.boardsCountBadge}>
                {modalFilteredBoards.length} of {modalPlatform.boards.length} Boards
              </div>
            </div>

            {/* Boards List */}
            <div style={styles.modalBoardsList}>
              {modalFilteredBoards.length === 0 ? (
                <div style={styles.modalEmptyState}>
                  No boards matching "{modalBoardSearch}"
                </div>
              ) : (
                modalFilteredBoards.map((b, idx) => (
                  <div key={b.fqbn + idx} style={styles.modalBoardItem}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Box size={14} color="#58a6ff" style={{ flexShrink: 0 }} />
                      <div>
                        <div style={styles.modalBoardName}>{b.name}</div>
                        <div style={styles.modalBoardFqbn}>{b.fqbn}</div>
                      </div>
                    </div>
                    {modalPlatform.status === 'installed' && (
                      <span style={styles.modalTargetBadge}>Target Available</span>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Modal Footer */}
            <div style={styles.modalFooter}>
              <span style={{ fontSize: '11px', color: '#8b949e' }}>
                All boards in this core package are automatically available in the Target Selector.
              </span>
              <button onClick={() => setModalPlatform(null)} style={styles.modalDoneBtn}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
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
    overflow: 'hidden',
    position: 'relative'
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
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    color: '#38bdf8',
    fontSize: '10.5px',
    fontWeight: 600,
    padding: '3px 8px',
    cursor: 'pointer'
  },
  importNotice: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderBottom: '1px solid rgba(56, 189, 248, 0.3)',
    color: '#38bdf8',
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
    color: 'var(--text-secondary)'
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
  vendorBar: {
    display: 'flex',
    gap: '4px',
    padding: '0 10px 8px 10px',
    overflowX: 'auto',
    borderBottom: '1px solid var(--border-subtle)'
  },
  vendorBtn: {
    padding: '3px 8px',
    fontSize: '10.5px',
    borderRadius: '12px',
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
    padding: '20px',
    color: 'var(--text-secondary)',
    fontSize: '12px'
  },
  card: {
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    padding: '10px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '8px'
  },
  cardTitle: {
    fontSize: '12.5px',
    fontWeight: 600,
    color: 'var(--text-primary)'
  },
  maintainerText: {
    fontSize: '10.5px',
    color: 'var(--text-secondary)',
    marginTop: '2px'
  },
  installedBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: 'rgba(63, 185, 80, 0.15)',
    border: '1px solid rgba(63, 185, 80, 0.4)',
    color: '#3fb950',
    fontSize: '9.5px',
    fontWeight: 700,
    padding: '2px 6px',
    borderRadius: '10px'
  },
  availableBadge: {
    backgroundColor: 'rgba(139, 148, 158, 0.15)',
    border: '1px solid var(--border-color)',
    color: 'var(--text-secondary)',
    fontSize: '9.5px',
    fontWeight: 600,
    padding: '2px 6px',
    borderRadius: '10px'
  },
  boardsSummary: {
    lineHeight: '1.4',
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '4px'
  },
  moreBoardsBtn: {
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    border: '1px solid rgba(56, 189, 248, 0.35)',
    borderRadius: '10px',
    color: '#38bdf8',
    fontSize: '10px',
    fontWeight: 600,
    padding: '1px 6px',
    cursor: 'pointer',
    transition: 'all 0.15s ease'
  },
  actionRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    marginTop: '2px'
  },
  versionSelect: {
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    color: 'var(--text-primary)',
    fontSize: '11px',
    padding: '3px 6px',
    outline: 'none',
    cursor: 'pointer'
  },
  installBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: '#238636',
    border: 'none',
    borderRadius: '5px',
    color: '#ffffff',
    fontSize: '11px',
    fontWeight: 600,
    padding: '4px 10px',
    cursor: 'pointer'
  },
  uninstallBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: 'rgba(248, 81, 73, 0.1)',
    border: '1px solid rgba(248, 81, 73, 0.3)',
    borderRadius: '5px',
    color: '#f85149',
    fontSize: '11px',
    fontWeight: 600,
    padding: '4px 10px',
    cursor: 'pointer'
  },
  progressText: {
    fontSize: '10.5px',
    color: 'var(--color-accent)',
    fontStyle: 'italic'
  },

  // Modal Styles
  modalBackdrop: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    backdropFilter: 'blur(3px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99999,
    padding: '20px'
  },
  modalContent: {
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '10px',
    width: '100%',
    maxWidth: '560px',
    maxHeight: '80vh',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 12px 32px rgba(0, 0, 0, 0.55)',
    overflow: 'hidden'
  },
  modalHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 16px',
    borderBottom: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-app)'
  },
  modalTitle: {
    fontSize: '14px',
    fontWeight: 700,
    color: 'var(--text-primary)'
  },
  modalSubtitle: {
    fontSize: '11px',
    color: 'var(--text-secondary)',
    marginTop: '2px'
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '4px',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    color: 'var(--text-secondary)'
  },
  modalSearchRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
    padding: '10px 16px',
    borderBottom: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--bg-surface)'
  },
  modalSearchBox: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--border-color)',
    borderRadius: '6px',
    padding: '5px 10px'
  },
  modalSearchInput: {
    background: 'none',
    border: 'none',
    outline: 'none',
    color: 'var(--text-primary)',
    fontSize: '12px',
    width: '100%'
  },
  boardsCountBadge: {
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    border: '1px solid rgba(56, 189, 248, 0.3)',
    color: '#38bdf8',
    fontSize: '11px',
    fontWeight: 600,
    padding: '4px 8px',
    borderRadius: '6px',
    whiteSpace: 'nowrap'
  },
  modalBoardsList: {
    flex: 1,
    overflowY: 'auto',
    padding: '10px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  modalBoardItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 10px',
    backgroundColor: 'var(--bg-app)',
    border: '1px solid var(--border-subtle)',
    borderRadius: '6px',
    gap: '8px'
  },
  modalBoardName: {
    fontSize: '12px',
    fontWeight: 600,
    color: 'var(--text-primary)'
  },
  modalBoardFqbn: {
    fontSize: '10px',
    color: 'var(--text-secondary)',
    fontFamily: 'monospace',
    marginTop: '2px'
  },
  modalTargetBadge: {
    backgroundColor: 'rgba(63, 185, 80, 0.12)',
    border: '1px solid rgba(63, 185, 80, 0.3)',
    color: '#3fb950',
    fontSize: '9.5px',
    fontWeight: 600,
    padding: '2px 6px',
    borderRadius: '4px',
    whiteSpace: 'nowrap'
  },
  modalEmptyState: {
    textAlign: 'center',
    padding: '30px',
    color: 'var(--text-secondary)',
    fontSize: '12px'
  },
  modalFooter: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 16px',
    borderTop: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-app)'
  },
  modalDoneBtn: {
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-color)',
    borderRadius: '5px',
    color: 'var(--text-primary)',
    fontSize: '11.5px',
    fontWeight: 600,
    padding: '5px 12px',
    cursor: 'pointer'
  }
};
