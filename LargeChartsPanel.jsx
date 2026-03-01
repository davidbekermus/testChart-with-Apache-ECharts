import { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import * as echarts from 'echarts';

const COLORS = [
  '#5470c6','#91cc75','#fac858','#ee6666','#73c0de',
  '#3ba272','#fc8452','#9a60b4','#ea7ccc','#c0c0c0',
];

function toPairs(x, y) {
  const out = new Array(y.length);
  for (let i = 0; i < y.length; i++) out[i] = [x[i], y[i]];
  return out;
}

function buildOption(pairs) {
  return {
    animation: false,
    progressive: 2000,
    progressiveThreshold: 5000,
    legend: { show: true, top: 4 },
    tooltip: {
      show: false,
      trigger: 'axis',
      axisPointer: { type: 'cross', crossStyle: { color: '#aaa' }, label: { precision: 0 } },
      confine: true,
      formatter: (params) => `x: ${Math.round(params[0]?.axisValue ?? 0)}`,
    },
    grid: { left: 60, right: 60, top: 50, bottom: 60 },
    xAxis: { type: 'value', min: 'dataMin', max: 'dataMax' },
    yAxis: { type: 'value' },
    dataZoom: [
      { type: 'inside', filterMode: 'weakFilter', throttle: 50, moveOnMouseMove: true, zoomOnMouseWheel: true },
      { type: 'slider', filterMode: 'weakFilter', height: 20, bottom: 5, throttle: 50 },
    ],
    series: pairs.map((data, i) => ({
      name: `Series ${i + 1}`,
      type: 'line',
      data,
      showSymbol: false,
      animation: false,
      sampling: 'lttb',
      emphasis: { disabled: true },
      large: true,
      largeThreshold: 2000,
      lineStyle: { width: 1, color: COLORS[i] },
      itemStyle: { color: COLORS[i] },
    })),
  };
}

// height: CSS string e.g. 'calc(100vh - 97px)'
// onRenderTime(ms): called after initial render
// onZoom({min,max}): called whenever user zooms/pans
const EChartsPanel = forwardRef(function EChartsPanel(
  { x, ys, visible, height = 'calc(100vh - 97px)', onRenderTime, onZoom },
  ref
) {
  const containerRef = useRef(null);
  const chartRef     = useRef(null);
  const overlayRef   = useRef(null);
  const selBoxRef    = useRef(null);
  const dragRef      = useRef(null);
  // Keep onZoom in a ref so the datazoom listener always uses the latest callback
  const onZoomRef    = useRef(onZoom);
  onZoomRef.current  = onZoom;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const pairs = ys.map((y) => toPairs(x, y));

    const t0    = performance.now();
    const chart = echarts.init(container, null, { renderer: 'canvas' });
    chartRef.current = chart;
    chart.setOption(buildOption(pairs));

    // Measure render time via the 'finished' event
    chart.on('finished', () => {
      onRenderTime?.(Math.round(performance.now() - t0));
      chart.off('finished'); // fire once
    });

    // Sync zoom: fire onZoom whenever the user zooms or pans
    const xMin = 0, xMax = x.length - 1;
    chart.on('datazoom', (params) => {
      const range   = xMax - xMin;
      const batch   = params.batch?.[0] ?? params;
      const min = batch.startValue ?? (xMin + range * (batch.start ?? 0) / 100);
      const max = batch.endValue   ?? (xMin + range * (batch.end   ?? 100) / 100);
      onZoomRef.current?.({ min, max });
    });

    const onResize = () => chart.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      chart.dispose();
      chartRef.current = null;
    };
  }, [x, ys]);

  useEffect(() => {
    if (visible && chartRef.current) chartRef.current.resize();
  }, [visible]);

  // ── Box-zoom drag handlers ──────────────────────────────────────────────────
  const onDragStart = (e) => {
    const rect = containerRef.current.getBoundingClientRect();
    dragRef.current = { startX: e.clientX - rect.left };
    if (selBoxRef.current) {
      Object.assign(selBoxRef.current.style, {
        left: dragRef.current.startX + 'px', width: '0px', display: 'block',
      });
    }
    document.addEventListener('mousemove', onDragMove);
    document.addEventListener('mouseup',   onDragEnd);
    e.preventDefault();
  };

  const onDragMove = (e) => {
    const state = dragRef.current, sel = selBoxRef.current;
    const rect  = containerRef.current?.getBoundingClientRect();
    if (!state || !sel || !rect) return;
    const curX = e.clientX - rect.left;
    sel.style.left  = Math.min(state.startX, curX) + 'px';
    sel.style.width = Math.abs(curX - state.startX) + 'px';
  };

  const onDragEnd = (e) => {
    document.removeEventListener('mousemove', onDragMove);
    document.removeEventListener('mouseup',   onDragEnd);
    const state = dragRef.current, chart = chartRef.current;
    const rect  = containerRef.current?.getBoundingClientRect();
    if (selBoxRef.current) selBoxRef.current.style.display = 'none';
    dragRef.current = null;
    if (!state || !chart || !rect) return;
    const endX = e.clientX - rect.left;
    if (Math.abs(endX - state.startX) < 5) return;
    const v0 = chart.convertFromPixel({ xAxisIndex: 0 }, state.startX);
    const v1 = chart.convertFromPixel({ xAxisIndex: 0 }, endX);
    if (v0 == null || v1 == null) return;
    chart.dispatchAction({ type: 'dataZoom', startValue: Math.min(v0, v1), endValue: Math.max(v0, v1) });
  };

  // ── Imperative API ──────────────────────────────────────────────────────────
  useImperativeHandle(ref, () => ({
    zoomIn() {
      const chart = chartRef.current;
      if (!chart) return;
      const dz = chart.getOption().dataZoom[0];
      const xMin = 0, xMax = x.length - 1;
      const curMin = dz.startValue ?? xMin, curMax = dz.endValue ?? xMax;
      const center = (curMin + curMax) / 2, quarter = (curMax - curMin) / 4;
      chart.dispatchAction({ type: 'dataZoom', startValue: Math.max(xMin, center - quarter), endValue: Math.min(xMax, center + quarter) });
    },
    zoomOut() {
      const chart = chartRef.current;
      if (!chart) return;
      const dz = chart.getOption().dataZoom[0];
      const xMin = 0, xMax = x.length - 1;
      const curMin = dz.startValue ?? xMin, curMax = dz.endValue ?? xMax;
      const center = (curMin + curMax) / 2, half = curMax - curMin;
      chart.dispatchAction({ type: 'dataZoom', startValue: Math.max(xMin, center - half), endValue: Math.min(xMax, center + half) });
    },
    reset()       { chartRef.current?.dispatchAction({ type: 'restore' }); },
    applyRange({ min, max }) {
      chartRef.current?.dispatchAction({ type: 'dataZoom', startValue: min, endValue: max });
    },
    saveImage() {
      const url = chartRef.current?.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#fff' });
      if (url) Object.assign(document.createElement('a'), { href: url, download: 'echarts.png' }).click();
    },
    setMode(mode) {
      const overlay = overlayRef.current;
      if (!overlay) return;
      if (mode === 'zoom') {
        overlay.style.pointerEvents = 'all';
        overlay.style.cursor = 'crosshair';
        chartRef.current?.setOption({ dataZoom: [{ type: 'inside', moveOnMouseMove: false }] });
      } else {
        overlay.style.pointerEvents = 'none';
        overlay.style.cursor = 'default';
        chartRef.current?.setOption({ dataZoom: [{ type: 'inside', moveOnMouseMove: true }] });
      }
    },
    setCrosshair(show) { chartRef.current?.setOption({ tooltip: { show } }); },
    setLegend(show)    { chartRef.current?.setOption({ legend: { show } }); },
  }), [x]);

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <div ref={containerRef} style={{ width: '100%', height }} />
      <div ref={overlayRef} onMouseDown={onDragStart}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />
      <div ref={selBoxRef}
        style={{ position: 'absolute', top: 0, height: '100%', display: 'none',
          background: 'rgba(84,112,198,0.12)', border: '1px solid rgba(84,112,198,0.6)',
          pointerEvents: 'none' }} />
    </div>
  );
});

export default EChartsPanel;
