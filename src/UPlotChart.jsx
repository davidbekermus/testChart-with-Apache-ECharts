import { useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';

const COLORS = [
  '#5470c6','#91cc75','#fac858','#ee6666','#73c0de',
  '#3ba272','#fc8452','#9a60b4','#ea7ccc','#c0c0c0',
];

// height: CSS string e.g. 'calc(100vh - 97px)'
// onRenderTime(ms): called after first render
// onZoom({min,max}): called whenever user zooms/pans
const UPlotChart = forwardRef(function UPlotChart(
  { x, ys, visible, height = 'calc(100vh - 97px)', onRenderTime, onZoom },
  ref
) {
  const containerRef = useRef(null);
  const plotRef      = useRef(null);
  const overlayRef   = useRef(null);
  const modeRef      = useRef('pan');
  const panStateRef  = useRef(null);
  const xRef         = useRef(x);
  xRef.current = x;
  // Keep callbacks in refs so the hooks closure always calls the latest version
  const onZoomRef       = useRef(onZoom);
  onZoomRef.current     = onZoom;
  const onRenderRef     = useRef(onRenderTime);
  onRenderRef.current   = onRenderTime;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const w = container.clientWidth || 800;
    const h = container.clientHeight || 400;

    const t0 = performance.now();

    const opts = {
      width: w, height: h,
      cursor: { drag: { x: true, y: false } },
      scales: { x: { time: false } },
      axes: [
        { label: 'X', size: 40 },
        { label: 'Y', size: 60 },
      ],
      series: [
        {},
        ...Array.from({ length: ys.length }, (_, i) => ({
          label: `Series ${i + 1}`,
          stroke: COLORS[i],
          width: 1,
          points: { show: false },
        })),
      ],
      hooks: {
        // Fired after every draw — measure first render
        draw: [(u) => {
          if (onRenderRef.current) {
            onRenderRef.current(Math.round(performance.now() - t0));
            onRenderRef.current = null; // fire once
          }
        }],
        // Fired whenever a scale changes — use for sync zoom
        setScale: [(u, key) => {
          if (key !== 'x') return;
          onZoomRef.current?.({ min: u.scales.x.min, max: u.scales.x.max });
        }],
      },
    };

    plotRef.current = new uPlot(opts, [x, ...ys], container);

    const onResize = () => {
      if (plotRef.current && container) {
        plotRef.current.setSize({ width: container.clientWidth || 800, height: container.clientHeight || 400 });
      }
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      plotRef.current?.destroy();
      plotRef.current = null;
    };
  }, [x, ys]);

  // Resize on tab-show
  useEffect(() => {
    if (visible && plotRef.current && containerRef.current) {
      plotRef.current.setSize({
        width: containerRef.current.clientWidth || 800,
        height: containerRef.current.clientHeight || 400,
      });
    }
  }, [visible]);

  // ── Pan overlay handlers ──────────────────────────────────────────────────
  const handlePanDown = (e) => {
    const plot = plotRef.current;
    if (!plot) return;
    panStateRef.current = { startX: e.clientX, scaleMin: plot.scales.x.min, scaleMax: plot.scales.x.max };
    document.addEventListener('mousemove', handlePanMove);
    document.addEventListener('mouseup', handlePanUp);
    e.preventDefault();
  };

  const handlePanMove = (e) => {
    const plot = plotRef.current, state = panStateRef.current;
    if (!plot || !state) return;
    const { startX, scaleMin, scaleMax } = state;
    const range = scaleMax - scaleMin;
    const shift = -((e.clientX - startX) / plot.width) * range;
    const dataMin = xRef.current[0], dataMax = xRef.current[xRef.current.length - 1];
    let newMin = scaleMin + shift, newMax = scaleMax + shift;
    if (newMin < dataMin) { newMin = dataMin; newMax = dataMin + range; }
    if (newMax > dataMax) { newMax = dataMax; newMin = dataMax - range; }
    plot.setScale('x', { min: newMin, max: newMax });
  };

  const handlePanUp = () => {
    panStateRef.current = null;
    document.removeEventListener('mousemove', handlePanMove);
    document.removeEventListener('mouseup', handlePanUp);
  };

  // ── Imperative API ──────────────────────────────────────────────────────────
  useImperativeHandle(ref, () => ({
    zoomIn() {
      const plot = plotRef.current;
      if (!plot) return;
      const { min, max } = plot.scales.x;
      const center = (min + max) / 2, quarter = (max - min) / 4;
      const dataMin = xRef.current[0], dataMax = xRef.current[xRef.current.length - 1];
      plot.setScale('x', { min: Math.max(dataMin, center - quarter), max: Math.min(dataMax, center + quarter) });
    },
    zoomOut() {
      const plot = plotRef.current;
      if (!plot) return;
      const { min, max } = plot.scales.x;
      const center = (min + max) / 2, half = max - min;
      const dataMin = xRef.current[0], dataMax = xRef.current[xRef.current.length - 1];
      plot.setScale('x', { min: Math.max(dataMin, center - half), max: Math.min(dataMax, center + half) });
    },
    reset() {
      const x = xRef.current;
      plotRef.current?.setScale('x', { min: x[0], max: x[x.length - 1] });
    },
    applyRange({ min, max }) {
      plotRef.current?.setScale('x', { min, max });
    },
    saveImage() {
      const canvas = containerRef.current?.querySelector('canvas');
      if (!canvas) return;
      Object.assign(document.createElement('a'), { href: canvas.toDataURL('image/png'), download: 'uplot.png' }).click();
    },
    setMode(mode) {
      modeRef.current = mode;
      const overlay = overlayRef.current;
      if (!overlay) return;
      overlay.style.pointerEvents = mode === 'pan' ? 'all' : 'none';
      overlay.style.cursor = mode === 'pan' ? 'grab' : 'default';
    },
    setCrosshair(show) {
      const container = containerRef.current;
      if (!container) return;
      ['u-cursor-x', 'u-cursor-y', 'u-cursor-pt'].forEach((cls) =>
        container.querySelectorAll(`.${cls}`).forEach((el) => { el.style.visibility = show ? 'visible' : 'hidden'; })
      );
    },
    setLegend(show) {
      const el = containerRef.current?.querySelector('.u-legend');
      if (el) el.style.display = show ? '' : 'none';
    },
  }), []);

  return (
    <div style={{ position: 'relative', width: '100%', height }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      <div ref={overlayRef} onMouseDown={handlePanDown}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'all', cursor: 'grab' }} />
    </div>
  );
});

export default UPlotChart;
