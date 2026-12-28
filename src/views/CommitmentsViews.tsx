import React from 'react';
import { Plus } from 'lucide-react';
import { AppState, DebtItem, GoalItem, InstallmentPurchase } from '../types';
import { computeMetrics, getDebtEffectiveStatus } from '../utils/finance';
import { fmtBRL, fmtDate, monthLabel, round2 } from '../utils/format';
import { EmptyState, KpiCard, ProgressBar, btnPrimaryCls, btnSecondaryCls } from '../components/UI';

/* ========================= COMPRAS PARCELADAS ========================= */
export const ParceladasView: React.FC<{
  state: AppState;
  monthKey: string;
  onAdd: () => void;
  onEdit: (purchase: InstallmentPurchase) => void;
  onToggleInstallment: (compraId: string, parcelaId: string) => void;
  onDelete: (id: string) => void;
}> = ({ state, monthKey, onAdd, onEdit, onToggleInstallment, onDelete }) => {
  const m = computeMetrics(state, monthKey);
  const purchases = [...state.installmentPurchases].sort((a, b) =>
    b.dataCompra.localeCompare(a.dataCompra),
  );
  const totalQuitado = round2(
    purchases
      .flatMap((p) => p.parcelas || [])
      .filter((x) => x.status === 'paga')
      .reduce((s, x) => s + Number(x.valor), 0),
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        <KpiCard
          label="Comprometido futuro"
          value={fmtBRL(m.totalParcelasFuturas)}
          meta="Parcelas ainda pendentes"
          emphasis="navy"
        />
        <KpiCard
          label={`Pendentes em ${monthLabel(monthKey)}`}
          value={fmtBRL(m.parcelasPendentesMes)}
        />
        <KpiCard
          label={`Pagas em ${monthLabel(monthKey)}`}
          value={fmtBRL(m.parcelasPagasMes)}
        />
        <KpiCard
          label="Total já quitado"
          value={fmtBRL(totalQuitado)}
          meta={`${purchases.length} compra(s) registrada(s)`}
        />
      </div>

      {/* Parcelas do mês selecionado */}
      <div className="bg-white border border-[#E3E7EC] rounded-xl overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-[#E3E7EC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#111318]">
              Parcelas com vencimento em {monthLabel(monthKey)}
            </h2>
            <p className="text-xs text-[#737B87] mt-0.5">
              Controle independente, sem vínculo com cartão de crédito. Parcelas futuras só entram
              como despesa paga após confirmação.
            </p>
          </div>
          <button type="button" onClick={onAdd} className={`${btnPrimaryCls} w-full sm:w-auto`}>
            <Plus className="w-4 h-4" />
            Nova compra parcelada
          </button>
        </div>

        {m.monthInstallments.length > 0 ? (
          <>
            {/* Mobile stacked rows */}
            <div className="sm:hidden divide-y divide-[#E3E7EC]">
              {m.monthInstallments.map((inst) => (
                <div key={`m-${inst.id}`} className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#111318] leading-snug">
                        {inst.compraDescricao}
                      </div>
                      <div className="text-xs text-[#737B87] mt-0.5 tabular-nums">
                        Vence {fmtDate(inst.dataVencimento)} · Parcela {inst.numero}/{inst.total}
                      </div>
                      <div className="text-xs text-[#737B87] mt-0.5">
                        {inst.categoria} · {inst.formaPagamento}
                      </div>
                    </div>
                    <div className="text-sm font-bold text-[#111318] tabular-nums whitespace-nowrap shrink-0">
                      {fmtBRL(inst.valor)}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`text-xs font-semibold ${
                        inst.status === 'paga' ? 'text-[#142B49]' : 'text-[#737B87]'
                      }`}
                    >
                      {inst.status === 'paga' ? 'Paga' : 'Pendente'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleInstallment(inst.compraId, inst.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                        inst.status === 'paga'
                          ? 'border border-[#E3E7EC] text-[#737B87]'
                          : 'bg-[#142B49] text-white'
                      }`}
                    >
                      {inst.status === 'paga' ? 'Reabrir' : 'Marcar paga'}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-[#F3F5F7] border-b border-[#E3E7EC] text-[11px] font-semibold text-[#737B87]">
                    <th className="px-4 py-2.5 whitespace-nowrap">Vencimento</th>
                    <th className="px-4 py-2.5">Compra</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">Parcela</th>
                    <th className="px-4 py-2.5 whitespace-nowrap">Status</th>
                    <th className="px-4 py-2.5 text-right whitespace-nowrap">Valor</th>
                    <th className="px-4 py-2.5 text-right whitespace-nowrap">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7EC]">
                  {m.monthInstallments.map((inst) => (
                    <tr key={inst.id} className="hover:bg-[#F3F5F7]/60">
                      <td className="px-4 py-3 text-xs text-[#737B87] tabular-nums whitespace-nowrap">
                        {fmtDate(inst.dataVencimento)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#111318]">{inst.compraDescricao}</div>
                        <div className="text-xs text-[#737B87] mt-0.5">
                          {inst.categoria} · {inst.formaPagamento}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-[#111318] whitespace-nowrap">
                        Parcela {inst.numero}/{inst.total}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold whitespace-nowrap">
                        <span className={inst.status === 'paga' ? 'text-[#142B49]' : 'text-[#737B87]'}>
                          {inst.status === 'paga' ? 'Paga' : 'Pendente'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-[#111318] tabular-nums whitespace-nowrap">
                        {fmtBRL(inst.valor)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onToggleInstallment(inst.compraId, inst.id)}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md ${
                            inst.status === 'paga'
                              ? 'border border-[#E3E7EC] text-[#737B87] hover:text-[#111318]'
                              : 'bg-[#142B49] text-white hover:bg-[#111318]'
                          }`}
                        >
                          {inst.status === 'paga' ? 'Reabrir' : 'Marcar paga'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <EmptyState
            title={`Nenhuma parcela vencendo em ${monthLabel(monthKey)}`}
            description="Quando você cadastrar uma compra parcelada, cada parcela será distribuída automaticamente nos meses correspondentes."
          />
        )}
      </div>

      {/* Lista completa de compras parceladas */}
      <div className="space-y-3.5">
        <h3 className="text-sm font-bold text-[#111318]">Todas as compras parceladas</h3>
        {purchases.length > 0 ? (
          purchases.map((p) => {
            const paidCount = (p.parcelas || []).filter((x) => x.status === 'paga').length;
            const remainingCount = p.qtdParcelas - paidCount;
            const remainingAmt = round2(
              (p.parcelas || [])
                .filter((x) => x.status !== 'paga')
                .reduce((s, x) => s + Number(x.valor), 0),
            );
            const pct = p.qtdParcelas > 0 ? Math.round((paidCount / p.qtdParcelas) * 100) : 0;

            return (
              <div
                key={p.id}
                className="bg-white border border-[#E3E7EC] rounded-xl p-4 sm:p-5 space-y-3.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <h4 className="text-base font-semibold text-[#111318]">{p.descricao}</h4>
                    <p className="text-xs text-[#737B87] mt-0.5">
                      Compra em {fmtDate(p.dataCompra)} · {p.categoria} · {p.formaPagamento}
                    </p>
                    {p.observacoes ? (
                      <p className="text-xs text-[#737B87] mt-1">{p.observacoes}</p>
                    ) : null}
                  </div>
                  <div className="sm:text-right tabular-nums">
                    <div className="text-lg font-display-serif font-semibold text-[#111318]">
                      {fmtBRL(p.valorTotal)}
                    </div>
                    <div className="text-xs text-[#737B87]">
                      {paidCount}/{p.qtdParcelas} pagas · Restam {remainingCount} (
                      {fmtBRL(remainingAmt)})
                    </div>
                  </div>
                </div>

                <ProgressBar value={pct} tone={pct >= 100 ? 'ink' : 'navy'} />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {(p.parcelas || []).map((inst) => (
                      <button
                        key={inst.id}
                        type="button"
                        onClick={() => onToggleInstallment(p.id, inst.id)}
                        title={`${fmtDate(inst.dataVencimento)} · ${fmtBRL(inst.valor)} (clique para alternar)`}
                        className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg tabular-nums transition-colors ${
                          inst.status === 'paga'
                            ? 'bg-[#142B49] text-white'
                            : 'bg-[#F3F5F7] text-[#111318] border border-[#E3E7EC] hover:border-[#142B49]'
                        }`}
                      >
                        {inst.numero}/{inst.total} · {fmtDate(inst.dataVencimento).slice(0, 5)}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-4 text-xs font-medium shrink-0">
                    <button
                      type="button"
                      onClick={() => onEdit(p)}
                      className="py-1 text-[#142B49] hover:text-[#111318]"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(p.id)}
                      className="py-1 text-[#737B87] hover:text-[#111318]"
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-white border border-[#E3E7EC] rounded-xl">
            <EmptyState
              title="Nenhuma compra parcelada cadastrada"
              description="Cadastre compras divididas em parcelas por boleto, Pix, dinheiro ou parcelamento direto."
              actionLabel="Cadastrar compra parcelada"
              onAction={onAdd}
            />
          </div>
        )}
      </div>
    </div>
  );
};

/* ========================= METAS FINANCEIRAS ========================= */
export const MetasView: React.FC<{
  state: AppState;
  onAdd: () => void;
  onEdit: (goal: GoalItem) => void;
  onAddContribution: (goal: GoalItem) => void;
  onDelete: (id: string) => void;
}> = ({ state, onAdd, onEdit, onAddContribution, onDelete }) => {
  const totalDesejado = round2(state.goals.reduce((s, g) => s + Number(g.valorDesejado), 0));
  const totalGuardado = round2(state.goals.reduce((s, g) => s + Number(g.valorGuardado), 0));
  const totalRestante = Math.max(0, round2(totalDesejado - totalGuardado));

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3.5">
        <KpiCard
          label="Total já guardado"
          value={fmtBRL(totalGuardado)}
          meta="Separado do dinheiro livre"
          emphasis="navy"
        />
        <KpiCard label="Soma das metas" value={fmtBRL(totalDesejado)} />
        <KpiCard label="Restante para concluir" value={fmtBRL(totalRestante)} />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-[#737B87]">
          Os valores reservados para metas são subtraídos automaticamente do saldo disponível livre.
        </p>
        <button type="button" onClick={onAdd} className={btnPrimaryCls}>
          <Plus className="w-4 h-4" />
          Nova meta financeira
        </button>
      </div>

      {state.goals.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {state.goals.map((g) => {
            const restante = Math.max(0, round2(g.valorDesejado - g.valorGuardado));
            const pct =
              g.valorDesejado > 0
                ? Math.min(100, Math.round((g.valorGuardado / g.valorDesejado) * 100))
                : 0;
            let sugestao = 0;
            if (g.dataLimite && restante > 0) {
              const now = new Date();
              const lim = new Date(`${g.dataLimite}T00:00:00`);
              const monthsLeft = Math.max(
                1,
                (lim.getFullYear() - now.getFullYear()) * 12 +
                  (lim.getMonth() - now.getMonth()) +
                  1,
              );
              sugestao = round2(restante / monthsLeft);
            }

            return (
              <div
                key={g.id}
                className="bg-white border border-[#E3E7EC] rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3.5 sm:gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-[#111318]">{g.nome}</h3>
                      <p className="text-xs text-[#737B87] mt-0.5 tabular-nums">
                        {g.dataLimite ? `Prazo: ${fmtDate(g.dataLimite)}` : 'Sem data limite'} ·{' '}
                        {pct}% concluído
                      </p>
                    </div>
                  </div>

                  <ProgressBar value={pct} tone={pct >= 100 ? 'ink' : 'navy'} height="md" />

                  <div className="grid grid-cols-3 gap-2 pt-1 text-xs tabular-nums">
                    <div>
                      <div className="text-[#737B87]">Guardado</div>
                      <div className="font-bold text-[#142B49] mt-0.5">
                        {fmtBRL(g.valorGuardado)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#737B87]">Objetivo</div>
                      <div className="font-bold text-[#111318] mt-0.5">
                        {fmtBRL(g.valorDesejado)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#737B87]">Restante</div>
                      <div className="font-bold text-[#111318] mt-0.5">{fmtBRL(restante)}</div>
                    </div>
                  </div>

                  {sugestao > 0 ? (
                    <p className="text-xs text-[#737B87] tabular-nums">
                      Sugestão mensal para atingir no prazo:{' '}
                      <strong className="text-[#111318]">{fmtBRL(sugestao)}/mês</strong>
                    </p>
                  ) : null}

                  {g.observacoes ? (
                    <p className="text-xs text-[#737B87]">{g.observacoes}</p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E3E7EC]">
                  <button
                    type="button"
                    onClick={() => onAddContribution(g)}
                    className={btnPrimaryCls}
                  >
                    Adicionar valor
                  </button>
                  <div className="flex items-center gap-3 text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => onEdit(g)}
                      className="text-[#142B49] hover:text-[#111318]"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(g.id)}
                      className="text-[#737B87] hover:text-[#111318]"
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-[#E3E7EC] rounded-xl">
          <EmptyState
            title="Nenhuma meta financeira ativa"
            description="Crie objetivos como Reserva de emergência, Viagem, Reforma, Móveis ou Veículo."
            actionLabel="Criar primeira meta"
            onAction={onAdd}
          />
        </div>
      )}
    </div>
  );
};

/* ========================= DÍVIDAS E FINANCIAMENTOS ========================= */
export const DividasView: React.FC<{
  state: AppState;
  onAdd: () => void;
  onEdit: (debt: DebtItem) => void;
  onAddPayment: (debt: DebtItem) => void;
  onDelete: (id: string) => void;
}> = ({ state, onAdd, onEdit, onAddPayment, onDelete }) => {
  const totalAberto = round2(
    state.debts.reduce((s, d) => s + Math.max(0, round2(d.valorTotal - d.valorPago)), 0),
  );
  const totalPago = round2(state.debts.reduce((s, d) => s + Number(d.valorPago || 0), 0));
  const totalContratado = round2(state.debts.reduce((s, d) => s + Number(d.valorTotal || 0), 0));

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3.5">
        <KpiCard label="Dívidas em aberto" value={fmtBRL(totalAberto)} emphasis="navy" />
        <KpiCard label="Total já pago" value={fmtBRL(totalPago)} />
        <KpiCard label="Valor total contratado" value={fmtBRL(totalContratado)} />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-[#737B87]">
          Acompanhe empréstimos, financiamentos e renegociações com atualização automática do saldo
          devedor.
        </p>
        <button type="button" onClick={onAdd} className={btnPrimaryCls}>
          <Plus className="w-4 h-4" />
          Nova dívida ou financiamento
        </button>
      </div>

      {state.debts.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {state.debts.map((d) => {
            const restante = Math.max(0, round2(d.valorTotal - d.valorPago));
            const pct =
              d.valorTotal > 0 ? Math.min(100, Math.round((d.valorPago / d.valorTotal) * 100)) : 0;
            const effStatus = getDebtEffectiveStatus(d);

            return (
              <div
                key={d.id}
                className="bg-white border border-[#E3E7EC] rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3.5 sm:gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-[#111318]">{d.nomeCredor}</h3>
                      <p className="text-xs text-[#737B87] mt-0.5 tabular-nums">
                        {d.qtdParcelas}x de {fmtBRL(d.valorParcela)} · Vencimento:{' '}
                        {fmtDate(d.dataVencimento)} ·{' '}
                        <span className="font-semibold text-[#111318]">{effStatus}</span>
                      </p>
                    </div>
                  </div>

                  <ProgressBar value={pct} tone={effStatus === 'Quitada' ? 'ink' : 'navy'} height="md" />

                  <div className="grid grid-cols-3 gap-2 pt-1 text-xs tabular-nums">
                    <div>
                      <div className="text-[#737B87]">Total</div>
                      <div className="font-bold text-[#111318] mt-0.5">{fmtBRL(d.valorTotal)}</div>
                    </div>
                    <div>
                      <div className="text-[#737B87]">Pago ({pct}%)</div>
                      <div className="font-bold text-[#142B49] mt-0.5">{fmtBRL(d.valorPago)}</div>
                    </div>
                    <div>
                      <div className="text-[#737B87]">Restante</div>
                      <div className="font-bold text-[#111318] mt-0.5">{fmtBRL(restante)}</div>
                    </div>
                  </div>

                  {d.observacoes ? (
                    <p className="text-xs text-[#737B87]">{d.observacoes}</p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E3E7EC]">
                  {restante > 0 ? (
                    <button
                      type="button"
                      onClick={() => onAddPayment(d)}
                      className={btnPrimaryCls}
                    >
                      Registrar pagamento
                    </button>
                  ) : (
                    <span className={btnSecondaryCls}>Quitada</span>
                  )}
                  <div className="flex items-center gap-3 text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => onEdit(d)}
                      className="text-[#142B49] hover:text-[#111318]"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(d.id)}
                      className="text-[#737B87] hover:text-[#111318]"
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-[#E3E7EC] rounded-xl">
          <EmptyState
            title="Nenhuma dívida ou financiamento registrado"
            description="Centralize empréstimos, financiamentos ou acordos para visualizar o progresso de quitação."
            actionLabel="Cadastrar dívida"
            onAction={onAdd}
          />
        </div>
      )}
    </div>
  );
};
