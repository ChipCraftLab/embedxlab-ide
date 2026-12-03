import React, { useState, useEffect } from 'react';
import { Search, ChevronRight, ChevronDown, FileText, X } from 'lucide-react';
import { SearchResult } from '../../types';

interface GlobalSearchPaneProps {
  projectId: string;
  onOpenFile: (file: string, line: number) => void;
  onClose: () => void;
}

export const GlobalSearchPane: React.FC<GlobalSearchPaneProps> = ({ projectId, onOpenFile, onClose }) => {
  const [query, setQuery] = useState('');
  const [isRegex, setIsRegex] = useState(false);
  const [matchCase, setMatchCase] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [expandedFiles, setExpandedFiles] = useState<Record<string, boolean>>({});

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    setIsSearching(true);
    setError(null);
    setHasSearched(true);
    
    try {
      const res = await fetch(`http://localhost:3001/api/projects/${projectId}/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, isRegex, matchCase })
      });
      
      const data = await res.json();
      if (data.success) {
        setResults(data.results || []);
        
        // Auto-expand all files
        const grouped = groupResults(data.results || []);
        const newExpanded: Record<string, boolean> = {};
        Object.keys(grouped).forEach(k => newExpanded[k] = true);
        setExpandedFiles(newExpanded);
      } else {
        setError(data.error);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSearching(false);
    }
  };

  const groupResults = (res: SearchResult[]) => {
    const map: Record<string, SearchResult[]> = {};
    for (const r of res) {
      if (!map[r.file]) map[r.file] = [];
      map[r.file].push(r);
    }
    return map;
  };

  const toggleFile = (file: string) => {
    setExpandedFiles(prev => ({ ...prev, [file]: !prev[file] }));
  };

  const groupedResults = groupResults(results);
  const fileCount = Object.keys(groupedResults).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: 'var(--bg-app)', color: 'var(--text-primary)', borderRight: '1px solid var(--border-color)' }}>
      <div style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)' }}>
        <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.5px' }}>Search</span>
      </div>

      <div style={{ padding: '12px' }}>
        <form onSubmit={handleSearch}>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search in project..."
              style={{
                width: '100%',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-color)',
                borderRadius: '4px',
                padding: '6px 28px 6px 8px',
                color: 'var(--text-primary)',
                fontSize: '13px',
                outline: 'none',
                boxSizing: 'border-box'
              }}
              autoFocus
            />
          </div>
          
          <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
            <button
              type="button"
              onClick={() => setMatchCase(!matchCase)}
              style={{
                backgroundColor: matchCase ? 'var(--color-accent)' : 'var(--bg-surface)',
                color: matchCase ? '#ffffff' : 'var(--text-primary)',
                border: '1px solid var(--border-color)',
                borderRadius: '4px',
                padding: '4px 8px',
                fontSize: '11px',
                cursor: 'pointer',
                flex: 1
              }}
            >
              Aa (Match Case)
            </button>
            <button
              type="button"
              onClick={() => setIsRegex(!isRegex)}
              style={{
                backgroundColor: isRegex ? 'var(--color-accent)' : 'var(--bg-surface)',
                color: isRegex ? '#ffffff' : 'var(--text-primary)',
                border: '1px solid var(--border-color)',
                borderRadius: '4px',
                padding: '4px 8px',
                fontSize: '11px',
                cursor: 'pointer',
                flex: 1
              }}
            >
              .* (Regex)
            </button>
          </div>
        </form>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '0 12px 12px 12px' }}>
        {isSearching && <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Searching...</div>}
        {error && <div style={{ fontSize: '12px', color: '#ff7b72' }}>Error: {error}</div>}
        
        {!isSearching && !error && hasSearched && results.length === 0 && (
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>No results found.</div>
        )}

        {!isSearching && results.length > 0 && (
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
              {results.length} results in {fileCount} files
            </div>
            
            {Object.keys(groupedResults).map(file => (
              <div key={file} style={{ marginBottom: '8px' }}>
                <div 
                  onClick={() => toggleFile(file)}
                  style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    cursor: 'pointer',
                    padding: '4px 0',
                    color: 'var(--text-primary)'
                  }}
                >
                  <span style={{ marginRight: '4px' }}>
                    {expandedFiles[file] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </span>
                  <FileText size={14} color="var(--color-accent)" style={{ marginRight: '6px' }} />
                  <span style={{ fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {file}
                  </span>
                  <span style={{ marginLeft: 'auto', fontSize: '11px', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', padding: '1px 6px', borderRadius: '10px' }}>
                    {groupedResults[file].length}
                  </span>
                </div>
                
                {expandedFiles[file] && (
                  <div style={{ paddingLeft: '24px' }}>
                    {groupedResults[file].map((r, idx) => (
                      <div 
                        key={idx}
                        onClick={() => onOpenFile(r.file, r.line)}
                        style={{
                          fontSize: '12px',
                          color: 'var(--text-secondary)',
                          padding: '3px 4px',
                          borderRadius: '3px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'flex-start',
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-all'
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                      >
                        <span style={{ color: 'var(--color-accent)', marginRight: '8px', minWidth: '24px', textAlign: 'right', fontWeight: 600 }}>{r.line}</span>
                        <span style={{ color: 'var(--text-primary)' }}>{r.content}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
