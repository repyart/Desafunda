import React, { useEffect, useState } from 'react';
import { Camera, Download, Printer, Trash2, Upload } from 'lucide-react';
import { AppState, LedgerEntry } from '../types';
import { buildCategoryTotals, buildHistoryLedger, computeMetrics } from '../utils/finance';
import {
  MONTHS_PT,
  PAYMENT_METHODS,
  addMonthsKey,
  fmtBRL,
  fmtDate,
  monthLabel,
  round2,
} from '../utils/format';
import { processAvatarFile } from '../utils/image';
import {
  BalanceLineChart,
  CategoryBreakdownChart,
  IncomeExpenseBarChart,
} from '../components/Charts';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { UserAvatar } from '../components/UserAvatar';
import {
  EmptyState,
  Field,
  KpiCard,
  ProgressBar,
  btnDangerCls,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
} from '../components/UI';

/* ========================= PLANEJAMENTO MENSAL ========================= */
export const PlanejamentoView: React.FC<{
  state: AppState;
  monthKey: string;
  onUpdatePlanCategory: (monthKey: string, category: string, value: number) => void;
  onUpdatePlanGoal: (monthKey: string, value: number) => void;
}> = ({ state, monthKey, onUpdatePlanCategory, onUpdatePlanGoal }) => {
  const m = computeMetrics(state, monthKey);
  const actualByCat: Record<string, number> = {};
  for (const e of m.monthExpenses) {
    actualByCat[e.categoria] = round2((actualByCat[e.categoria] || 0) + Number(e.valor));
  }
  const allCats = Array.from(
    new Set([
      ...state.categories,
      ...Object.keys(m.plan.categorias || {}),
      ...Object.keys(actualByCat),
    ]),
  );

  const contasFixasMes = round2(m.contasPagasMes + m.contasPendentesMes);
  const parcelasMes = round2(m.parcelasPagasMes + m.parcelasPendentesMes);
  const despesasRealizadas = round2(m.despesasPagasMes + m.despesasPendentesMes);
  const excedeuGeral = m.totalDespesasPlanejadas > 0 && despesasRealizadas > m.totalDespesasPlanejadas;

  return (
    <div className="space-y-4 sm:space-y-5">
      {excedeuGeral ? (
        <div className="bg-[#111318] text-white rounded-lg px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold">
              Despesas variáveis ultrapassaram o valor planejado
            </p>
            <p className="text-xs text-white/75 tabular-nums mt-0.5">
              Realizado: {fmtBRL(despesasRealizadas)} · Planejado:{' '}
              {fmtBRL(m.totalDespesasPlanejadas)}
            </p>
          </div>
          <span className="text-xs font-bold tabular-nums whitespace-nowrap">
            Excedido em {fmtBRL(round2(despesasRealizadas - m.totalDespesasPlanejadas))}
          </span>
        </div>
      ) : null}

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3.5">
        <KpiCard
          label="Renda prevista / recebida"
          value={fmtBRL(m.totalReceitasMes)}
          meta={`Já recebida: ${fmtBRL(m.receitasRecebidasMes)}`}
          emphasis="navy"
        />
        <KpiCard
          label="Contas fixas"
          value={fmtBRL(contasFixasMes)}
          meta={`Pagas: ${fmtBRL(m.contasPagasMes)} · Pendentes: ${fmtBRL(m.contasPendentesMes)}`}
        />
        <KpiCard
          label="Despesas variáveis"
          value={fmtBRL(despesasRealizadas)}
          meta={`Planejado: ${fmtBRL(m.totalDespesasPlanejadas)}`}
        />
        <KpiCard
          label="Parcelas previstas no mês"
          value={fmtBRL(parcelasMes)}
          meta={`Pagas: ${fmtBRL(m.parcelasPagasMes)}`}
        />
        <KpiCard
          label="Valores destinados às metas"
          value={fmtBRL(m.metasAportadasMes)}
          meta={`Planejado: ${fmtBRL(m.plan.metasPlanejadas || 0)}`}
        />
        <KpiCard
          label="Saldo projetado / real"
          value={fmtBRL(m.saldoPrevistoFimMes)}
          meta={`Disponível real agora: ${fmtBRL(m.saldoDisponivel)}`}
          emphasis="ink"
        />
      </div>

      <div className="bg-white border border-[#E3E7EC] rounded-xl overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-[#E3E7EC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#111318]">
              Planejamento de {monthLabel(monthKey)}
            </h2>
            <p className="text-xs text-[#737B87] mt-0.5">
              Compare o valor planejado por categoria com as despesas realmente lançadas
            </p>
          </div>
          <div className="flex items-center justify-between sm:justify-end gap-2.5">
            <label htmlFor="plan-goal-input" className="text-xs font-semibold text-[#111318]">
              Aporte em metas (R$)
            </label>
            <input
              id="plan-goal-input"
              type="number"
              step="0.01"
              min="0"
              defaultValue={m.plan.metasPlanejadas || 0}
              key={`${monthKey}-${m.plan.metasPlanejadas || 0}`}
              onBlur={(e) => onUpdatePlanGoal(monthKey, Math.max(0, round2(e.target.value)))}
              className={`${inputCls} w-28 sm:w-32 text-right tabular-nums text-xs py-2`}
            />
          </div>
        </div>

        {/* Mobile stacked rows */}
        <div className="sm:hidden divide-y divide-[#E3E7EC]">
          {allCats.map((cat) => {
            const planned = Number((m.plan.categorias || {})[cat] || 0);
            const actual = Number(actualByCat[cat] || 0);
            const diff = round2(planned - actual);
            const pct =
              planned > 0
                ? Math.min(100, Math.round((actual / planned) * 100))
                : actual > 0
                  ? 100
                  : 0;
            const exceeded = planned > 0 && actual > planned;

            return (
              <div key={cat} className="p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#111318] truncate">{cat}</div>
                    <div className="text-xs text-[#737B87] tabular-nums mt-0.5">
                      Realizado: {fmtBRL(actual)}
                      {planned > 0 ? (
                        <>
                          {' · '}
                          <span className={diff < 0 ? 'font-bold text-[#111318]' : ''}>
                            {diff >= 0 ? `Restam ${fmtBRL(diff)}` : `Excedeu ${fmtBRL(Math.abs(diff))}`}
                          </span>
                        </>
                      ) : actual > 0 ? (
                        ' · Sem limite'
                      ) : null}
                    </div>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={planned}
                    key={`m-${monthKey}-${cat}-${planned}`}
                    onBlur={(e) =>
                      onUpdatePlanCategory(monthKey, cat, Math.max(0, round2(e.target.value)))
                    }
                    className={`${inputCls} w-28 text-right tabular-nums text-xs py-2 shrink-0`}
                    aria-label={`Planejado para ${cat}`}
                  />
                </div>
                <ProgressBar value={pct} tone={exceeded ? 'ink' : 'navy'} />
              </div>
            );
          })}
        </div>

        {/* Desktop table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-[#F3F5F7] border-b border-[#E3E7EC] text-[11px] font-semibold text-[#737B87]">
                <th className="px-4 py-2.5">Categoria</th>
                <th className="px-4 py-2.5 w-40">Planejado (R$)</th>
                <th className="px-4 py-2.5 text-right whitespace-nowrap">Realizado</th>
                <th className="px-4 py-2.5 text-right whitespace-nowrap">Diferença</th>
                <th className="px-4 py-2.5 w-48">Consumo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E7EC]">
              {allCats.map((cat) => {
                const planned = Number((m.plan.categorias || {})[cat] || 0);
                const actual = Number(actualByCat[cat] || 0);
                const diff = round2(planned - actual);
                const pct =
                  planned > 0
                    ? Math.min(100, Math.round((actual / planned) * 100))
                    : actual > 0
                      ? 100
                      : 0;
                const exceeded = planned > 0 && actual > planned;

                return (
                  <tr key={cat} className="hover:bg-[#F3F5F7]/60">
                    <td className="px-4 py-2.5 font-semibold text-[#111318]">{cat}</td>
                    <td className="px-4 py-2.5">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        defaultValue={planned}
                        key={`${monthKey}-${cat}-${planned}`}
                        onBlur={(e) =>
                          onUpdatePlanCategory(monthKey, cat, Math.max(0, round2(e.target.value)))
                        }
                        className={`${inputCls} w-32 text-right tabular-nums text-xs py-1.5`}
                        aria-label={`Planejado para ${cat}`}
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-[#111318] whitespace-nowrap">
                      {fmtBRL(actual)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-xs tabular-nums whitespace-nowrap">
                      {planned > 0 ? (
                        diff >= 0 ? (
                          <span className="text-[#737B87]">Restam {fmtBRL(diff)}</span>
                        ) : (
                          <span className="font-bold text-[#111318]">
                            Excedeu {fmtBRL(Math.abs(diff))}
                          </span>
                        )
                      ) : actual > 0 ? (
                        <span className="text-[#737B87]">Sem limite definido</span>
                      ) : (
                        <span className="text-[#737B87]">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <ProgressBar value={pct} tone={exceeded ? 'ink' : 'navy'} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* ========================= HISTÓRICO FINANCEIRO ========================= */
export const HistoricoView: React.FC<{
  state: AppState;
  month: number;
  year: number;
  onEditEntry: (entry: LedgerEntry) => void;
  onDeleteEntry: (entry: LedgerEntry) => void;
}> = ({ state, month, year, onEditEntry, onDeleteEntry }) => {
  const [fMonth, setFMonth] = useState<string>(String(month));
  const [fYear, setFYear] = useState<string>(String(year));
  const [fType, setFType] = useState<string>('todos');
  const [fCat, setFCat] = useState<string>('todas');
  const [fPay, setFPay] = useState<string>('todos');

  const all = buildHistoryLedger(state);
  const years = Array.from(
    new Set([String(year), ...all.map((x) => x.data.slice(0, 4)).filter(Boolean)]),
  )
    .sort()
    .reverse();
  const cats = Array.from(new Set(all.map((x) => x.categoria).filter(Boolean))).sort();

  const filtered = all
    .filter((x) => fYear === 'todos' || x.data.startsWith(fYear))
    .filter((x) => fMonth === 'todos' || Number(x.data.slice(5, 7)) === Number(fMonth))
    .filter((x) => fType === 'todos' || x.kind === fType)
    .filter((x) => fCat === 'todas' || x.categoria === fCat)
    .filter((x) => fPay === 'todos' || x.pagamento === fPay);

  const kindLabel: Record<LedgerEntry['kind'], string> = {
    receita: 'Renda',
    despesa: 'Despesa',
    conta: 'Conta',
    parcela: 'Parcela',
    divida: 'Dívida',
  };

  return (
    <div className="bg-white border border-[#E3E7EC] rounded-xl overflow-hidden">
      <div className="p-3.5 sm:p-4 border-b border-[#E3E7EC] grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
        <select
          value={fMonth}
          onChange={(e) => setFMonth(e.target.value)}
          className={`${inputCls} w-full sm:w-auto text-xs py-2`}
          aria-label="Mês"
        >
          <option value="todos">Todos os meses</option>
          {MONTHS_PT.map((m, i) => (
            <option key={m} value={i + 1}>
              {m}
            </option>
          ))}
        </select>
        <select
          value={fYear}
          onChange={(e) => setFYear(e.target.value)}
          className={`${inputCls} w-full sm:w-auto text-xs py-2`}
          aria-label="Ano"
        >
          <option value="todos">Todos os anos</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <select
          value={fType}
          onChange={(e) => setFType(e.target.value)}
          className={`${inputCls} w-full sm:w-auto text-xs py-2`}
          aria-label="Tipo"
        >
          <option value="todos">Todos os tipos</option>
          <option value="receita">Renda</option>
          <option value="despesa">Despesas</option>
          <option value="conta">Contas</option>
          <option value="parcela">Parcelas</option>
          <option value="divida">Dívidas</option>
        </select>
        <select
          value={fCat}
          onChange={(e) => setFCat(e.target.value)}
          className={`${inputCls} w-full sm:w-auto text-xs py-2`}
          aria-label="Categoria"
        >
          <option value="todas">Todas as categorias</option>
          {cats.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={fPay}
          onChange={(e) => setFPay(e.target.value)}
          className={`${inputCls} col-span-2 sm:w-auto text-xs py-2`}
          aria-label="Forma de pagamento"
        >
          <option value="todos">Todas as formas</option>
          {[...PAYMENT_METHODS, 'Recebimento', 'Conta a pagar', 'Amortização'].map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {filtered.length > 0 ? (
        <>
          {/* Mobile stacked list */}
          <div className="sm:hidden divide-y divide-[#E3E7EC]">
            {filtered.map((entry) => (
              <div key={`m_${entry.kind}_${entry.id}`} className="p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#111318] leading-snug">
                      {entry.descricao}
                    </div>
                    <div className="text-xs text-[#737B87] mt-0.5 tabular-nums">
                      {fmtDate(entry.data)} · {kindLabel[entry.kind]} · {entry.categoria}
                    </div>
                  </div>
                  <div
                    className={`text-sm font-bold tabular-nums whitespace-nowrap shrink-0 ${
                      entry.sinal === '+' ? 'text-[#142B49]' : 'text-[#111318]'
                    }`}
                  >
                    {entry.sinal} {fmtBRL(entry.valor)}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 pt-0.5">
                  <div className="text-xs text-[#737B87]">
                    {entry.pagamento} ·{' '}
                    <span
                      className={
                        entry.status === 'Paga' || entry.status === 'Recebida'
                          ? 'font-semibold text-[#142B49]'
                          : entry.status === 'Atrasada'
                            ? 'font-semibold text-[#111318] underline underline-offset-4'
                            : 'font-medium text-[#737B87]'
                      }
                    >
                      {entry.status}
                    </span>
                  </div>
                  {entry.kind !== 'divida' ? (
                    <div className="inline-flex items-center gap-4 text-xs font-medium shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditEntry(entry)}
                        className="py-1 text-[#142B49] hover:text-[#111318]"
                      >
                        {entry.kind === 'parcela' ? 'Alternar' : 'Editar'}
                      </button>
                      {entry.kind !== 'parcela' ? (
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry)}
                          className="py-1 text-[#737B87] hover:text-[#111318]"
                        >
                          Excluir
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-[#F3F5F7] border-b border-[#E3E7EC] text-[11px] font-semibold text-[#737B87]">
                  <th className="px-4 py-2.5 whitespace-nowrap">Data</th>
                  <th className="px-4 py-2.5">Movimentação</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Situação</th>
                  <th className="px-4 py-2.5 text-right whitespace-nowrap">Valor</th>
                  <th className="px-4 py-2.5 text-right whitespace-nowrap">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E7EC]">
                {filtered.map((entry) => (
                  <tr key={`${entry.kind}_${entry.id}`} className="hover:bg-[#F3F5F7]/60">
                    <td className="px-4 py-3 text-xs text-[#737B87] tabular-nums whitespace-nowrap">
                      {fmtDate(entry.data)}
                    </td>
                    <td className="px-4 py-3 min-w-[200px]">
                      <div className="font-semibold text-[#111318]">{entry.descricao}</div>
                      <div className="text-xs text-[#737B87] mt-0.5">
                        {kindLabel[entry.kind]} · {entry.categoria} · {entry.pagamento}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold whitespace-nowrap">
                      <span
                        className={
                          entry.status === 'Paga' || entry.status === 'Recebida'
                            ? 'text-[#142B49]'
                            : entry.status === 'Atrasada'
                              ? 'text-[#111318] underline underline-offset-4'
                              : 'text-[#737B87]'
                        }
                      >
                        {entry.status}
                      </span>
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-bold tabular-nums whitespace-nowrap ${
                        entry.sinal === '+' ? 'text-[#142B49]' : 'text-[#111318]'
                      }`}
                    >
                      {entry.sinal} {fmtBRL(entry.valor)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {entry.kind !== 'divida' ? (
                        <div className="inline-flex items-center gap-3 text-xs font-medium">
                          <button
                            type="button"
                            onClick={() => onEditEntry(entry)}
                            className="text-[#142B49] hover:text-[#111318]"
                          >
                            {entry.kind === 'parcela' ? 'Alternar' : 'Editar'}
                          </button>
                          {entry.kind !== 'parcela' ? (
                            <button
                              type="button"
                              onClick={() => onDeleteEntry(entry)}
                              className="text-[#737B87] hover:text-[#111318]"
                            >
                              Excluir
                            </button>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-xs text-[#737B87]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <EmptyState
          title="Nenhuma movimentação encontrada"
          description="Ajuste os filtros acima para consultar outro período ou tipo de lançamento."
        />
      )}
    </div>
  );
};

/* ========================= RELATÓRIOS ========================= */
export const RelatoriosView: React.FC<{
  state: AppState;
  monthKey: string;
  onExportCSV: () => void;
}> = ({ state, monthKey, onExportCSV }) => {
  const [monthsCount, setMonthsCount] = useState(6);
  const m = computeMetrics(state, monthKey);
  const cats = buildCategoryTotals(m);
  const topCat = cats[0];
  const pctComprometida =
    m.receitasRecebidasMes > 0
      ? Math.round((m.totalComprometidoMes / m.receitasRecebidasMes) * 100)
      : 0;

  const keys: string[] = [];
  for (let i = monthsCount - 1; i >= 0; i--) keys.push(addMonthsKey(monthKey, -i));

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div className="grid grid-cols-3 w-full sm:w-auto sm:inline-flex items-center p-1 bg-white rounded-xl border border-[#E3E7EC]">
          {[3, 6, 12].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setMonthsCount(n)}
              className={`px-2 sm:px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap text-center ${
                monthsCount === n
                  ? 'bg-[#142B49] text-white'
                  : 'text-[#737B87] hover:text-[#111318]'
              }`}
            >
              <span className="sm:hidden">{n} meses</span>
              <span className="hidden sm:inline">Últimos {n} meses</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onExportCSV} className={`${btnSecondaryCls} flex-1 sm:flex-none`}>
            <Download className="w-4 h-4" />
            Exportar CSV
          </button>
          <button type="button" onClick={() => window.print()} className={`${btnPrimaryCls} flex-1 sm:flex-none`}>
            <Printer className="w-4 h-4" />
            Imprimir / PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        <KpiCard
          label="Renda comprometida no mês"
          value={`${pctComprometida}%`}
          meta={`${fmtBRL(m.totalComprometidoMes)} sobre ${fmtBRL(m.receitasRecebidasMes)}`}
          emphasis="navy"
        />
        <KpiCard
          label="Categoria com maior gasto"
          value={topCat ? topCat.category : '—'}
          meta={topCat ? fmtBRL(topCat.total) : 'Sem lançamentos'}
        />
        <KpiCard
          label="Economias em metas"
          value={fmtBRL(m.totalReservadoMetas)}
          meta={`${state.goals.length} meta(s) cadastrada(s)`}
        />
        <KpiCard
          label="Parcelas futuras + dívidas"
          value={fmtBRL(round2(m.totalParcelasFuturas + m.totalDividasEmAberto))}
          meta={`Parcelas: ${fmtBRL(m.totalParcelasFuturas)} · Dívidas: ${fmtBRL(m.totalDividasEmAberto)}`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4">
        <div className="bg-white border border-[#E3E7EC] rounded-xl p-4 sm:p-5">
          <h2 className="text-base font-semibold text-[#111318] mb-3">
            Renda por mês vs despesas pagas
          </h2>
          <IncomeExpenseBarChart state={state} endMonthKey={monthKey} monthsCount={monthsCount} />
        </div>
        <div className="bg-white border border-[#E3E7EC] rounded-xl p-4 sm:p-5">
          <h2 className="text-base font-semibold text-[#111318] mb-3">
            Evolução do saldo e das economias
          </h2>
          <BalanceLineChart state={state} endMonthKey={monthKey} monthsCount={monthsCount} />
        </div>
      </div>

      <div className="bg-white border border-[#E3E7EC] rounded-xl overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-[#E3E7EC]">
          <h2 className="text-base font-semibold text-[#111318]">Comparativo entre meses</h2>
        </div>

        {/* Mobile stacked rows */}
        <div className="sm:hidden divide-y divide-[#E3E7EC]">
          {keys.map((k) => {
            const mk = computeMetrics(state, k);
            const saldoMes = round2(mk.receitasRecebidasMes - mk.totalSaidasRealizadasMes);
            return (
              <div key={`m-${k}`} className="p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-[#111318]">{monthLabel(k)}</span>
                  <span className="text-sm font-bold tabular-nums text-[#142B49]">
                    {fmtBRL(saldoMes)}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs tabular-nums text-[#737B87]">
                  <div>
                    <div>Renda</div>
                    <div className="font-semibold text-[#111318] mt-0.5">
                      {fmtBRL(mk.receitasRecebidasMes)}
                    </div>
                  </div>
                  <div>
                    <div>Saídas</div>
                    <div className="font-semibold text-[#111318] mt-0.5">
                      {fmtBRL(mk.totalSaidasRealizadasMes)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div>Metas</div>
                    <div className="font-semibold text-[#111318] mt-0.5">
                      {fmtBRL(mk.metasAportadasMes)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-[#F3F5F7] border-b border-[#E3E7EC] text-[11px] font-semibold text-[#737B87]">
                <th className="px-4 py-2.5">Mês</th>
                <th className="px-4 py-2.5 text-right whitespace-nowrap">Renda recebida</th>
                <th className="px-4 py-2.5 text-right whitespace-nowrap">Saídas pagas</th>
                <th className="px-4 py-2.5 text-right whitespace-nowrap">Saldo mensal</th>
                <th className="px-4 py-2.5 text-right whitespace-nowrap">Aportes em metas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E7EC]">
              {keys.map((k) => {
                const mk = computeMetrics(state, k);
                const saldoMes = round2(mk.receitasRecebidasMes - mk.totalSaidasRealizadasMes);
                return (
                  <tr key={k} className="hover:bg-[#F3F5F7]/60">
                    <td className="px-4 py-2.5 font-semibold text-[#111318] whitespace-nowrap">
                      {monthLabel(k)}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-[#111318]">
                      {fmtBRL(mk.receitasRecebidasMes)}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-[#737B87]">
                      {fmtBRL(mk.totalSaidasRealizadasMes)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold tabular-nums text-[#142B49]">
                      {fmtBRL(saldoMes)}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-[#111318]">
                      {fmtBRL(mk.metasAportadasMes)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-[#E3E7EC] rounded-xl p-5">
        <h2 className="text-base font-semibold text-[#111318] mb-3">
          Despesas por categoria · {monthLabel(monthKey)}
        </h2>
        <CategoryBreakdownChart state={state} monthKey={monthKey} limit={12} />
      </div>
    </div>
  );
};

/* ========================= CONFIGURAÇÕES & SYNC ========================= */
export const ConfiguracoesView: React.FC<{
  state: AppState;
  onSaveProfile: (nome: string, usuario: string, fotoUrl: string) => void;
  onRequestNotifications: () => void;
  onManageCategories: () => void;
  onExportSync: () => void;
  onMergeImport: (file: File) => void;
  onExportBackup: () => void;
  onRestoreBackup: (file: File) => void;
  onExportCSV: () => void;
  onResetAll: () => void;
}> = ({
  state,
  onSaveProfile,
  onRequestNotifications,
  onManageCategories,
  onExportSync,
  onMergeImport,
  onExportBackup,
  onRestoreBackup,
  onExportCSV,
  onResetAll,
}) => {
  const [nome, setNome] = useState(state.profile.nome);
  const [usuario, setUsuario] = useState(state.profile.usuario || '');
  const [fotoUrl, setFotoUrl] = useState(state.profile.fotoUrl || '');
  const [photoError, setPhotoError] = useState('');
  const [savingPhoto, setSavingPhoto] = useState(false);

  useEffect(() => {
    setNome(state.profile.nome);
    setUsuario(state.profile.usuario || '');
    setFotoUrl(state.profile.fotoUrl || '');
  }, [state.profile.nome, state.profile.usuario, state.profile.fotoUrl]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError('');
    setSavingPhoto(true);
    try {
      const dataUrl = await processAvatarFile(file, 256);
      setFotoUrl(dataUrl);
      onSaveProfile(nome, usuario, dataUrl);
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar essa imagem. Tente outro arquivo.',
      );
    } finally {
      setSavingPhoto(false);
    }
  };

  const handleRemovePhoto = () => {
    setPhotoError('');
    setFotoUrl('');
    onSaveProfile(nome, usuario, '');
  };

  const cleanHandle = usuario.trim().replace(/^@+/, '').toLowerCase();

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4">
        <div className="bg-white border border-[#E3E7EC] rounded-xl p-4 sm:p-5 space-y-4 sm:space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[#111318]">Perfil pessoal</h2>
            <p className="text-xs text-[#737B87] mt-0.5">
              Personalize seu nome, @usuario e foto de perfil neste dispositivo
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-4 border-b border-[#E3E7EC]">
            <UserAvatar name={nome} fotoUrl={fotoUrl} size="xl" />
            <div className="space-y-2 min-w-0">
              <div>
                <div className="text-sm font-semibold text-[#111318] truncate">
                  {nome.trim() || 'Seu perfil'}
                </div>
                <div className="text-xs text-[#737B87] truncate">
                  {cleanHandle ? `@${cleanHandle}` : 'Adicione um nome de usuário'}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className={`${btnSecondaryCls} cursor-pointer text-xs px-3.5 py-2`}>
                  <Camera className="w-4 h-4" />
                  {savingPhoto
                    ? 'Processando...'
                    : fotoUrl
                      ? 'Alterar foto'
                      : 'Enviar foto'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={savingPhoto}
                    onChange={handlePhotoChange}
                  />
                </label>
                {fotoUrl ? (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#737B87] hover:text-[#111318] transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remover foto
                  </button>
                ) : null}
              </div>
              {photoError ? (
                <p className="text-xs font-medium text-[#111318]">{photoError}</p>
              ) : (
                <p className="text-[11px] text-[#737B87]">
                  A imagem é ajustada automaticamente e salva apenas no seu aparelho.
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Field label="Seu nome">
              <input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Ana Souza"
                className={inputCls}
              />
            </Field>
            <Field label="Nome de usuário">
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-[#737B87] pointer-events-none select-none">
                  @
                </span>
                <input
                  type="text"
                  value={usuario}
                  onChange={(e) => setUsuario(e.target.value.replace(/^@+/, '').replace(/\s+/g, '.'))}
                  placeholder="seu.nome"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  className={`${inputCls} pl-8`}
                />
              </div>
            </Field>
          </div>
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onSaveProfile(nome, usuario, fotoUrl)}
              className={btnPrimaryCls}
            >
              Salvar perfil
            </button>
            <button type="button" onClick={onRequestNotifications} className={btnSecondaryCls}>
              Ativar notificações
            </button>
          </div>
        </div>

        <div className="bg-white border border-[#E3E7EC] rounded-xl p-4 sm:p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#111318]">
              Sincronização entre seus dispositivos
            </h2>
            <p className="text-xs text-[#737B87] mt-0.5 leading-relaxed">
              Como o aplicativo funciona com armazenamento local privado, exporte o pacote de dados
              para transferir ou mesclar seus lançamentos entre celular e computador sem perder
              registros.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
            <button type="button" onClick={onExportSync} className={btnPrimaryCls}>
              <Download className="w-4 h-4" />
              Gerar pacote de dados
            </button>
            <label className={`${btnSecondaryCls} cursor-pointer`}>
              <Upload className="w-4 h-4" />
              Mesclar pacote importado
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onMergeImport(file);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
          <div className="pt-3 border-t border-[#E3E7EC]">
            <p className="text-xs font-semibold text-[#111318] mb-2">
              Instalação no celular (PWA)
            </p>
            <PWAInstallButton variant="full" />
            <p className="text-[11px] text-[#737B87] mt-2 leading-relaxed">
              No Android/Chrome, toque em “Instalar aplicativo” ou no menu do navegador → “Adicionar
              à tela inicial”. No iPhone/Safari, use Compartilhar → “Adicionar à Tela de Início”.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E3E7EC] rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#111318]">Categorias</h2>
            <button type="button" onClick={onManageCategories} className={btnSecondaryCls}>
              Gerenciar categorias
            </button>
          </div>
          <p className="text-xs text-[#737B87] leading-relaxed">
            {state.categories.join(' · ')}
          </p>
        </div>

        <div className="bg-white border border-[#E3E7EC] rounded-xl p-4 sm:p-5 space-y-3">
          <h2 className="text-base font-semibold text-[#111318]">Backup, restauração e dados</h2>
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5">
            <button type="button" onClick={onExportBackup} className={btnSecondaryCls}>
              Fazer backup (.json)
            </button>
            <label className={`${btnSecondaryCls} cursor-pointer`}>
              Restaurar backup
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onRestoreBackup(file);
                  e.target.value = '';
                }}
              />
            </label>
            <button type="button" onClick={onExportCSV} className={btnSecondaryCls}>
              Exportar CSV
            </button>
            <button type="button" onClick={onResetAll} className={btnDangerCls}>
              Zerar dados
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
