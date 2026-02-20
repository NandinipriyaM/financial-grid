export default function DebugPanel({ metrics }) {
  const { fps, renderedRows, scrollPosition, totalRows } = metrics;

  const fpsClass = fps >= 55 ? '' : fps >= 30 ? ' fps-warn' : ' fps-bad';

  return (
    <div className="debug-panel" data-test-id="debug-panel">
      <div className="debug-title">⬡ Debug Panel</div>

      <div className="debug-metric">
        <span className="debug-metric-label">FPS</span>
        <span className={`debug-metric-value debug-fps-value${fpsClass}`} data-test-id="debug-fps">
          {fps}
        </span>
      </div>

      <div className="debug-metric">
        <span className="debug-metric-label">DOM Rows</span>
        <span className="debug-metric-value" data-test-id="debug-rendered-rows">
          {renderedRows}
        </span>
      </div>

      <div className="debug-metric">
        <span className="debug-metric-label">Position</span>
        <span className="debug-metric-value" data-test-id="debug-scroll-position">
          Row {scrollPosition.toLocaleString()} / {totalRows.toLocaleString()}
        </span>
      </div>
    </div>
  );
}