const ICONS = {
  zoomIn: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
      <line x1="11" y1="8" x2="11" y2="14" /><line x1="8" y1="11" x2="14" y2="11" />
    </svg>
  ),
  zoomOut: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
      <line x1="8" y1="11" x2="14" y2="11" />
    </svg>
  ),
  reset: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  ),
  pan: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2" />
      <path d="M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2" />
      <path d="M10 10.5a2 2 0 0 0-2-2 2 2 0 0 0-2 2V18a6 6 0 0 0 6 6h2a6 6 0 0 0 6-6v-5a2 2 0 0 0-2-2 2 2 0 0 0-2 2" />
    </svg>
  ),
  selectZoom: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="4 2">
      <rect x="3" y="3" width="18" height="18" rx="1" />
    </svg>
  ),
  save: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  ),
  crosshair: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <circle cx="12" cy="12" r="3" />
      <line x1="12" y1="2" x2="12" y2="6" /><line x1="12" y1="18" x2="12" y2="22" />
      <line x1="2" y1="12" x2="6" y2="12" /><line x1="18" y1="12" x2="22" y2="12" />
    </svg>
  ),
  legend: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <line x1="9" y1="6" x2="20" y2="6" /><line x1="9" y1="12" x2="20" y2="12" />
      <line x1="9" y1="18" x2="20" y2="18" />
      <rect x="3" y="4.5" width="4" height="3" rx="0.5" fill="currentColor" stroke="none" />
      <rect x="3" y="10.5" width="4" height="3" rx="0.5" fill="currentColor" stroke="none" />
      <rect x="3" y="16.5" width="4" height="3" rx="0.5" fill="currentColor" stroke="none" />
    </svg>
  ),
};

function Btn({ icon, label, onClick, active, title }) {
  return (
    <button
      onClick={onClick}
      title={title || label}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 5,
        padding: '4px 10px',
        fontSize: 12,
        fontWeight: 500,
        border: '1px solid',
        borderColor: active ? '#5470c6' : '#d0d0d0',
        borderRadius: 5,
        background: active ? '#eef2ff' : '#fff',
        color: active ? '#5470c6' : '#444',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
        transition: 'all 0.15s',
      }}
    >
      {icon}
      {label}
    </button>
  );
}

function Divider() {
  return <div style={{ width: 1, height: 20, background: '#e0e0e0', margin: '0 4px' }} />;
}

export default function ChartToolbar({ onZoomIn, onZoomOut, onReset, onSave,
  mode, onModeChange, crosshair, onCrosshairChange, showLegend, onLegendChange }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
      {/* Zoom controls */}
      <Btn icon={ICONS.zoomIn}  label="Zoom In"  onClick={onZoomIn}  title="Zoom in 2×" />
      <Btn icon={ICONS.zoomOut} label="Zoom Out" onClick={onZoomOut} title="Zoom out 2×" />
      <Btn icon={ICONS.reset}   label="Reset"    onClick={onReset}   title="Reset to full view" />

      <Divider />

      {/* Interaction mode toggle */}
      <Btn
        icon={ICONS.selectZoom}
        label="Box Zoom"
        onClick={() => onModeChange('zoom')}
        active={mode === 'zoom'}
        title="Drag to zoom"
      />
      <Btn
        icon={ICONS.pan}
        label="Pan"
        onClick={() => onModeChange('pan')}
        active={mode === 'pan'}
        title="Drag to pan"
      />

      <Divider />

      {/* Toggles */}
      <Btn
        icon={ICONS.crosshair}
        label="Crosshair"
        onClick={() => onCrosshairChange(!crosshair)}
        active={crosshair}
        title="Toggle crosshair"
      />
      <Btn
        icon={ICONS.legend}
        label="Legend"
        onClick={() => onLegendChange(!showLegend)}
        active={showLegend}
        title="Toggle legend"
      />

      <Divider />

      {/* Save */}
      <Btn icon={ICONS.save} label="Save PNG" onClick={onSave} title="Save chart as PNG" />
    </div>
  );
}
