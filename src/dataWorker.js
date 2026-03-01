// Generates x (shared) + one y Float64Array per series.
// All buffers are transferred zero-copy to the main thread.
self.onmessage = ({ data: { count, seriesCount } }) => {
  const x = new Float64Array(count);
  for (let i = 0; i < count; i++) x[i] = i;

  const ys = Array.from({ length: seriesCount }, () => {
    const buf = new Float64Array(count);
    let y = Math.random() * 1000;
    for (let i = 0; i < count; i++) {
      y += (Math.random() - 0.5) * 20;
      buf[i] = y;
    }
    return buf;
  });

  const transferables = [x.buffer, ...ys.map((a) => a.buffer)];
  self.postMessage({ x: x.buffer, ys: ys.map((a) => a.buffer) }, transferables);
};
