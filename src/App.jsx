import { useState, useEffect, useCallback } from 'react';
import VirtualGrid from './components/VirtualGrid.jsx';
import DebugPanel from './components/DebugPanel.jsx';
import Toolbar from './components/Toolbar.jsx';

export default function App() {
  const [allData, setAllData] = useState([]);
  const [displayData, setDisplayData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // Sort state
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');

  // Filter state
  const [merchantFilter, setMerchantFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Debug metrics
  const [debugMetrics, setDebugMetrics] = useState({
    fps: 0,
    renderedRows: 0,
    scrollPosition: 0,
    totalRows: 0,
  });

  // Load data
  useEffect(() => {
    fetch('/transactions.json')
      .then(r => {
        if (!r.ok) throw new Error('Failed to load transactions.json');
        return r.json();
      })
      .then(data => {
        setAllData(data);
        setDisplayData(data);
        setDebugMetrics(prev => ({ ...prev, totalRows: data.length }));
        setLoading(false);
      })
      .catch(err => {
        setLoadError(err.message);
        setLoading(false);
      });
  }, []);

  // Apply sort + filter whenever dependencies change
  const applyTransforms = useCallback((data, sk, sd, mf, sf) => {
    let result = data;

    // Filter by merchant
    if (mf) {
      const lower = mf.toLowerCase();
      result = result.filter(r => r.merchant.toLowerCase().includes(lower));
    }

    // Filter by status
    if (sf) {
      result = result.filter(r => r.status === sf);
    }

    // Sort
    if (sk) {
      result = [...result].sort((a, b) => {
        let av = a[sk];
        let bv = b[sk];
        if (typeof av === 'number' && typeof bv === 'number') {
          return sd === 'asc' ? av - bv : bv - av;
        }
        av = String(av);
        bv = String(bv);
        return sd === 'asc'
          ? av.localeCompare(bv)
          : bv.localeCompare(av);
      });
    }

    return result;
  }, []);

  // Debounced filter application
  useEffect(() => {
    if (allData.length === 0) return;
    const timer = setTimeout(() => {
      const result = applyTransforms(allData, sortKey, sortDir, merchantFilter, statusFilter);
      setDisplayData(result);
    }, 250);
    return () => clearTimeout(timer);
  }, [allData, sortKey, sortDir, merchantFilter, statusFilter, applyTransforms]);

  const handleSort = useCallback((key) => {
    setSortKey(prev => {
      if (prev === key) {
        setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        return key;
      }
      setSortDir('asc');
      return key;
    });
  }, []);

  const handleMerchantFilter = useCallback((val) => {
    setMerchantFilter(val);
  }, []);

  const handleStatusFilter = useCallback((status) => {
    setStatusFilter(prev => prev === status ? '' : status);
  }, []);

  const handleReset = useCallback(() => {
    setMerchantFilter('');
    setStatusFilter('');
    setSortKey(null);
    setSortDir('asc');
  }, []);

  const updateDebug = useCallback((updates) => {
    setDebugMetrics(prev => ({ ...prev, ...updates }));
  }, []);

  if (loading) {
    return (
      <div className="app">
        <div className="app-header">
          <div className="app-logo">
            <div className="logo-dot" />
            FinGrid
          </div>
        </div>
        <div className="loading-screen">
          <div className="loading-text">Loading 1,000,000 transactions...</div>
          <div className="loading-bar"><div className="loading-fill" /></div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Run <code style={{ color: 'var(--accent)' }}>npm run generate-data</code> if this takes too long
          </div>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="app">
        <div className="loading-screen">
          <div style={{ color: 'var(--danger)', fontSize: 14 }}>Error: {loadError}</div>
          <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>
            Run <code style={{ color: 'var(--accent)' }}>npm run generate-data</code> to create the dataset
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-logo">
          <div className="logo-dot" />
          FinGrid
        </div>
        <div className="app-meta">
          <span>{displayData.length.toLocaleString()}</span> / {allData.length.toLocaleString()} rows
          {sortKey && <span style={{ color: 'var(--warn)' }}>↕ {sortKey}</span>}
        </div>
      </header>

      <Toolbar
        merchantFilter={merchantFilter}
        onMerchantFilter={handleMerchantFilter}
        statusFilter={statusFilter}
        onStatusFilter={handleStatusFilter}
        onReset={handleReset}
        displayCount={displayData.length}
        totalCount={allData.length}
      />

      <div className="grid-wrapper">
        <VirtualGrid
          data={displayData}
          sortKey={sortKey}
          sortDir={sortDir}
          onSort={handleSort}
          onDebugUpdate={updateDebug}
        />
      </div>

      <DebugPanel metrics={debugMetrics} />
    </div>
  );
}