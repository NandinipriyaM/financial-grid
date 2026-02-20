import { useRef, useState, useEffect, useCallback } from 'react';

const ROW_HEIGHT = 40;
const BUFFER = 10; // rows above/below viewport

const COLUMNS = [
  { key: 'id', label: 'ID', className: 'col-id', sortable: true },
  { key: 'date', label: 'Date', className: 'col-date', sortable: true },
  { key: 'merchant', label: 'Merchant', className: 'col-merchant', sortable: true },
  { key: 'category', label: 'Category', className: 'col-category', sortable: true },
  { key: 'amount', label: 'Amount', className: 'col-amount', sortable: true, testId: 'header-amount' },
  { key: 'status', label: 'Status', className: 'col-status', sortable: true },
  { key: 'description', label: 'Description', className: 'col-description', sortable: false },
];

function formatDate(iso) {
  return iso ? iso.slice(0, 10) : '';
}

function formatAmount(amount) {
  return '$' + amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export default function VirtualGrid({ data, sortKey, sortDir, onSort, onDebugUpdate }) {
  const scrollRef = useRef(null);
  const windowRef = useRef(null);
  const rafRef = useRef(null);
  const fpsFramesRef = useRef([]);
  const lastScrollTopRef = useRef(0);

  const [selectedRows, setSelectedRows] = useState(new Set());
  const [editingCell, setEditingCell] = useState(null); // { rowIndex, colKey }
  const [editValue, setEditValue] = useState('');
  const [localData, setLocalData] = useState(data);

  // Visible window state
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 50 });
  const [scrollTop, setScrollTop] = useState(0);

  // Sync localData when data prop changes
  useEffect(() => {
    setLocalData(data);
    setSelectedRows(new Set());
    setEditingCell(null);
    // Reset scroll
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
    setScrollTop(0);
    setVisibleRange({ start: 0, end: 50 });
  }, [data]);

  const totalHeight = localData.length * ROW_HEIGHT;

  // Compute visible range from scroll position
  const computeRange = useCallback((st) => {
    if (!scrollRef.current) return;
    const viewportHeight = scrollRef.current.clientHeight;
    const startRaw = Math.floor(st / ROW_HEIGHT) - BUFFER;
    const start = Math.max(0, startRaw);
    const endRaw = Math.ceil((st + viewportHeight) / ROW_HEIGHT) + BUFFER;
    const end = Math.min(localData.length, endRaw);
    return { start, end };
  }, [localData.length]);

  // FPS tracking
  const trackFPS = useCallback(() => {
    const now = performance.now();
    fpsFramesRef.current.push(now);
    // Keep only last 1 second of frames
    fpsFramesRef.current = fpsFramesRef.current.filter(t => now - t < 1000);
    return fpsFramesRef.current.length;
  }, []);

  // RAF-based scroll handler
  const onScroll = useCallback(() => {
    if (rafRef.current) return; // throttle to rAF
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      if (!scrollRef.current) return;
      const st = scrollRef.current.scrollTop;
      lastScrollTopRef.current = st;

      const range = computeRange(st);
      if (!range) return;

      setScrollTop(st);
      setVisibleRange(range);

      const fps = trackFPS();
      const firstRow = Math.floor(st / ROW_HEIGHT);
      onDebugUpdate({
        fps,
        renderedRows: range.end - range.start,
        scrollPosition: firstRow,
      });
    });
  }, [computeRange, trackFPS, onDebugUpdate]);

  // Continuous FPS update even when not scrolling
  useEffect(() => {
    let animId;
    const loop = () => {
      const fps = trackFPS();
      onDebugUpdate(prev => ({ ...prev, fps }));
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [trackFPS, onDebugUpdate]);

  // Update debug on data change
  useEffect(() => {
    onDebugUpdate({ totalRows: localData.length });
  }, [localData.length, onDebugUpdate]);

  // Initial range computation
  useEffect(() => {
    const range = computeRange(0);
    if (range) setVisibleRange(range);
  }, [computeRange]);

  // Row selection
  const handleRowClick = useCallback((e, rowIndex) => {
    const multiSelect = e.ctrlKey || e.metaKey;
    setSelectedRows(prev => {
      const next = new Set(prev);
      if (multiSelect) {
        if (next.has(rowIndex)) next.delete(rowIndex);
        else next.add(rowIndex);
      } else {
        next.clear();
        next.add(rowIndex);
      }
      return next;
    });
  }, []);

  // Cell editing
  const handleCellDoubleClick = useCallback((e, rowIndex, colKey) => {
    e.stopPropagation();
    setEditingCell({ rowIndex, colKey });
    setEditValue(String(localData[rowIndex][colKey]));
  }, [localData]);

  const handleEditKeyDown = useCallback((e, rowIndex, colKey) => {
    if (e.key === 'Enter') {
      setLocalData(prev => {
        const copy = [...prev];
        copy[rowIndex] = { ...copy[rowIndex], [colKey]: editValue };
        return copy;
      });
      setEditingCell(null);
    } else if (e.key === 'Escape') {
      setEditingCell(null);
    }
  }, [editValue]);

  const handleEditBlur = useCallback((rowIndex, colKey) => {
    setLocalData(prev => {
      const copy = [...prev];
      copy[rowIndex] = { ...copy[rowIndex], [colKey]: editValue };
      return copy;
    });
    setEditingCell(null);
  }, [editValue]);

  // Translate Y for window element
  const translateY = visibleRange.start * ROW_HEIGHT;

  const visibleRows = localData.slice(visibleRange.start, visibleRange.end);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      {/* Fixed header */}
      <div className="grid-header">
        {COLUMNS.map(col => (
          <div
            key={col.key}
            className={`grid-header-cell ${col.className}${sortKey === col.key ? ' sorted' : ''}`}
            onClick={() => col.sortable && onSort(col.key)}
            data-test-id={col.testId || `header-${col.key}`}
            style={{ cursor: col.sortable ? 'pointer' : 'default' }}
          >
            {col.label}
            {col.sortable && sortKey === col.key && (
              <span className="sort-arrow">{sortDir === 'asc' ? '▲' : '▼'}</span>
            )}
          </div>
        ))}
      </div>

      {/* Scrollable container with virtual rows */}
      <div
        className="grid-scroll-container"
        ref={scrollRef}
        onScroll={onScroll}
        data-test-id="grid-scroll-container"
      >
        {/* Sizer creates full scrollable height */}
        <div
          className="grid-sizer"
          style={{ height: totalHeight }}
          aria-hidden="true"
        />

        {/* Window of visible rows, GPU-translated */}
        <div
          className="grid-row-window"
          ref={windowRef}
          style={{ transform: `translateY(${translateY}px)` }}
          data-test-id="grid-row-window"
        >
          {localData.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">⊘</div>
              No rows match your filters
            </div>
          ) : (
            visibleRows.map((row, localIdx) => {
              const globalIdx = visibleRange.start + localIdx;
              const isSelected = selectedRows.has(globalIdx);
              const isEven = globalIdx % 2 === 0;

              return (
                <div
                  key={row.id}
                  className={`grid-row${isSelected ? ' selected' : ''}${isEven ? ' row-even' : ''}`}
                  style={{ height: ROW_HEIGHT }}
                  onClick={(e) => handleRowClick(e, globalIdx)}
                  data-test-id={`virtual-row-${globalIdx}`}
                  data-selected={isSelected ? 'true' : undefined}
                >
                  {COLUMNS.map(col => {
                    const isEditing = editingCell && editingCell.rowIndex === globalIdx && editingCell.colKey === col.key;
                    const val = row[col.key];

                    // Generate cell test-id: cell-{rowIndex}-{colKey}
                    const cellTestId = `cell-${globalIdx}-${col.key}`;

                    return (
                      <div
                        key={col.key}
                        className={`grid-cell ${col.className} cell-${col.key}`}
                        data-test-id={cellTestId}
                        onDoubleClick={(e) => handleCellDoubleClick(e, globalIdx, col.key)}
                        title={String(val)}
                      >
                        {isEditing ? (
                          <input
                            className="cell-editor"
                            value={editValue}
                            autoFocus
                            onChange={e => setEditValue(e.target.value)}
                            onKeyDown={e => handleEditKeyDown(e, globalIdx, col.key)}
                            onBlur={() => handleEditBlur(globalIdx, col.key)}
                            onClick={e => e.stopPropagation()}
                          />
                        ) : col.key === 'status' ? (
                          <span className={`status-badge status-${val}`}>{val}</span>
                        ) : col.key === 'amount' ? (
                          formatAmount(val)
                        ) : col.key === 'date' ? (
                          formatDate(val)
                        ) : (
                          val
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}