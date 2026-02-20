import { useRef } from 'react';

const STATUSES = ['Completed', 'Pending', 'Failed'];

export default function Toolbar({
  merchantFilter,
  onMerchantFilter,
  statusFilter,
  onStatusFilter,
  onReset,
  displayCount,
  totalCount,
}) {
  const inputRef = useRef(null);

  const handleInput = (e) => {
    onMerchantFilter(e.target.value);
  };

  return (
    <div className="toolbar">
      <div className="toolbar-group">
        <span className="toolbar-label">Merchant</span>
        <input
          ref={inputRef}
          type="text"
          className="filter-input"
          placeholder="Filter by merchant..."
          value={merchantFilter}
          onChange={handleInput}
          data-test-id="filter-merchant"
        />
      </div>

      <div className="toolbar-group">
        <span className="toolbar-label">Status</span>
        {STATUSES.map(status => (
          <button
            key={status}
            className={`quick-filter-btn status-${status}${statusFilter === status ? ' active' : ''}`}
            onClick={() => onStatusFilter(status)}
            data-test-id={`quick-filter-${status}`}
          >
            {status}
          </button>
        ))}
      </div>

      <button className="reset-btn" onClick={onReset}>
        Reset
      </button>

      <div className="filter-count" data-test-id="filter-count">
        Showing <strong>{displayCount.toLocaleString()}</strong> of {totalCount.toLocaleString()} rows
      </div>
    </div>
  );
}