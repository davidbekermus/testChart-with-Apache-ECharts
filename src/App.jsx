import { useState, useEffect, useRef, useCallback } from 'react';
import EChartsPanel from '../LargeChartsPanel.jsx';
import UPlotChart   from './UPlotChart.jsx';
import ChartToolbar from './ChartToolbar.jsx';
import StatsBar     from './StatsBar.jsx';

const POINTS_PER_SERIES = 500_000;
const SERIES_COUNT      = 10;
const NAV_H             = 49;   // tab bar
const TOOL_H            = 48;   // toolbar
const STATS_H           = 36;   // stats bar
const CHROME            = NAV_H + TOOL_H + STATS_H; // 133px total

// Single-chart height
const H1 = `calc(100vh - ${CHROME}px)`;
// Compare mode: split in half
const H2 = `calc((100vh - ${CHROME}px) / 2)`;

export default function App() {
  const [tab, setTab]             = useState('echarts');       // 'echarts' | 'uplot' | 'compare'
  const [chartData, setChartData] = useState(null);
  const [mode, setMode]           = useState('pan');
  const [crosshair, setCrosshair] = useState(false);
  const [showLegend, setShowLegend] = useState(true);
  const [renderTimes, setRenderTimes] = useState({ echarts: null, uplot: null });

  const echartsRef = useRef(null);
  const uplotRef   = useRef(null);
  // Prevents sync-zoom from causing an infinite loop
  const syncingRef = useRef(false);

  // ── Data generation ────────────────────────────────────────────────────────
  useEffect(() => {
    const worker = new Worker(new URL('./dataWorker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data: { x, ys } }) => {
      setChartData({ x: new Float64Array(x), ys: ys.map((b) => new Float64Array(b)) });
      worker.terminate();
    };
    worker.postMessage({ count: POINTS_PER_SERIES, seriesCount: SERIES_COUNT });
    return () => worker.terminate();
  }, []);

  // ── Toolbar actions ────────────────────────────────────────────────────────
  const applyToAll = (method, value) => {
    echartsRef.current?.[method]?.(value);
    uplotRef.current?.[method]?.(value);
  };

  const handleModeChange     = (m) => { setMode(m);           applyToAll('setMode', m); };
  const handleCrosshairChange = (v) => { setCrosshair(v);     applyToAll('setCrosshair', v); };
  const handleLegendChange    = (v) => { setShowLegend(v);    applyToAll('setLegend', v); };

  // Active ref (used for single-chart actions like zoom in/out, save)
  const activeRef = () => tab === 'uplot' ? uplotRef : echartsRef;

  // ── Sync zoom (Compare mode) ───────────────────────────────────────────────
  // onZoom fired by either chart — apply same range to the other
  const handleEChartsZoom = useCallback(({ min, max }) => {
    if (syncingRef.current) return;
    syncingRef.current = true;
    uplotRef.current?.applyRange({ min, max });
    syncingRef.current = false;
  }, []);

  const handleUPlotZoom = useCallback(({ min, max }) => {
    if (syncingRef.current) return;
    syncingRef.current = true;
    echartsRef.current?.applyRange({ min, max });
    syncingRef.current = false;
  }, []);

  const isCompare = tab === 'compare';

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif' }}>

      {/* ── Tab bar ── */}
      <div style={styles.nav}>
        <span style={styles.brand}>Chart Benchmark — 10 series × 500k pts</span>
        {['echarts', 'uplot', 'compare'].map((t) => (
          <button key={t} style={tabBtn(tab === t)} onClick={() => setTab(t)}>
            {{ echarts: 'Apache ECharts', uplot: 'uPlot', compare: '⚡ Compare' }[t]}
          </button>
        ))}
      </div>

      {/* ── Toolbar ── */}
      {chartData && (
        <div style={styles.toolbar}>
          <ChartToolbar
            mode={mode} crosshair={crosshair} showLegend={showLegend}
            onZoomIn={()  => { echartsRef.current?.zoomIn();  uplotRef.current?.zoomIn();  }}
            onZoomOut={()  => { echartsRef.current?.zoomOut(); uplotRef.current?.zoomOut(); }}
            onReset={()  => { echartsRef.current?.reset();   uplotRef.current?.reset();   }}
            onSave={() => activeRef().current?.saveImage()}
            onModeChange={handleModeChange}
            onCrosshairChange={handleCrosshairChange}
            onLegendChange={handleLegendChange}
          />
        </div>
      )}

      {/* ── Stats bar ── */}
      {chartData && (
        <StatsBar
          echartsRef={echartsRef} uplotRef={uplotRef}
          activeTab={tab === 'compare' ? 'echarts' : tab}
          renderTimes={renderTimes}
        />
      )}

      {/* ── Loading ── */}
      {!chartData && (
        <div style={{ ...styles.center, height: `calc(100vh - ${NAV_H}px)` }}>
          <div style={styles.spinner} />
          <span style={{ color: '#555', fontSize: 15 }}>Generating 5 million data points…</span>
        </div>
      )}

      {/* ── Charts ── */}
      {chartData && (
        <>
          {/* ECharts — visible on 'echarts' tab or 'compare' */}
          <div style={{ display: (tab === 'echarts' || isCompare) ? 'block' : 'none' }}>
            {isCompare && <ChartLabel>Apache ECharts</ChartLabel>}
            <EChartsPanel
              ref={echartsRef}
              x={chartData.x} ys={chartData.ys}
              visible={tab === 'echarts' || isCompare}
              height={isCompare ? H2 : H1}
              onRenderTime={(ms) => setRenderTimes((p) => ({ ...p, echarts: ms }))}
              onZoom={isCompare ? handleEChartsZoom : undefined}
            />
          </div>

          {/* uPlot — visible on 'uplot' tab or 'compare' */}
          <div style={{ display: (tab === 'uplot' || isCompare) ? 'block' : 'none' }}>
            {isCompare && <ChartLabel>uPlot</ChartLabel>}
            <UPlotChart
              ref={uplotRef}
              x={chartData.x} ys={chartData.ys}
              visible={tab === 'uplot' || isCompare}
              height={isCompare ? H2 : H1}
              onRenderTime={(ms) => setRenderTimes((p) => ({ ...p, uplot: ms }))}
              onZoom={isCompare ? handleUPlotZoom : undefined}
            />
          </div>
        </>
      )}
    </div>
  );
}

function ChartLabel({ children }) {
  return (
    <div style={{ padding: '3px 12px', fontSize: 11, fontWeight: 700,
      background: '#e8edf8', color: '#5470c6', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
      {children}
    </div>
  );
}

const styles = {
  nav: {
    display: 'flex', alignItems: 'center', gap: 4,
    height: NAV_H, padding: '0 16px',
    borderBottom: '1px solid #e0e0e0',
    background: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  },
  brand: { fontWeight: 700, fontSize: 13, marginRight: 12, color: '#333' },
  toolbar: {
    display: 'flex', alignItems: 'center',
    height: TOOL_H, padding: '0 16px',
    borderBottom: '1px solid #e8e8e8',
    background: '#fafafa', overflowX: 'auto',
  },
  center: {
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center', gap: 16,
  },
  spinner: {
    width: 36, height: 36,
    border: '4px solid #ddd', borderTop: '4px solid #5470c6',
    borderRadius: '50%', animation: 'spin 0.8s linear infinite',
  },
};

function tabBtn(active) {
  return {
    padding: '6px 18px', fontSize: 13, fontWeight: active ? 700 : 400,
    border: 'none', borderBottom: active ? '3px solid #5470c6' : '3px solid transparent',
    background: 'none', cursor: 'pointer', color: active ? '#5470c6' : '#666',
    transition: 'color 0.15s',
  };
}
