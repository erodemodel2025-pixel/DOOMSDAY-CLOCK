import React, { useState } from 'react';
import { GLOBAL_MONITORING_NODES, type MonitoringRegionNode } from '../data/doomsdayBulletinData';

interface GlobalThreatMapProps {
  isLightSurface?: boolean;
  accentColor?: string;
}

export const GlobalThreatMap: React.FC<GlobalThreatMapProps> = ({
  isLightSurface = false,
  accentColor = '#ef4444',
}) => {
  const [selectedNode, setSelectedNode] = useState<MonitoringRegionNode>(GLOBAL_MONITORING_NODES[0]);
  const nodeColor = accentColor === '#ffffff' ? '#ef4444' : accentColor;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
      {/* Interactive SVG Global Telemetry Map */}
      <div
        className={`lg:col-span-8 relative overflow-hidden rounded-2xl border p-4 sm:p-6 ${
          isLightSurface
            ? 'border-zinc-200 bg-zinc-50'
            : 'border-zinc-800 bg-zinc-950/90'
        }`}
      >
        <div
          className={`flex items-center justify-between text-xs font-mono mb-3 ${
            isLightSurface ? 'text-zinc-600' : 'text-zinc-400'
          }`}
        >
          <span>GLOBAL RISK TELEMETRY PROJECTION</span>
          <span>{GLOBAL_MONITORING_NODES.length} MONITORED SECTORS</span>
        </div>

        <div
          className={`relative aspect-[16/9] w-full overflow-hidden rounded-xl border ${
            isLightSurface
              ? 'border-zinc-200 bg-white'
              : 'border-zinc-800/80 bg-[#050507]'
          }`}
        >
          <svg viewBox="0 0 1000 520" className="h-full w-full">
            <g
              stroke={isLightSurface ? '#e4e4e7' : '#27272a'}
              strokeWidth="0.6"
              strokeOpacity="0.8"
            >
              {[104, 208, 312, 416].map((y) => (
                <line key={y} x1="0" y1={y} x2="1000" y2={y} />
              ))}
              {[125, 250, 375, 500, 625, 750, 875].map((x) => (
                <line key={x} x1={x} y1="0" x2={x} y2="520" />
              ))}
            </g>

            {/* Continent Silhouettes */}
            <g
              fill={isLightSurface ? '#e4e4e7' : '#18181b'}
              stroke={isLightSurface ? '#a1a1aa' : '#3f3f46'}
              strokeWidth="1.1"
            >
              <path d="M95,95 L165,75 L270,82 L310,128 L275,185 L230,215 L205,260 L175,250 L150,205 L110,165 Z" />
              <path d="M320,45 L385,40 L395,88 L345,105 Z" />
              <path d="M245,270 L315,280 L365,335 L335,425 L295,475 L275,455 L265,375 L240,320 Z" />
              <path d="M445,100 L525,85 L565,115 L555,165 L505,185 L455,175 L440,145 Z" />
              <path d="M450,205 L535,198 L585,245 L580,325 L540,415 L495,410 L470,330 L435,265 Z" />
              <path d="M565,92 L720,78 L865,105 L895,155 L855,220 L785,260 L725,280 L655,260 L600,220 L565,165 Z" />
              <path d="M875,170 L895,165 L888,205 L870,210 Z" />
              <path d="M745,295 L810,295 L830,325 L760,330 Z" />
              <path d="M775,355 L870,350 L895,410 L845,445 L775,425 Z" />
            </g>

            {/* Connecting trajectories */}
            <g stroke={nodeColor} strokeOpacity="0.3" strokeWidth="1" strokeDasharray="4 6" fill="none">
              <path d="M230,177 Q360,120 490,172" />
              <path d="M490,172 Q600,150 700,244" />
              <path d="M550,151 Q690,140 810,198" />
            </g>
          </svg>

          {/* Interactive Monitoring Node Markers */}
          {GLOBAL_MONITORING_NODES.map((node) => {
            const active = node.id === selectedNode.id;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedNode(node)}
                aria-label={`Inspect ${node.name}`}
                style={{ left: `${node.xPercent}%`, top: `${node.yPercent}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 group focus-visible:outline-2 focus-visible:outline-red-400 rounded-full p-2"
              >
                <span
                  className={`block h-3.5 w-3.5 rounded-full border-2 transition-transform ${
                    active ? 'scale-125 border-white' : 'group-hover:scale-125'
                  }`}
                  style={{
                    backgroundColor: nodeColor,
                    borderColor: active ? (isLightSurface ? '#09090b' : '#ffffff') : '#fecaca',
                    boxShadow: active ? `0 0 18px ${nodeColor}` : 'none',
                  }}
                />
                {active && (
                  <span
                    className="pointer-events-none absolute inset-0 rounded-full border animate-ping"
                    style={{ borderColor: nodeColor }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Region quick selector buttons */}
        <div className="mt-4 flex flex-wrap gap-2">
          {GLOBAL_MONITORING_NODES.map((node) => {
            const active = node.id === selectedNode.id;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedNode(node)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? isLightSurface
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : 'border-red-500 bg-red-600/20 text-red-200'
                    : isLightSurface
                      ? 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                      : 'border-zinc-800 bg-zinc-900/80 text-zinc-400 hover:text-white hover:border-zinc-700'
                }`}
              >
                {node.name.split('·')[0].trim()}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Sector Briefing Card */}
      <div
        className={`lg:col-span-4 flex flex-col justify-between rounded-2xl border p-6 ${
          isLightSurface
            ? 'border-zinc-200 bg-white'
            : 'border-zinc-800 bg-zinc-950/90'
        }`}
      >
        <div className="space-y-4">
          <div
            className="text-xs font-mono uppercase tracking-wider"
            style={{ color: isLightSurface ? '#dc2626' : nodeColor }}
          >
            {selectedNode.category} Sector
          </div>
          <h3 className={`font-display text-xl font-bold ${isLightSurface ? 'text-zinc-950' : 'text-white'}`}>
            {selectedNode.name}
          </h3>
          <p className={`text-sm leading-relaxed ${isLightSurface ? 'text-zinc-600' : 'text-zinc-300'}`}>
            {selectedNode.summary}
          </p>
        </div>

        <div
          className={`mt-6 border-t pt-4 space-y-2 ${
            isLightSurface ? 'border-zinc-200' : 'border-zinc-800'
          }`}
        >
          <p className="text-xs font-mono text-zinc-500">Reference Context</p>
          <p className={`text-xs ${isLightSurface ? 'text-zinc-700' : 'text-zinc-300'}`}>
            {selectedNode.publishedContext}
          </p>
        </div>
      </div>
    </div>
  );
};
