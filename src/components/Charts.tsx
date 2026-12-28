import React, { useState } from 'react';
import { AppState } from '../types';
import { computeMetrics, buildCategoryTotals } from '../utils/finance';
import { addMonthsKey, fmtBRL, monthShortLabel, round2 } from '../utils/format';
import { EmptyState, ProgressBar } from './UI';

export const IncomeExpenseBarChart: React.FC<{
  state: AppState;
  endMonthKey: string;
  monthsCount?: number;
}> = ({ state, endMonthKey, monthsCount = 6 }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const keys: string[] = [];
  for (let i = monthsCount - 1; i >= 0; i--) keys.push(addMonthsKey(endMonthKey, -i));

  const data = keys.map((k) => {
    const m = computeMetrics(state, k);
    return {
      key: k,
      label: monthShortLabel(k),
      receitas: m.receitasRecebidasMes,
      saidas: round2(m.despesasPagasMes + m.contasPagasMes + m.parcelasPagasMes + m.pagamentosDividasMes),
    };
  });

  const maxVal = Math.max(200, ...data.flatMap((d) => [d.receitas, d.saidas]));
  const w = Math.max(460, data.length * 76);
  const h = 220;
  const padL = 56;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const cw = w - padL - padR;
  const ch = h - padT - padB;
  const step = cw / data.length;
  const barW = Math.min(20, step * 0.28);

  const hovered = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#737B87] mb-2.5 min-h-[20px]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#142B49]" />
            Rendas recebidas
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#737B87]" />
            Saídas pagas
          </span>
        </div>
        {hovered ? (
          <div className="text-[#111318] font-medium tabular-nums hidden sm:block">
            {hovered.label}: {fmtBRL(hovered.receitas)} / {fmtBRL(hovered.saidas)}
          </div>
        ) : null}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className={`w-full h-auto block ${monthsCount > 6 ? 'min-w-[520px]' : ''}`}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((p) => {
            const y = padT + ch - p * ch;
            const val = maxVal * p;
            const txt = val >= 1000 ? `${(val / 1000).toFixed(1)}k` : String(Math.round(val));
            return (
              <g key={p}>
                <line
                  x1={padL}
                  y1={y}
                  x2={w - padR}
                  y2={y}
                  stroke="#E3E7EC"
                  strokeDasharray={p === 0 ? undefined : '3,3'}
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#737B87"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {txt}
                </text>
              </g>
            );
          })}

          {data.map((d, i) => {
            const cx = padL + i * step + step / 2;
            const hRec = (d.receitas / maxVal) * ch;
            const hSai = (d.saidas / maxVal) * ch;
            const active = hoveredIdx === i;
            return (
              <g
                key={d.key}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={padL + i * step}
                  y={padT}
                  width={step}
                  height={ch}
                  fill={active ? '#F3F5F7' : 'transparent'}
                />
                <rect
                  x={cx - barW - 2}
                  y={padT + ch - hRec}
                  width={barW}
                  height={Math.max(1.5, hRec)}
                  rx="2"
                  fill="#142B49"
                >
                  <title>
                    {d.label} — Rendas recebidas: {fmtBRL(d.receitas)}
                  </title>
                </rect>
                <rect
                  x={cx + 2}
                  y={padT + ch - hSai}
                  width={barW}
                  height={Math.max(1.5, hSai)}
                  rx="2"
                  fill="#737B87"
                >
                  <title>
                    {d.label} — Saídas pagas: {fmtBRL(d.saidas)}
                  </title>
                </rect>
                <text
                  x={cx}
                  y={h - 9}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={active ? 600 : 400}
                  fill={active ? '#111318' : '#737B87'}
                >
                  {d.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export const BalanceLineChart: React.FC<{
  state: AppState;
  endMonthKey: string;
  monthsCount?: number;
}> = ({ state, endMonthKey, monthsCount = 6 }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const keys: string[] = [];
  for (let i = monthsCount - 1; i >= 0; i--) keys.push(addMonthsKey(endMonthKey, -i));

  const points = keys.map((k) => {
    const m = computeMetrics(state, k);
    return {
      key: k,
      label: monthShortLabel(k),
      saldo: m.saldoDisponivel,
      metas: m.cumMetasReservadas,
    };
  });

  const allVals = points.flatMap((p) => [p.saldo, p.metas]);
  const minV = Math.min(0, ...allVals);
  const maxV = Math.max(200, ...allVals);
  const span = Math.max(1, maxV - minV);

  const w = 520;
  const h = 210;
  const padL = 64;
  const padR = 20;
  const padT = 18;
  const padB = 30;
  const cw = w - padL - padR;
  const ch = h - padT - padB;

  const coords = points.map((p, i) => ({
    ...p,
    x: padL + (points.length === 1 ? cw / 2 : (i / (points.length - 1)) * cw),
    ySaldo: padT + ch - ((p.saldo - minV) / span) * ch,
    yMetas: padT + ch - ((p.metas - minV) / span) * ch,
  }));

  const polySaldo = coords.map((c) => `${c.x},${c.ySaldo}`).join(' ');
  const polyMetas = coords.map((c) => `${c.x},${c.yMetas}`).join(' ');
  const zeroY = padT + ch - ((0 - minV) / span) * ch;
  const hovered = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#737B87] mb-2.5 min-h-[20px]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#142B49]" />
            Saldo disponível
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#737B87] border-t border-dashed border-[#737B87]" />
            Economias em metas
          </span>
        </div>
        {hovered ? (
          <div className="text-[#111318] font-medium tabular-nums hidden sm:block">
            {hovered.label}: {fmtBRL(hovered.saldo)} (Metas: {fmtBRL(hovered.metas)})
          </div>
        ) : null}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className={`w-full h-auto block ${monthsCount > 6 ? 'min-w-[480px]' : ''}`}
        >
          <line x1={padL} y1={zeroY} x2={w - padR} y2={zeroY} stroke="#CBD2DC" strokeWidth="1" />
          <line
            x1={padL}
            y1={padT}
            x2={w - padR}
            y2={padT}
            stroke="#E3E7EC"
            strokeDasharray="3,3"
          />
          <text
            x={padL - 8}
            y={padT + 4}
            textAnchor="end"
            fontSize="10"
            fill="#737B87"
            fontFamily="IBM Plex Mono, monospace"
          >
            {maxV >= 1000 ? `${(maxV / 1000).toFixed(1)}k` : Math.round(maxV)}
          </text>
          <text
            x={padL - 8}
            y={padT + ch}
            textAnchor="end"
            fontSize="10"
            fill="#737B87"
            fontFamily="IBM Plex Mono, monospace"
          >
            {minV <= -1000 || minV >= 1000 ? `${(minV / 1000).toFixed(1)}k` : Math.round(minV)}
          </text>

          <polyline
            fill="none"
            stroke="#737B87"
            strokeWidth="1.75"
            strokeDasharray="4,4"
            points={polyMetas}
          />
          <polyline fill="none" stroke="#142B49" strokeWidth="2.5" points={polySaldo} />

          {coords.map((c, i) => {
            const active = hoveredIdx === i;
            return (
              <g
                key={c.key}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect x={c.x - 18} y={padT} width={36} height={ch} fill="transparent" />
                <circle
                  cx={c.x}
                  cy={c.ySaldo}
                  r={active ? 5.5 : 3.5}
                  fill="#111318"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                >
                  <title>
                    {c.label} — Saldo disponível: {fmtBRL(c.saldo)}
                  </title>
                </circle>
                <circle cx={c.x} cy={c.yMetas} r={active ? 4 : 2.5} fill="#737B87">
                  <title>
                    {c.label} — Economias em metas: {fmtBRL(c.metas)}
                  </title>
                </circle>
                <text
                  x={c.x}
                  y={h - 9}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={active ? 600 : 400}
                  fill={active ? '#111318' : '#737B87'}
                >
                  {c.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export const CategoryBreakdownChart: React.FC<{
  state: AppState;
  monthKey: string;
  limit?: number;
}> = ({ state, monthKey, limit = 8 }) => {
  const m = computeMetrics(state, monthKey);
  const rows = buildCategoryTotals(m);
  if (!rows.length) {
    return (
      <EmptyState
        title="Sem gastos registrados no período"
        description="Cadastre despesas, contas a pagar ou parcelas para acompanhar a distribuição por categoria."
      />
    );
  }
  const total = rows.reduce((s, r) => s + r.total, 0);

  return (
    <div className="space-y-3">
      {rows.slice(0, limit).map((row, idx) => {
        const pct = total > 0 ? Math.round((row.total / total) * 100) : 0;
        const tone = idx === 0 ? 'ink' : idx <= 2 ? 'navy' : 'muted';
        return (
          <div key={row.category}>
            <div className="flex items-baseline justify-between gap-2 text-xs mb-1.5">
              <span className="font-semibold text-[#111318] truncate">{row.category}</span>
              <span className="text-[#737B87] tabular-nums whitespace-nowrap">
                {fmtBRL(row.total)} · {pct}%
              </span>
            </div>
            <ProgressBar value={pct} tone={tone} />
          </div>
        );
      })}
    </div>
  );
};
