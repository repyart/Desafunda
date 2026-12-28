import React, { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { AppState, BillItem, ExpenseItem, IncomeItem } from '../types';
import { computeMetrics, getBillEffectiveStatus } from '../utils/finance';
import { PAYMENT_METHODS, fmtBRL, fmtDate, round2 } from '../utils/format';
import { EmptyState, KpiCard, btnPrimaryCls, btnSecondaryCls, inputCls } from '../components/UI';

/* ========================= RECEITAS ========================= */
export const ReceitasView: React.FC<{
  state: AppState;
  monthKey: string;
  onAdd: () => void;
  onEdit: (item: IncomeItem) => void;
  onToggleReceived: (id: string) => void;
  onDelete: (id: string) => void;
}> = ({ state, monthKey, onAdd, onEdit, onToggleReceived, onDelete }) => {
  const [tipo, setTipo] = useState('todos');
  const [status, setStatus] = useState('todos');

  const m = computeMetrics(state, monthKey);
  const filtered = m.monthIncomes
    .filter((i) => tipo === 'todos' || i.tipo === tipo)
    .filter((i) => status === 'todos' || (status === 'recebida' ? i.recebida : !i.recebida))
    .sort((a, b) => b.dataRecebimento.localeCompare(a.dataRecebimento));

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3.5">
        <KpiCard
          label="Renda recebida"
          value={fmtBRL(m.receitasRecebidasMes)}
          meta="Disponível no saldo real"
          emphasis="navy"
        />
        <KpiCard
          label="Renda prevista"
          value={fmtBRL(m.receitasPrevistasMes)}
          meta="Não entra no saldo antes do recebimento"
        />
        <KpiCard
          label="Total do mês"
          value={fmtBRL(m.totalReceitasMes)}
          meta={`${m.monthIncomes.length} lançamento(s)`}
        />
      </div>

      <div className="bg-white border border-[#E3E7EC] rounded-xl overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-[#E3E7EC] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              className={`${inputCls} w-full sm:w-auto text-xs py-2`}
              aria-label="Filtrar por tipo"
            >
              <option value="todos">Todos os tipos</option>
              <option value="fixa">Fixa</option>
              <option value="variavel">Variável</option>
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={`${inputCls} w-full sm:w-auto text-xs py-2`}
              aria-label="Filtrar por status"
            >
              <option value="todos">Todos os status</option>
              <option value="recebida">Recebidas</option>
              <option value="prevista">Previstas</option>
            </select>
          </div>
          <button type="button" onClick={onAdd} className={`${btnPrimaryCls} w-full sm:w-auto`}>
            <Plus className="w-4 h-4" />
            Nova renda
          </button>
        </div>

        {filtered.length > 0 ? (
          <>
            {/* Mobile stacked rows */}
            <div className="sm:hidden divide-y divide-[#E3E7EC]">
              {filtered.map((item) => (
                <div key={`m-${item.id}`} className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#111318] leading-snug">
                        {item.descricao}
                      </div>
                      <div className="text-xs text-[#737B87] mt-0.5 tabular-nums">
                        {fmtDate(item.dataRecebimento)} · {item.categoria} ·{' '}
                        {item.tipo === 'fixa' ? 'Fixa' : 'Variável'}
                        {item.recorrente ? ' · Recorrente' : ''}
                      </div>
                      {item.observacoes ? (
                        <div className="text-[11px] text-[#737B87] mt-1">{item.observacoes}</div>
                      ) : null}
                    </div>
                    <div className="text-sm font-bold text-[#142B49] tabular-nums whitespace-nowrap shrink-0">
                      {fmtBRL(item.valor)}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleReceived(item.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                        item.recebida
                          ? 'bg-[#142B49] text-white'
                          : 'border border-[#142B49] text-[#142B49] bg-white'
                      }`}
                    >
                      {item.recebida ? 'Recebida' : 'Prevista'}
                    </button>
                    <div className="inline-flex items-center gap-4 text-xs font-medium">
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="py-1 text-[#142B49] hover:text-[#111318]"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        className="py-1 text-[#737B87] hover:text-[#111318]"
                      >
                        Excluir
                      </button>
                    </div>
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
                    <th className="px-4 py-2.5">Descrição</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">Status</th>
                    <th className="px-4 py-2.5 text-right whitespace-nowrap">Valor</th>
                    <th className="px-4 py-2.5 text-right whitespace-nowrap">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7EC]">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-[#F3F5F7]/60 transition-colors">
                      <td className="px-4 py-3 text-xs text-[#737B87] tabular-nums whitespace-nowrap">
                        {fmtDate(item.dataRecebimento)}
                      </td>
                      <td className="px-4 py-3 min-w-[200px]">
                        <div className="font-semibold text-[#111318]">{item.descricao}</div>
                        <div className="text-xs text-[#737B87] mt-0.5">
                          {item.categoria} · {item.tipo === 'fixa' ? 'Fixa' : 'Variável'}
                          {item.recorrente ? ' · Recorrente' : ''}
                        </div>
                        {item.observacoes ? (
                          <div className="text-[11px] text-[#737B87] mt-0.5">
                            {item.observacoes}
                          </div>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onToggleReceived(item.id)}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                            item.recebida
                              ? 'bg-[#142B49] text-white hover:bg-[#111318]'
                              : 'border border-[#142B49] text-[#142B49] bg-white hover:bg-[#F3F5F7]'
                          }`}
                        >
                          {item.recebida ? 'Recebida' : 'Prevista'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-[#111318] tabular-nums whitespace-nowrap">
                        {fmtBRL(item.valor)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3 text-xs font-medium">
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            className="text-[#142B49] hover:text-[#111318]"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(item.id)}
                            className="text-[#737B87] hover:text-[#111318]"
                          >
                            Excluir
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <EmptyState
            title="Nenhuma renda encontrada neste período"
            description="Cadastre salários, rendas extras, serviços, comissões ou outros recebimentos."
            actionLabel="Cadastrar renda"
            onAction={onAdd}
          />
        )}
      </div>
    </div>
  );
};

/* ========================= DESPESAS ========================= */
export const DespesasView: React.FC<{
  state: AppState;
  monthKey: string;
  onAdd: () => void;
  onEdit: (item: ExpenseItem) => void;
  onTogglePaid: (id: string) => void;
  onDelete: (id: string) => void;
  onManageCategories: () => void;
}> = ({
  state,
  monthKey,
  onAdd,
  onEdit,
  onTogglePaid,
  onDelete,
  onManageCategories,
}) => {
  const [search, setSearch] = useState('');
  const [categoria, setCategoria] = useState('todas');
  const [pagamento, setPagamento] = useState('todos');

  const m = computeMetrics(state, monthKey);
  const filtered = m.monthExpenses
    .filter((e) => categoria === 'todas' || e.categoria === categoria)
    .filter((e) => pagamento === 'todos' || e.formaPagamento === pagamento)
    .filter((e) => !search || e.descricao.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.data.localeCompare(a.data));

  const totalFiltered = round2(filtered.reduce((s, e) => s + Number(e.valor), 0));

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3.5">
        <KpiCard label="Despesas pagas no mês" value={fmtBRL(m.despesasPagasMes)} emphasis="navy" />
        <KpiCard
          label="Despesas pendentes"
          value={fmtBRL(m.despesasPendentesMes)}
          meta="Deduzidas do indicador livre"
        />
        <KpiCard
          label="Total filtrado"
          value={fmtBRL(totalFiltered)}
          meta={`${filtered.length} lançamento(s)`}
        />
      </div>

      <div className="bg-white border border-[#E3E7EC] rounded-xl overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-[#E3E7EC] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <div className="relative col-span-2 sm:min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-[#737B87] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar descrição..."
                className={`${inputCls} pl-8 py-2 text-xs`}
                aria-label="Buscar despesa"
              />
            </div>
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              className={`${inputCls} w-full sm:w-auto text-xs py-2`}
              aria-label="Filtrar por categoria"
            >
              <option value="todas">Todas as categorias</option>
              {state.categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={pagamento}
              onChange={(e) => setPagamento(e.target.value)}
              className={`${inputCls} w-full sm:w-auto text-xs py-2`}
              aria-label="Filtrar por pagamento"
            >
              <option value="todos">Todas as formas</option>
              {PAYMENT_METHODS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onManageCategories}
              className={`${btnSecondaryCls} flex-1 sm:flex-none`}
            >
              Categorias
            </button>
            <button
              type="button"
              onClick={onAdd}
              className={`${btnPrimaryCls} flex-1 sm:flex-none`}
            >
              <Plus className="w-4 h-4" />
              Nova despesa
            </button>
          </div>
        </div>

        {filtered.length > 0 ? (
          <>
            {/* Mobile stacked rows */}
            <div className="sm:hidden divide-y divide-[#E3E7EC]">
              {filtered.map((item) => (
                <div key={`m-${item.id}`} className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#111318] leading-snug">
                        {item.descricao}
                      </div>
                      <div className="text-xs text-[#737B87] mt-0.5 tabular-nums">
                        {fmtDate(item.data)} · {item.categoria} · {item.formaPagamento}
                      </div>
                      {item.observacoes ? (
                        <div className="text-[11px] text-[#737B87] mt-1">{item.observacoes}</div>
                      ) : null}
                    </div>
                    <div className="text-sm font-bold text-[#111318] tabular-nums whitespace-nowrap shrink-0">
                      {fmtBRL(item.valor)}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onTogglePaid(item.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                        item.pago !== false
                          ? 'bg-[#142B49] text-white'
                          : 'border border-[#142B49] text-[#142B49] bg-white'
                      }`}
                    >
                      {item.pago !== false ? 'Paga' : 'Pendente'}
                    </button>
                    <div className="inline-flex items-center gap-4 text-xs font-medium">
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="py-1 text-[#142B49] hover:text-[#111318]"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        className="py-1 text-[#737B87] hover:text-[#111318]"
                      >
                        Excluir
                      </button>
                    </div>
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
                    <th className="px-4 py-2.5">Descrição</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">Status</th>
                    <th className="px-4 py-2.5 text-right whitespace-nowrap">Valor</th>
                    <th className="px-4 py-2.5 text-right whitespace-nowrap">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7EC]">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-[#F3F5F7]/60 transition-colors">
                      <td className="px-4 py-3 text-xs text-[#737B87] tabular-nums whitespace-nowrap">
                        {fmtDate(item.data)}
                      </td>
                      <td className="px-4 py-3 min-w-[200px]">
                        <div className="font-semibold text-[#111318]">{item.descricao}</div>
                        <div className="text-xs text-[#737B87] mt-0.5">
                          {item.categoria} · {item.formaPagamento}
                        </div>
                        {item.observacoes ? (
                          <div className="text-[11px] text-[#737B87] mt-0.5">
                            {item.observacoes}
                          </div>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onTogglePaid(item.id)}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                            item.pago !== false
                              ? 'bg-[#142B49] text-white hover:bg-[#111318]'
                              : 'border border-[#142B49] text-[#142B49] bg-white hover:bg-[#F3F5F7]'
                          }`}
                        >
                          {item.pago !== false ? 'Paga' : 'Pendente'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-[#111318] tabular-nums whitespace-nowrap">
                        {fmtBRL(item.valor)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3 text-xs font-medium">
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            className="text-[#142B49] hover:text-[#111318]"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(item.id)}
                            className="text-[#737B87] hover:text-[#111318]"
                          >
                            Excluir
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <EmptyState
            title="Nenhuma despesa registrada"
            description="Registre alimentação, combustível, moradia, saúde e demais gastos pessoais."
            actionLabel="Cadastrar despesa"
            onAction={onAdd}
          />
        )}
      </div>
    </div>
  );
};

/* ========================= CONTAS A PAGAR ========================= */
export const ContasView: React.FC<{
  state: AppState;
  monthKey: string;
  onAdd: () => void;
  onEdit: (item: BillItem) => void;
  onMarkPaid: (id: string) => void;
  onReopen: (id: string) => void;
  onToggleRecurrence: (id: string) => void;
  onDelete: (id: string) => void;
}> = ({
  state,
  monthKey,
  onAdd,
  onEdit,
  onMarkPaid,
  onReopen,
  onToggleRecurrence,
  onDelete,
}) => {
  const [statusFilter, setStatusFilter] = useState('todos');
  const [catFilter, setCatFilter] = useState('todas');

  const m = computeMetrics(state, monthKey);
  const enriched = m.monthBills
    .map((b) => ({ ...b, effStatus: getBillEffectiveStatus(b) }))
    .filter((b) => statusFilter === 'todos' || b.effStatus === statusFilter)
    .filter((b) => catFilter === 'todas' || b.categoria === catFilter)
    .sort((a, b) => a.dataVencimento.localeCompare(b.dataVencimento));

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3.5">
        <KpiCard label="Contas pendentes" value={fmtBRL(m.contasPendentesMes)} emphasis="navy" />
        <KpiCard
          label="Contas atrasadas"
          value={fmtBRL(m.contasAtrasadasMes)}
          meta="Identificadas automaticamente pelo vencimento"
          emphasis={m.contasAtrasadasMes > 0 ? 'ink' : 'default'}
        />
        <KpiCard label="Contas já pagas no mês" value={fmtBRL(m.contasPagasMes)} />
      </div>

      <div className="bg-white border border-[#E3E7EC] rounded-xl overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-[#E3E7EC] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2">
            <div className="grid grid-cols-4 sm:inline-flex items-center p-1 bg-[#F3F5F7] rounded-xl border border-[#E3E7EC]">
              {[
                { id: 'todos', label: 'Todas' },
                { id: 'pendente', label: 'Pendentes' },
                { id: 'atrasada', label: 'Atrasadas' },
                { id: 'paga', label: 'Pagas' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-1 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium rounded-lg transition-colors whitespace-nowrap text-center ${
                    statusFilter === tab.id
                      ? 'bg-white text-[#111318] border border-[#E3E7EC]'
                      : 'text-[#737B87] hover:text-[#111318] border border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className={`${inputCls} w-full sm:w-auto text-xs py-2`}
              aria-label="Filtrar categoria"
            >
              <option value="todas">Todas as categorias</option>
              {state.categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <button type="button" onClick={onAdd} className={`${btnPrimaryCls} w-full sm:w-auto`}>
            <Plus className="w-4 h-4" />
            Nova conta a pagar
          </button>
        </div>

        {enriched.length > 0 ? (
          <>
            {/* Mobile stacked rows */}
            <div className="sm:hidden divide-y divide-[#E3E7EC]">
              {enriched.map((b) => {
                const statusLabel =
                  b.effStatus === 'paga'
                    ? 'Paga'
                    : b.effStatus === 'atrasada'
                      ? 'Atrasada'
                      : 'Pendente';
                return (
                  <div key={`m-${b.id}`} className="p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#111318] leading-snug">
                          {b.nome}
                        </div>
                        <div className="text-xs text-[#737B87] mt-0.5 tabular-nums">
                          Vence {fmtDate(b.dataVencimento)} · {b.categoria}
                          {b.recorrente
                            ? b.recorrenciaAtiva !== false
                              ? ' · Recorrente'
                              : ' · Pausada'
                            : ''}
                        </div>
                        <div className="text-xs mt-0.5">
                          <span
                            className={
                              b.effStatus === 'paga'
                                ? 'font-semibold text-[#142B49]'
                                : b.effStatus === 'atrasada'
                                  ? 'font-semibold text-[#111318] underline underline-offset-4'
                                  : 'font-medium text-[#737B87]'
                            }
                          >
                            {statusLabel}
                          </span>
                          {b.dataPagamento ? (
                            <span className="text-[#737B87] tabular-nums">
                              {' '}
                              · Pago em {fmtDate(b.dataPagamento)}
                            </span>
                          ) : null}
                        </div>
                        {b.observacoes ? (
                          <div className="text-[11px] text-[#737B87] mt-1">{b.observacoes}</div>
                        ) : null}
                      </div>
                      <div className="text-sm font-bold text-[#111318] tabular-nums whitespace-nowrap shrink-0">
                        {fmtBRL(b.valor)}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      {b.effStatus !== 'paga' ? (
                        <button
                          type="button"
                          onClick={() => onMarkPaid(b.id)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#142B49] text-white"
                        >
                          Marcar paga
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onReopen(b.id)}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E3E7EC] text-[#737B87]"
                        >
                          Reabrir
                        </button>
                      )}
                      <div className="inline-flex items-center gap-3.5 text-xs font-medium">
                        {b.recorrente ? (
                          <button
                            type="button"
                            onClick={() => onToggleRecurrence(b.id)}
                            className="py-1 text-[#737B87] hover:text-[#111318]"
                          >
                            {b.recorrenciaAtiva !== false ? 'Pausar' : 'Retomar'}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => onEdit(b)}
                          className="py-1 text-[#142B49] hover:text-[#111318]"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(b.id)}
                          className="py-1 text-[#737B87] hover:text-[#111318]"
                        >
                          Excluir
                        </button>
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
                    <th className="px-4 py-2.5 whitespace-nowrap">Vencimento</th>
                    <th className="px-4 py-2.5">Conta</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">Situação</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">Pago em</th>
                    <th className="px-4 py-2.5 text-right whitespace-nowrap">Valor</th>
                    <th className="px-4 py-2.5 text-right whitespace-nowrap">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7EC]">
                  {enriched.map((b) => {
                    const statusLabel =
                      b.effStatus === 'paga'
                        ? 'Paga'
                        : b.effStatus === 'atrasada'
                          ? 'Atrasada'
                          : 'Pendente';
                    return (
                      <tr key={b.id} className="hover:bg-[#F3F5F7]/60 transition-colors">
                        <td className="px-4 py-3 text-xs text-[#737B87] tabular-nums whitespace-nowrap">
                          {fmtDate(b.dataVencimento)}
                        </td>
                        <td className="px-4 py-3 min-w-[200px]">
                          <div className="font-semibold text-[#111318]">{b.nome}</div>
                          <div className="text-xs text-[#737B87] mt-0.5">
                            {b.categoria}
                            {b.recorrente
                              ? b.recorrenciaAtiva !== false
                                ? ' · Recorrente mensal'
                                : ' · Recorrência pausada'
                              : ''}
                          </div>
                          {b.observacoes ? (
                            <div className="text-[11px] text-[#737B87] mt-0.5">
                              {b.observacoes}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold whitespace-nowrap">
                          <span
                            className={
                              b.effStatus === 'paga'
                                ? 'text-[#142B49]'
                                : b.effStatus === 'atrasada'
                                  ? 'text-[#111318] underline underline-offset-4'
                                  : 'text-[#737B87]'
                            }
                          >
                            {statusLabel}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#737B87] tabular-nums whitespace-nowrap">
                          {b.dataPagamento ? fmtDate(b.dataPagamento) : '—'}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-[#111318] tabular-nums whitespace-nowrap">
                          {fmtBRL(b.valor)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-3 text-xs font-medium">
                            {b.effStatus !== 'paga' ? (
                              <button
                                type="button"
                                onClick={() => onMarkPaid(b.id)}
                                className="px-2.5 py-1 rounded-md bg-[#142B49] text-white hover:bg-[#111318]"
                              >
                                Marcar paga
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onReopen(b.id)}
                                className="text-[#737B87] hover:text-[#111318]"
                              >
                                Reabrir
                              </button>
                            )}
                            {b.recorrente ? (
                              <button
                                type="button"
                                onClick={() => onToggleRecurrence(b.id)}
                                className="text-[#737B87] hover:text-[#111318]"
                              >
                                {b.recorrenciaAtiva !== false ? 'Pausar' : 'Retomar'}
                              </button>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => onEdit(b)}
                              className="text-[#142B49] hover:text-[#111318]"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(b.id)}
                              className="text-[#737B87] hover:text-[#111318]"
                            >
                              Excluir
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <EmptyState
            title="Nenhuma conta neste período"
            description="Cadastre água, energia elétrica, internet, telefone, aluguel ou outros compromissos recorrentes."
            actionLabel="Cadastrar conta"
            onAction={onAdd}
          />
        )}
      </div>
    </div>
  );
};
