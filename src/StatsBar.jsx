import { useState, useEffect, useRef } from 'react';

// Live FPS measured via requestAnimationFrame
function useFPS() {
  const [fps, setFps] = useState(0);
  useEffect(() => {
    let frames = 0, last = performance.now(), id;
    const tick = (now) => {
      frames++;
      if (now - last >= 600) {
        setFps(Math.round(frames * 1000 / (now - last)));
        frames = 0; last = now;
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);
  return fps;
}

function fpsColor(fps) {
  if (fps >= 55) return '#22c55e'; // green
  if (fps >= 30) return '#f59e0b'; // amber
  return '#ef4444';                // red
}

function renderColor(ms) {
  if (!ms) return '#888';
  if (ms < 300)  return '#22c55e';
  if (ms < 1000) return '#f59e0b';
  return '#ef4444';
}

const nextFrame = () => new Promise((r) => requestAnimationFrame(r));

export default function StatsBar({ echartsRef, uplotRef, activeTab, renderTimes }) {
  const fps = useFPS();
  const [benchResult, setBenchResult] = useState(null);
  const [running, setRunning] = useState(false);

  const runBenchmark = async () => {
    const ref = activeTab === 'echarts' ? echartsRef : uplotRef;
    if (!ref?.current) return;
    setRunning(true);
    setBenchResult(null);

    ref.current.reset();
    await nextFrame();

    const N = 10;
    const t0 = performance.now();
    for (let i = 0; i < N; i++) {
      if (i % 2 === 0) ref.current.zoomIn();
      else             ref.current.zoomOut();
      await nextFrame();
    }
    const total = performance.now() - t0;
    ref.current.reset();

    setBenchResult({ total: total.toFixed(0), avg: (total / N).toFixed(1) });
    setRunning(false);
  };

  const ec = renderTimes.echarts;
  const up = renderTimes.uplot;

  return (
    <div style={styles.bar}>
      {/* Render times */}
      <Stat label="ECharts render" value={ec ? `${ec} ms` : '…'} color={renderColor(ec)} />
      <Divider />
      <Stat label="uPlot render" value={up ? `${up} ms` : '…'} color={renderColor(up)} />
      <Divider />

      {/* Live FPS */}
      <Stat label="FPS" value={fps || '–'} color={fpsColor(fps)}
        title="Page FPS via requestAnimationFrame — drops when chart is slow to paint" />
      <Divider />

      {/* Benchmark */}
      <button onClick={runBenchmark} disabled={running} style={styles.benchBtn}>
        {running ? 'Running…' : '▶ Benchmark (10 zooms)'}
      </button>
      {benchResult && (
        <span style={{ fontSize: 12, color: '#444' }}>
          <b style={{ color: '#5470c6' }}>{benchResult.total} ms</b> total &nbsp;
          <b style={{ color: '#5470c6' }}>{benchResult.avg} ms</b>/op
          &nbsp;({activeTab === 'echarts' ? 'ECharts' : 'uPlot'})
        </span>
      )}
    </div>
  );
}

function Stat({ label, value, color, title }) {
  return (
    <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12 }} title={title}>
      <span style={{ color: '#888' }}>{label}:</span>
      <strong style={{ color, minWidth: 52 }}>{value}</strong>
    </span>
  );
}

function Divider() {
  return <div style={{ width: 1, height: 16, background: '#e0e0e0', margin: '0 6px' }} />;
}

const styles = {
  bar: {
    display: 'flex', alignItems: 'center', gap: 6,
    height: 36, padding: '0 16px',
    borderBottom: '1px solid #e8e8e8',
    background: '#f0f4ff',
    flexWrap: 'wrap', overflowX: 'auto',
  },
  benchBtn: {
    padding: '3px 12px', fontSize: 12, fontWeight: 600,
    border: '1px solid #5470c6', borderRadius: 4,
    background: '#eef2ff', color: '#5470c6', cursor: 'pointer',
  },
};
