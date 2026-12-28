import React from 'react';
import { AppAlert, AppState, RouteId } from '../types';
import { computeMetrics } from '../utils/finance';
import { fmtBRL, monthLabel } from '../utils/format';
import { BalanceLineChart, CategoryBreakdownChart, IncomeExpenseBarChart } from '../components/Charts';
import { EmptyState, KpiCard, ProgressBar, btnSecondaryCls } from '../components/UI';
import { UserAvatar } from '../components/UserAvatar';

interface DashboardViewProps {
  state: AppState;
  monthKey: string;
  alerts: AppAlert[];
  onNavigate: (route: RouteId) => void;
  onOpenIncome: () => void;
  onOpenExpense: () => void;
  onOpenBill: () => void;
  onOpenNotifs: () => void;
  onDismissOnboarding: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  monthKey,
  alerts,
  onNavigate,
  onOpenIncome,
  onOpenExpense,
  onOpenBill,
  onOpenNotifs,
  onDismissOnboarding,
}) => {
  const m = computeMetrics(state, monthKey);
  const labelMes = monthLabel(monthKey);
  const hasAnyData =
    state.incomes.length > 0 ||
    state.expenses.length > 0 ||
    state.bills.length > 0 ||
    state.installmentPurchases.length > 0 ||
    state.goals.length > 0 ||
    state.debts.length > 0;

  return (
    <div className="space-y-4 sm:space-y-6">
      {!state.profile.onboarded && !hasAnyData ? (
        <div className="bg-white border border-[#E3E7EC] rounded-xl p-4 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
          <div className="flex items-start gap-3">
            <UserAvatar name={state.profile.nome} fotoUrl={state.profile.fotoUrl} size="lg" />
            <div className="min-w-0">
              <p className="font-[var(--font-display)] text-base text-[#111318]">
                <span className="font-semibold">Bem-vindo ao </span>
                <span className="font-bold">DES</span>
                <span className="font-normal">AFUNDA</span>
              </p>
              <p className="text-xs text-[#737B87] mt-0.5 leading-relaxed">
                Adicione seu nome, @usuário e foto em Configurações ou comece cadastrando sua renda,
                despesas e contas deste mês.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('configuracoes')}
              className={`${btnSecondaryCls} flex-1 sm:flex-none`}
            >
              Personalizar perfil
            </button>
            <button
              type="button"
              onClick={onDismissOnboarding}
              className="flex-1 sm:flex-none px-4 py-2.5 min-h-[42px] text-xs font-semibold rounded-lg bg-[#142B49] text-white hover:bg-[#111318] transition-colors whitespace-nowrap"
            >
              Começar
            </button>
          </div>
        </div>
      ) : null}

      {alerts.length > 0 ? (
        <div className="bg-white border border-[#142B49]/30 rounded-xl px-4 py-3 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#111318]">
              {alerts.length} lembrete{alerts.length > 1 ? 's' : ''} ativo{alerts.length > 1 ? 's' : ''}
            </p>
            <p className="text-xs text-[#737B87] mt-0.5 truncate">
              {alerts[0].title} · {alerts[0].detail}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNotifs}
            className="self-start sm:self-auto text-xs font-semibold text-[#142B49] hover:text-[#111318] underline underline-offset-4 whitespace-nowrap"
          >
            Ver lembretes
          </button>
        </div>
      ) : null}

      {/* Focal Anchor: Quanto posso gastar agora? */}
      <section className="bg-[#142B49] text-white rounded-2xl p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between gap-4 sm:gap-5">
          <div>
            <p className="text-xs font-medium tracking-wide text-white/75">
              Quanto posso gastar agora?
            </p>
            <div className="mt-1.5 sm:mt-2 font-[var(--font-display)] text-[2rem] sm:text-5xl font-semibold tracking-tight tabular-nums leading-[1.08]">
              {fmtBRL(m.quantoPossoGastar)}
            </div>
          </div>

          <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenIncome}
              className="min-h-[42px] px-2.5 sm:px-4 py-2 text-[11px] sm:text-xs font-semibold rounded-lg bg-white text-[#111318] hover:bg-[#F3F5F7] transition-colors whitespace-nowrap"
            >
              Nova renda
            </button>
            <button
              type="button"
              onClick={onOpenExpense}
              className="min-h-[42px] px-2.5 sm:px-4 py-2 text-[11px] sm:text-xs font-semibold rounded-lg border border-white/25 text-white hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              Nova despesa
            </button>
            <button
              type="button"
              onClick={onOpenBill}
              className="min-h-[42px] px-2.5 sm:px-4 py-2 text-[11px] sm:text-xs font-semibold rounded-lg border border-white/25 text-white hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              Nova conta
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white/[0.06] border border-white/15 rounded-xl p-3.5 sm:p-4 flex flex-col justify-between text-xs tabular-nums">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-white/80 min-w-0">Saldo disponível real (caixa − metas)</span>
              <span className="font-semibold text-white whitespace-nowrap shrink-0">
                {fmtBRL(m.saldoDisponivel)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-white/70 min-w-0">− Contas a pagar pendentes</span>
              <span className="text-white/90 whitespace-nowrap shrink-0">
                {fmtBRL(m.contasPendentesMes)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-white/70 min-w-0">− Despesas pendentes ({labelMes})</span>
              <span className="text-white/90 whitespace-nowrap shrink-0">
                {fmtBRL(m.despesasPendentesMes)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-white/70 min-w-0">− Parcelas pendentes do mês</span>
              <span className="text-white/90 whitespace-nowrap shrink-0">
                {fmtBRL(m.parcelasPendentesMes)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-white/70 min-w-0">− Despesas planejadas restantes</span>
              <span className="text-white/90 whitespace-nowrap shrink-0">
                {fmtBRL(m.restanteDespesasPlanejadas)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-white/70 min-w-0">− Aportes de metas planejados</span>
              <span className="text-white/90 whitespace-nowrap shrink-0">
                {fmtBRL(m.metasPlanejadasRestantes)}
              </span>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-white/20 flex items-center justify-between gap-2 font-semibold text-sm">
            <span>Livre para gastar</span>
            <span className="whitespace-nowrap shrink-0">{fmtBRL(m.quantoPossoGastar)}</span>
          </div>
        </div>
      </section>

      {/* KPI Grid (9 core metrics requested) */}
      <section className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3.5">
        <KpiCard
          label="Saldo disponível"
          value={fmtBRL(m.saldoDisponivel)}
          meta={`Caixa bruto: ${fmtBRL(m.saldoBrutoCaixa)}`}
          emphasis="navy"
        />
        <KpiCard
          label="Total de renda do mês"
          value={fmtBRL(m.receitasRecebidasMes)}
          meta={`Previsto a receber: ${fmtBRL(m.receitasPrevistasMes)}`}
        />
        <KpiCard
          label="Total de despesas do mês"
          value={fmtBRL(m.despesasPagasMes)}
          meta={`Pendentes: ${fmtBRL(m.despesasPendentesMes)}`}
        />
        <KpiCard
          label="Contas pendentes"
          value={fmtBRL(m.contasPendentesMes)}
          meta={
            m.contasAtrasadasMes > 0
              ? `Em atraso: ${fmtBRL(m.contasAtrasadasMes)}`
              : 'Nenhuma conta em atraso'
          }
        />
        <KpiCard
          label="Contas já pagas"
          value={fmtBRL(m.contasPagasMes)}
          meta={`Período: ${labelMes}`}
        />
        <KpiCard
          label="Reservado para metas"
          value={fmtBRL(m.totalReservadoMetas)}
          meta={`Aportado no mês: ${fmtBRL(m.metasAportadasMes)}`}
        />
        <KpiCard
          label="Total de parcelas futuras"
          value={fmtBRL(m.totalParcelasFuturas)}
          meta={`Vencendo neste mês: ${fmtBRL(m.parcelasPendentesMes)}`}
        />
        <KpiCard
          label="Dívidas em aberto"
          value={fmtBRL(m.totalDividasEmAberto)}
          meta={`Pago no mês: ${fmtBRL(m.pagamentosDividasMes)}`}
        />
        <KpiCard
          label="Saldo previsto fim do mês"
          value={fmtBRL(m.saldoPrevistoFimMes)}
          meta={`Considera ${fmtBRL(m.receitasPrevistasMes)} previstos`}
          emphasis="ink"
        />
      </section>

      {/* Primary Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#E3E7EC] rounded-xl p-4 sm:p-5">
          <div className="mb-3.5 sm:mb-4">
            <h2 className="text-base font-semibold text-[#111318]">
              Rendas e saídas nos últimos 6 meses
            </h2>
            <p className="text-xs text-[#737B87] mt-0.5">
              Apenas entradas recebidas e pagamentos efetivados
            </p>
          </div>
          <IncomeExpenseBarChart state={state} endMonthKey={monthKey} monthsCount={6} />
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E3E7EC] rounded-xl p-4 sm:p-5 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-3.5 sm:mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#111318]">Despesas por categoria</h2>
              <p className="text-xs text-[#737B87] mt-0.5">{labelMes} · Inclui contas e parcelas</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('relatorios')}
              className="text-xs font-semibold text-[#142B49] hover:text-[#111318] whitespace-nowrap shrink-0"
            >
              Ver relatório
            </button>
          </div>
          <div className="flex-1">
            <CategoryBreakdownChart state={state} monthKey={monthKey} limit={6} />
          </div>
        </div>
      </section>

      {/* Evolution & Goals */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#E3E7EC] rounded-xl p-4 sm:p-5">
          <div className="mb-3.5 sm:mb-4">
            <h2 className="text-base font-semibold text-[#111318]">Evolução financeira</h2>
            <p className="text-xs text-[#737B87] mt-0.5">
              Saldo disponível acumulado e reservas destinadas a metas
            </p>
          </div>
          <BalanceLineChart state={state} endMonthKey={monthKey} monthsCount={6} />
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E3E7EC] rounded-xl p-4 sm:p-5 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-3.5 sm:mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#111318]">Metas financeiras</h2>
              <p className="text-xs text-[#737B87] mt-0.5">
                Valores separados do dinheiro livre para gastar
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('metas')}
              className="text-xs font-semibold text-[#142B49] hover:text-[#111318] whitespace-nowrap shrink-0"
            >
              Gerenciar
            </button>
          </div>
          {state.goals.length > 0 ? (
            <div className="space-y-4">
              {state.goals.slice(0, 4).map((g) => {
                const pct =
                  g.valorDesejado > 0
                    ? Math.min(100, Math.round((g.valorGuardado / g.valorDesejado) * 100))
                    : 0;
                return (
                  <div key={g.id}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-xs mb-1.5">
                      <span className="font-semibold text-[#111318]">{g.nome}</span>
                      <span className="text-[#737B87] tabular-nums whitespace-nowrap">
                        {fmtBRL(g.valorGuardado)} / {fmtBRL(g.valorDesejado)} · {pct}%
                      </span>
                    </div>
                    <ProgressBar value={pct} tone={pct >= 100 ? 'ink' : 'navy'} />
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="Nenhuma meta cadastrada"
              description="Defina reserva de emergência, viagem, reforma ou compra de veículo."
              actionLabel="Criar primeira meta"
              onAction={() => onNavigate('metas')}
            />
          )}
        </div>
      </section>
    </div>
  );
};
