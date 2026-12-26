import React, { useMemo, useRef, useState } from 'react';

export default function InteractiveChart({
  points = [],
  color = '#B4466C',
  currencyPrefix = '$',
  multiplier = 1,
  decimals = 2,
  height = 185,
}) {
  const svgRef = useRef(null);
  const [activeIdx, setActiveIdx] = useState(null);

  const scaled = useMemo(
    () =>
      points.map((p) => ({
        ...p,
        val: Number((p.price * multiplier).toFixed(decimals)),
      })),
    [points, multiplier, decimals]
  );

  const width = 340;
  const padX = 8;
  const padTop = 16;
  const padBottom = 22;

  const { min, max, coords, linePath, areaPath } = useMemo(() => {
    if (scaled.length < 2) {
      return { min: 0, max: 0, coords: [], linePath: '', areaPath: '' };
    }
    const vals = scaled.map((p) => p.val);
    const minVal = Math.min(...vals);
    const maxVal = Math.max(...vals);
    const span = maxVal - minVal || 1;
    const innerW = width - padX * 2;
    const innerH = height - padTop - padBottom;

    const pts = scaled.map((p, i) => {
      const x = padX + (i / (scaled.length - 1)) * innerW;
      const y = padTop + (1 - (p.val - minVal) / span) * innerH;
      return { x, y, ...p };
    });

    const lp = `M ${pts.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' L ')}`;
    const ap = `${lp} L ${pts[pts.length - 1].x.toFixed(1)},${height - padBottom} L ${pts[0].x.toFixed(1)},${height - padBottom} Z`;
    return { min: minVal, max: maxVal, coords: pts, linePath: lp, areaPath: ap };
  }, [scaled, height]);

  const handlePointer = (clientX) => {
    if (!svgRef.current || coords.length < 2) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const idx = Math.round(relX * (coords.length - 1));
    setActiveIdx(idx);
  };

  if (coords.length < 2) {
    return (
      <div
        style={{ height }}
        className="flex items-center justify-center rounded-2xl text-sm opacity-60"
      >
        Loading chart series...
      </div>
    );
  }

  const focused = activeIdx !== null ? coords[activeIdx] : coords[coords.length - 1];
  const gradId = `ic-${color.replace(/[^a-zA-Z0-9]/g, '')}-${coords.length}`;
  const fmt = (n) =>
    `${currencyPrefix}${n.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}`;

  return (
    <div className="w-full select-none">
      <div className="mb-1.5 flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
        <span>
          {activeIdx !== null ? (
            <strong style={{ color: 'var(--text-main)' }}>
              {fmt(focused.val)} · {focused.label}
            </strong>
          ) : (
            <span>Touch or hover chart to inspect</span>
          )}
        </span>
        <span>
          L {fmt(min)} · H {fmt(max)}
        </span>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full cursor-crosshair touch-none overflow-visible"
        style={{ height }}
        onPointerMove={(e) => handlePointer(e.clientX)}
        onPointerDown={(e) => handlePointer(e.clientX)}
        onPointerLeave={() => setActiveIdx(null)}
        role="img"
        aria-label="Interactive price history chart"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.30" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75].map((ratio) => {
          const y = padTop + ratio * (height - padTop - padBottom);
          return (
            <line
              key={ratio}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="currentColor"
              strokeOpacity="0.08"
              strokeDasharray="3 4"
            />
          );
        })}

        <path d={areaPath} fill={`url(#${gradId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {focused && (
          <>
            <line
              x1={focused.x}
              x2={focused.x}
              y1={padTop}
              y2={height - padBottom}
              stroke={color}
              strokeOpacity="0.45"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
            <circle cx={focused.x} cy={focused.y} r="6.5" fill={color} fillOpacity="0.22" />
            <circle cx={focused.x} cy={focused.y} r="3.8" fill={color} stroke="#ffffff" strokeWidth="1.8" />
          </>
        )}

        <text x={padX} y={height - 4} fontSize="10" fill="currentColor" fillOpacity="0.48">
          {coords[0].label}
        </text>
        <text
          x={width / 2}
          y={height - 4}
          fontSize="10"
          textAnchor="middle"
          fill="currentColor"
          fillOpacity="0.48"
        >
          {coords[Math.floor(coords.length / 2)].label}
        </text>
        <text
          x={width - padX}
          y={height - 4}
          fontSize="10"
          textAnchor="end"
          fill="currentColor"
          fillOpacity="0.48"
        >
          {coords[coords.length - 1].label}
        </text>
      </svg>
    </div>
  );
}
