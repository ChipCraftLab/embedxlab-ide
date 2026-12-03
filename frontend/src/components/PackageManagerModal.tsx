import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Package, Download, Upload, CheckCircle2, AlertCircle, 
  RefreshCw, Cpu, Layers, Terminal, Sparkles, ExternalLink, HardDrive, FileArchive 
} from 'lucide-react';
import { SdkPackage } from '../types';
import { fetchPackages, installPackage, uploadCustomPackage } from '../api';

interface PackageManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPackageInstalled?: () => void;
}

export const PackageManagerModal: React.FC<PackageManagerModalProps> = ({
  isOpen,
  onClose,
  onPackageInstalled
}) => {
  const [activeTab, setActiveTab] = useState<'packages' | 'upload'>('packages');
  const [packages, setPackages] = useState<SdkPackage[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filterCategory, setFilterCategory] = useState<'all' | 'cmsis' | 'hal'>('all');
  const [installingId, setInstallingId] = useState<string | null>(null);

  // Custom ZIP upload form state
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [customId, setCustomId] = useState<string>('');
  const [customName, setCustomName] = useState<string>('');
  const [customVendor, setCustomVendor] = useState<string>('');
  const [customCategory, setCustomCategory] = useState<'cmsis' | 'hal'>('hal');
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadStatus, setUploadStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    loadPackageList();

    // Poll status if any download is in progress
    const interval = setInterval(loadPackageList, 2000);
    return () => clearInterval(interval);
  }, [isOpen]);

  const loadPackageList = async () => {
    try {
      const list = await fetchPackages();
      setPackages(list);
      setLoading(false);
    } catch (err) {
      console.error('Failed to load SDK packages:', err);
      setLoading(false);
    }
  };

  const handleInstall = async (pkgId: string) => {
    setInstallingId(pkgId);
    try {
      await installPackage(pkgId);
      await loadPackageList();
      if (onPackageInstalled) onPackageInstalled();
    } catch (err: any) {
      console.error(`Install error for ${pkgId}:`, err);
    } finally {
      setInstallingId(null);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setUploadFile(file);
      const baseName = file.name.replace(/\.zip$/i, '');
      if (!customId) setCustomId(baseName.toLowerCase().replace(/[^a-z0-9_-]/g, '_'));
      if (!customName) setCustomName(baseName);
    }
  };

  const handleCustomZipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile || !customId.trim()) return;

    setIsUploading(true);
    setUploadStatus(null);

    try {
      // Read file as base64
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const result = reader.result as string;
          const base64 = result.split(',')[1] || result;

          const res = await uploadCustomPackage(
            customId.trim(),
            customName.trim() || customId.trim(),
            customVendor.trim() || 'Custom',
            customCategory,
            base64
          );

          if (res.success) {
            setUploadStatus({ type: 'success', message: `Custom package '${customId}' successfully imported and indexed!` });
            setUploadFile(null);
            setCustomId('');
            setCustomName('');
            setCustomVendor('');
            await loadPackageList();
            if (onPackageInstalled) onPackageInstalled();
          } else {
            setUploadStatus({ type: 'error', message: 'Failed to extract custom archive.' });
          }
        } catch (err: any) {
          setUploadStatus({ type: 'error', message: err.message || 'Error processing ZIP upload.' });
        } finally {
          setIsUploading(false);
        }
      };

      reader.onerror = () => {
        setUploadStatus({ type: 'error', message: 'Failed to read ZIP file.' });
        setIsUploading(false);
      };

      reader.readAsDataURL(uploadFile);
    } catch (err: any) {
      setUploadStatus({ type: 'error', message: err.message || 'Upload error.' });
      setIsUploading(false);
    }
  };

  if (!isOpen) return null;

  const filteredPackages = packages.filter((p) => {
    if (filterCategory === 'all') return true;
    return p.category === filterCategory;
  });

  const formatSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${bytes} B`;
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={styles.header}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Package size={18} color="#bc8cff" />
            <div>
              <h3 style={styles.title}>CMSIS &amp; Vendor HAL Package Manager</h3>
              <div style={{ fontSize: '11px', color: '#8b949e' }}>
                Auto-download official SDKs or drag-and-drop custom offline ZIP archives
              </div>
            </div>
          </div>
          <button onClick={onClose} style={styles.closeBtn}>
            <X size={16} color="#8b949e" />
          </button>
        </div>

        {/* Tab Navigation Bar */}
        <div style={styles.tabBar}>
          <button
            onClick={() => setActiveTab('packages')}
            style={{
              ...styles.tabBtn,
              color: activeTab === 'packages' ? '#58a6ff' : '#8b949e',
              borderBottom: activeTab === 'packages' ? '2px solid #58a6ff' : '2px solid transparent'
            }}
          >
            <Package size={13} style={{ marginRight: 6 }} /> Official SDK Repository ({packages.length})
          </button>
          <button
            onClick={() => setActiveTab('upload')}
            style={{
              ...styles.tabBtn,
              color: activeTab === 'upload' ? '#7ee787' : '#8b949e',
              borderBottom: activeTab === 'upload' ? '2px solid #7ee787' : '2px solid transparent'
            }}
          >
            <Upload size={13} style={{ marginRight: 6 }} /> Import Custom HAL (.ZIP)
          </button>
        </div>

        {/* Modal Body */}
        <div style={styles.body}>
          {activeTab === 'packages' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* Category Filter Pills */}
              <div style={styles.filterRow}>
                <button
                  onClick={() => setFilterCategory('all')}
                  style={{
                    ...styles.filterPill,
                    backgroundColor: filterCategory === 'all' ? '#21262d' : '#161b22',
                    color: filterCategory === 'all' ? '#f0f6fc' : '#8b949e'
                  }}
                >
                  All Packages ({packages.length})
                </button>
                <button
                  onClick={() => setFilterCategory('cmsis')}
                  style={{
                    ...styles.filterPill,
                    backgroundColor: filterCategory === 'cmsis' ? '#21262d' : '#161b22',
                    color: filterCategory === 'cmsis' ? '#7ee787' : '#8b949e'
                  }}
                >
                  CMSIS Core
                </button>
                <button
                  onClick={() => setFilterCategory('hal')}
                  style={{
                    ...styles.filterPill,
                    backgroundColor: filterCategory === 'hal' ? '#21262d' : '#161b22',
                    color: filterCategory === 'hal' ? '#d29922' : '#8b949e'
                  }}
                >
                  Vendor HAL &amp; LL
                </button>
              </div>

              {/* Package Cards List */}
              <div style={styles.packageList}>
                {loading ? (
                  <div style={styles.emptyState}>Loading package manifest...</div>
                ) : filteredPackages.length === 0 ? (
                  <div style={styles.emptyState}>No packages found in this category.</div>
                ) : (
                  filteredPackages.map((pkg) => {
                    const isInstalled = pkg.status === 'installed';
                    const isDownloading = pkg.status === 'downloading' || installingId === pkg.id;

                    return (
                      <div key={pkg.id} style={styles.packageCard}>
                        <div style={styles.pkgTop}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span style={styles.pkgName}>{pkg.name}</span>
                              <span style={{
                                ...styles.categoryBadge,
                                backgroundColor: pkg.category === 'cmsis' ? 'rgba(126, 231, 135, 0.15)' : 'rgba(210, 153, 34, 0.15)',
                                color: pkg.category === 'cmsis' ? '#7ee787' : '#d29922',
                                borderColor: pkg.category === 'cmsis' ? 'rgba(126, 231, 135, 0.3)' : 'rgba(210, 153, 34, 0.3)'
                              }}>
                                {pkg.category.toUpperCase()}
                              </span>
                              <span style={styles.versionBadge}>v{pkg.version}</span>
                            </div>
                            <div style={styles.pkgVendor}>Vendor: <b>{pkg.vendor}</b></div>
                          </div>

                          {/* Action / Status Button */}
                          <div>
                            {isInstalled ? (
                              <div style={styles.installedBadge}>
                                <CheckCircle2 size={13} color="#7ee787" />
                                <span>Installed ({formatSize(pkg.sizeBytes)})</span>
                              </div>
                            ) : isDownloading ? (
                              <div style={styles.downloadingPill}>
                                <RefreshCw size={12} className="spin-icon" color="#58a6ff" />
                                <span>Downloading... {pkg.progressPercent || 0}%</span>
                              </div>
                            ) : (
                              <button
                                onClick={() => handleInstall(pkg.id)}
                                style={styles.installBtn}
                              >
                                <Download size={12} style={{ marginRight: 4 }} /> Install Package
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Description */}
                        <div style={styles.pkgDesc}>{pkg.description}</div>

                        {/* Progress Bar (if downloading) */}
                        {isDownloading && (
                          <div style={styles.downloadProgressTrack}>
                            <div style={{ ...styles.downloadProgressFill, width: `${pkg.progressPercent || 30}%` }} />
                          </div>
                        )}

                        {/* Bottom Metadata */}
                        <div style={styles.pkgBottom}>
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            {pkg.targetFilter.map((t) => (
                              <span key={t} style={styles.targetChip}>{t}</span>
                            ))}
                          </div>

                          {pkg.repo && (
                            <a href={pkg.repo} target="_blank" rel="noreferrer" style={styles.repoLink}>
                              <span>GitHub Repository</span>
                              <ExternalLink size={10} style={{ marginLeft: 3 }} />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            /* Upload Custom ZIP Tab */
            <form onSubmit={handleCustomZipSubmit} style={styles.uploadForm}>
              <div style={styles.dropZone} onClick={() => fileInputRef.current?.click()}>
                <FileArchive size={32} color="#7ee787" style={{ marginBottom: 8 }} />
                <h4 style={{ margin: '0 0 4px 0', fontSize: '13px', color: '#f0f6fc' }}>
                  {uploadFile ? uploadFile.name : 'Select or Drag & Drop Custom SDK Archive (.zip)'}
                </h4>
                <div style={{ fontSize: '11px', color: '#8b949e' }}>
                  {uploadFile ? `${(uploadFile.size / (1024 * 1024)).toFixed(2)} MB` : 'Supports official vendor SDK distributions, custom BSPs, and CMSIS pack archives'}
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".zip"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
              </div>

              {uploadStatus && (
                <div style={{
                  ...styles.statusBox,
                  backgroundColor: uploadStatus.type === 'success' ? 'rgba(126, 231, 135, 0.1)' : 'rgba(248, 81, 73, 0.1)',
                  borderColor: uploadStatus.type === 'success' ? '#7ee787' : '#f85149',
                  color: uploadStatus.type === 'success' ? '#7ee787' : '#f85149'
                }}>
                  {uploadStatus.type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                  <span>{uploadStatus.message}</span>
                </div>
              )}

              <div style={styles.fieldGrid}>
                <div style={styles.field}>
                  <label style={styles.label}>Package Identifier</label>
                  <input
                    type="text"
                    placeholder="e.g. stm32g4_hal_custom"
                    value={customId}
                    onChange={(e) => setCustomId(e.target.value)}
                    style={styles.input}
                    required
                  />
                </div>

                <div style={styles.field}>
                  <label style={styles.label}>Display Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Custom STM32G4 HAL Drivers"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    style={styles.input}
                  />
                </div>

                <div style={styles.field}>
                  <label style={styles.label}>Vendor / Author</label>
                  <input
                    type="text"
                    placeholder="e.g. STMicroelectronics / Internal"
                    value={customVendor}
                    onChange={(e) => setCustomVendor(e.target.value)}
                    style={styles.input}
                  />
                </div>

                <div style={styles.field}>
                  <label style={styles.label}>Framework Category</label>
                  <select
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value as any)}
                    style={styles.select}
                  >
                    <option value="hal">Vendor Hardware Abstraction Layer (HAL)</option>
                    <option value="cmsis">ARM CMSIS Core / Device Support</option>
                  </select>
                </div>
              </div>

              <div style={styles.uploadActions}>
                <button
                  type="submit"
                  disabled={!uploadFile || !customId.trim() || isUploading}
                  style={{
                    ...styles.submitUploadBtn,
                    opacity: !uploadFile || !customId.trim() || isUploading ? 0.5 : 1
                  }}
                >
                  {isUploading ? <RefreshCw size={13} className="spin-icon" style={{ marginRight: 6 }} /> : <Upload size={13} style={{ marginRight: 6 }} />}
                  {isUploading ? 'Extracting & Indexing...' : 'Upload & Install Package'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(1, 4, 9, 0.8)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    backdropFilter: 'blur(3px)'
  },
  modal: {
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '10px',
    width: '680px',
    maxWidth: '92vw',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.6)',
    display: 'flex',
    flexDirection: 'column',
    maxHeight: '88vh'
  },
  header: {
    padding: '14px 18px',
    borderBottom: '1px solid #30363d',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0d1117',
    borderTopLeftRadius: '10px',
    borderTopRightRadius: '10px'
  },
  title: {
    margin: 0,
    fontSize: '14px',
    fontWeight: 700,
    color: '#f0f6fc'
  },
  closeBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    padding: '4px',
    display: 'flex',
    alignItems: 'center'
  },
  tabBar: {
    display: 'flex',
    borderBottom: '1px solid #21262d',
    backgroundColor: '#0d1117',
    padding: '0 12px'
  },
  tabBtn: {
    padding: '9px 14px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
    background: 'none',
    border: 'none',
    display: 'flex',
    alignItems: 'center',
    transition: 'all 0.15s ease'
  },
  body: {
    padding: '16px 18px',
    overflowY: 'auto',
    flex: 1
  },
  filterRow: {
    display: 'flex',
    gap: '6px'
  },
  filterPill: {
    border: '1px solid #30363d',
    borderRadius: '20px',
    padding: '3px 10px',
    fontSize: '11px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  packageList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  },
  packageCard: {
    backgroundColor: '#0d1117',
    border: '1px solid #21262d',
    borderRadius: '8px',
    padding: '12px 14px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  pkgTop: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start'
  },
  pkgName: {
    fontSize: '13px',
    fontWeight: 700,
    color: '#f0f6fc'
  },
  categoryBadge: {
    fontSize: '9.5px',
    fontWeight: 700,
    borderRadius: '3px',
    border: '1px solid',
    padding: '1px 5px'
  },
  versionBadge: {
    fontSize: '10px',
    color: '#8b949e',
    fontFamily: 'monospace'
  },
  pkgVendor: {
    fontSize: '11px',
    color: '#8b949e',
    marginTop: '2px'
  },
  pkgDesc: {
    fontSize: '11.5px',
    color: '#c9d1d9',
    lineHeight: 1.4
  },
  downloadProgressTrack: {
    height: '6px',
    backgroundColor: '#161b22',
    borderRadius: '3px',
    overflow: 'hidden',
    marginTop: '4px'
  },
  downloadProgressFill: {
    height: '100%',
    backgroundColor: '#58a6ff',
    transition: 'width 0.2s ease'
  },
  pkgBottom: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '4px'
  },
  targetChip: {
    fontSize: '9.5px',
    fontFamily: 'monospace',
    color: '#8b949e',
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '3px',
    padding: '1px 5px'
  },
  repoLink: {
    display: 'flex',
    alignItems: 'center',
    fontSize: '11px',
    color: '#58a6ff',
    textDecoration: 'none'
  },
  installedBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '11px',
    fontWeight: 600,
    color: '#7ee787',
    backgroundColor: 'rgba(126, 231, 135, 0.1)',
    border: '1px solid rgba(126, 231, 135, 0.3)',
    borderRadius: '4px',
    padding: '3px 8px'
  },
  downloadingPill: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '11px',
    color: '#58a6ff',
    backgroundColor: 'rgba(88, 166, 255, 0.1)',
    border: '1px solid rgba(88, 166, 255, 0.3)',
    borderRadius: '4px',
    padding: '3px 8px'
  },
  installBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#238636',
    border: 'none',
    borderRadius: '4px',
    color: '#ffffff',
    fontSize: '11px',
    fontWeight: 600,
    padding: '4px 10px',
    cursor: 'pointer'
  },
  uploadForm: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px'
  },
  dropZone: {
    border: '2px dashed #30363d',
    borderRadius: '8px',
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    backgroundColor: '#0d1117',
    transition: 'border-color 0.15s ease'
  },
  fieldGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px'
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  },
  label: {
    fontSize: '11px',
    fontWeight: 600,
    color: '#8b949e'
  },
  input: {
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '5px',
    color: '#f0f6fc',
    fontSize: '12px',
    padding: '6px 10px',
    outline: 'none'
  },
  select: {
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '5px',
    color: '#f0f6fc',
    fontSize: '12px',
    padding: '6px 10px',
    outline: 'none',
    cursor: 'pointer'
  },
  uploadActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    marginTop: '6px'
  },
  submitUploadBtn: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#238636',
    border: 'none',
    borderRadius: '6px',
    color: '#ffffff',
    fontSize: '12px',
    fontWeight: 600,
    padding: '7px 16px',
    cursor: 'pointer'
  },
  statusBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 12px',
    borderRadius: '6px',
    border: '1px solid',
    fontSize: '12px'
  },
  emptyState: {
    textAlign: 'center',
    color: '#8b949e',
    fontSize: '12px',
    fontStyle: 'italic',
    padding: '24px 0'
  }
};
