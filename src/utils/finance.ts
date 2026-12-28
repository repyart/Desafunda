import {
  AppAlert,
  AppState,
  BillItem,
  DebtItem,
  InstallmentEntry,
  LedgerEntry,
  MonthlyPlan,
} from '../types';
import { currentMonthKey, fmtBRL, fmtDate, monthKeyFromDate, monthLabel, round2, todayISO } from './format';

export interface ExpandedInstallment extends InstallmentEntry {
  compraDescricao: string;
  categoria: string;
  formaPagamento: string;
  responsavel?: string;
}

export interface MonthlyMetrics {
  monthKey: string;
  today: string;
  monthIncomes: AppState['incomes'];
  monthExpenses: AppState['expenses'];
  monthBills: AppState['bills'];
  monthInstallments: ExpandedInstallment[];
  receitasRecebidasMes: number;
  receitasPrevistasMes: number;
  totalReceitasMes: number;
  despesasPagasMes: number;
  despesasPendentesMes: number;
  contasPagasMes: number;
  contasPendentesMes: number;
  contasAtrasadasMes: number;
  parcelasPagasMes: number;
  parcelasPendentesMes: number;
  totalParcelasFuturas: number;
  totalDividasEmAberto: number;
  pagamentosDividasMes: number;
  totalReservadoMetas: number;
  metasAportadasMes: number;
  cumMetasReservadas: number;
  saldoBrutoCaixa: number;
  saldoDisponivel: number;
  plan: MonthlyPlan;
  totalDespesasPlanejadas: number;
  restanteDespesasPlanejadas: number;
  metasPlanejadasRestantes: number;
  quantoPossoGastar: number;
  saldoPrevistoFimMes: number;
  totalSaidasRealizadasMes: number;
  totalComprometidoMes: number;
}

export function getBillEffectiveStatus(bill: BillItem): 'paga' | 'atrasada' | 'pendente' {
  if (bill.status === 'paga') return 'paga';
  if (bill.dataVencimento && bill.dataVencimento < todayISO()) return 'atrasada';
  return 'pendente';
}

export function getDebtEffectiveStatus(debt: DebtItem): 'Quitada' | 'Atrasada' | 'Ativa' | 'Negociada' {
  const remaining = Math.max(0, round2(debt.valorTotal - debt.valorPago));
  if (remaining <= 0) return 'Quitada';
  if (debt.dataVencimento && debt.dataVencimento < todayISO()) return 'Atrasada';
  return debt.status || 'Ativa';
}

export function materializeRecurrencesForMonth(state: AppState, targetMonthKey: string): {
  nextState: AppState;
  changed: boolean;
} {
  let changed = false;
  const deletedSet = new Set(state.deletedIds.map((d) => d.id));
  const incomes = [...state.incomes];
  const bills = [...state.bills];
  const today = todayISO();

  // Receitas recorrentes
  const incomeRoots: Record<string, (typeof incomes)[number]> = {};
  for (const inc of incomes) {
    if (!inc.recorrente || inc.recorrenciaAtiva === false || !inc.recorrenciaRoot) continue;
    const cur = incomeRoots[inc.recorrenciaRoot];
    if (!cur || inc.dataRecebimento < cur.dataRecebimento) {
      incomeRoots[inc.recorrenciaRoot] = inc;
    }
  }

  for (const tpl of Object.values(incomeRoots)) {
    const startKey = monthKeyFromDate(tpl.dataRecebimento);
    if (targetMonthKey <= startKey) continue;
    const syntheticId = `rec_inc_${tpl.recorrenciaRoot}_${targetMonthKey}`;
    if (deletedSet.has(syntheticId)) continue;
    const exists = incomes.some(
      (i) =>
        i.recorrenciaRoot === tpl.recorrenciaRoot &&
        monthKeyFromDate(i.dataRecebimento) === targetMonthKey,
    );
    if (!exists) {
      const day = Number(tpl.dataRecebimento.slice(8, 10)) || 1;
      const [ty, tm] = targetMonthKey.split('-').map(Number);
      const maxD = new Date(ty, tm, 0).getDate();
      const newDate = `${targetMonthKey}-${String(Math.min(day, maxD)).padStart(2, '0')}`;
      incomes.push({
        ...tpl,
        id: syntheticId,
        dataRecebimento: newDate,
        recebida: false, // Rule 1: generated recurring income starts as prevista until confirmed
        updatedAt: new Date().toISOString(),
      });
      changed = true;
    }
  }

  // Contas recorrentes
  const billRoots: Record<string, (typeof bills)[number]> = {};
  for (const b of bills) {
    if (!b.recorrente || b.recorrenciaAtiva === false || !b.recorrenciaRoot) continue;
    const cur = billRoots[b.recorrenciaRoot];
    if (!cur || b.dataVencimento < cur.dataVencimento) {
      billRoots[b.recorrenciaRoot] = b;
    }
  }

  for (const tpl of Object.values(billRoots)) {
    const startKey = monthKeyFromDate(tpl.dataVencimento);
    if (targetMonthKey <= startKey) continue;
    const syntheticId = `rec_bill_${tpl.recorrenciaRoot}_${targetMonthKey}`;
    if (deletedSet.has(syntheticId)) continue;
    const exists = bills.some(
      (b) =>
        b.recorrenciaRoot === tpl.recorrenciaRoot &&
        monthKeyFromDate(b.dataVencimento) === targetMonthKey,
    );
    if (!exists) {
      const day = Number(tpl.dataVencimento.slice(8, 10)) || 1;
      const [ty, tm] = targetMonthKey.split('-').map(Number);
      const maxD = new Date(ty, tm, 0).getDate();
      const newDate = `${targetMonthKey}-${String(Math.min(day, maxD)).padStart(2, '0')}`;
      bills.push({
        ...tpl,
        id: syntheticId,
        dataVencimento: newDate,
        status: 'pendente',
        dataPagamento: '',
        updatedAt: today >= newDate ? new Date().toISOString() : new Date().toISOString(),
      });
      changed = true;
    }
  }

  if (!changed) return { nextState: state, changed: false };
  return { nextState: { ...state, incomes, bills }, changed: true };
}

export function computeMetrics(state: AppState, monthKey: string): MonthlyMetrics {
  const today = todayISO();

  const monthIncomes = state.incomes.filter((i) => monthKeyFromDate(i.dataRecebimento) === monthKey);
  const receitasRecebidasMes = round2(
    monthIncomes.filter((i) => i.recebida).reduce((s, i) => s + Number(i.valor), 0),
  );
  const receitasPrevistasMes = round2(
    monthIncomes.filter((i) => !i.recebida).reduce((s, i) => s + Number(i.valor), 0),
  );
  const totalReceitasMes = round2(receitasRecebidasMes + receitasPrevistasMes);

  const monthExpenses = state.expenses.filter((e) => monthKeyFromDate(e.data) === monthKey);
  const despesasPagasMes = round2(
    monthExpenses.filter((e) => e.pago !== false).reduce((s, e) => s + Number(e.valor), 0),
  );
  const despesasPendentesMes = round2(
    monthExpenses.filter((e) => e.pago === false).reduce((s, e) => s + Number(e.valor), 0),
  );

  const monthBills = state.bills.filter((b) => monthKeyFromDate(b.dataVencimento) === monthKey);
  const contasPagasMes = round2(
    monthBills
      .filter((b) => getBillEffectiveStatus(b) === 'paga')
      .reduce((s, b) => s + Number(b.valor), 0),
  );
  const contasPendentesMes = round2(
    monthBills
      .filter((b) => getBillEffectiveStatus(b) !== 'paga')
      .reduce((s, b) => s + Number(b.valor), 0),
  );
  const contasAtrasadasMes = round2(
    monthBills
      .filter((b) => getBillEffectiveStatus(b) === 'atrasada')
      .reduce((s, b) => s + Number(b.valor), 0),
  );

  const allInstallments: ExpandedInstallment[] = state.installmentPurchases.flatMap((p) =>
    (p.parcelas || []).map((inst) => ({
      ...inst,
      compraDescricao: p.descricao,
      categoria: p.categoria,
      formaPagamento: p.formaPagamento,
      responsavel: p.responsavel,
    })),
  );

  const monthInstallments = allInstallments.filter(
    (inst) => monthKeyFromDate(inst.dataVencimento) === monthKey,
  );
  const parcelasPagasMes = round2(
    monthInstallments
      .filter((inst) => inst.status === 'paga')
      .reduce((s, inst) => s + Number(inst.valor), 0),
  );
  const parcelasPendentesMes = round2(
    monthInstallments
      .filter((inst) => inst.status !== 'paga')
      .reduce((s, inst) => s + Number(inst.valor), 0),
  );
  const totalParcelasFuturas = round2(
    allInstallments
      .filter((inst) => inst.status !== 'paga')
      .reduce((s, inst) => s + Number(inst.valor), 0),
  );

  const totalDividasEmAberto = round2(
    state.debts.reduce((s, d) => s + Math.max(0, round2(d.valorTotal - d.valorPago)), 0),
  );
  const pagamentosDividasMes = round2(
    state.debts
      .flatMap((d) => d.pagamentos || [])
      .filter((p) => monthKeyFromDate(p.data) === monthKey)
      .reduce((s, p) => s + Number(p.valor), 0),
  );

  const totalReservadoMetas = round2(
    state.goals.reduce((s, g) => s + Number(g.valorGuardado || 0), 0),
  );
  const metasAportadasMes = round2(
    state.goals
      .flatMap((g) => g.contribuicoes || [])
      .filter((c) => monthKeyFromDate(c.data) === monthKey)
      .reduce((s, c) => s + Number(c.valor), 0),
  );

  // Saldo acumulado real até o mês selecionado (regras 1–10)
  const cumRecebido = round2(
    state.incomes
      .filter((i) => i.recebida && monthKeyFromDate(i.dataRecebimento) <= monthKey)
      .reduce((s, i) => s + Number(i.valor), 0),
  );
  const cumDespesasPagas = round2(
    state.expenses
      .filter((e) => e.pago !== false && monthKeyFromDate(e.data) <= monthKey)
      .reduce((s, e) => s + Number(e.valor), 0),
  );
  const cumContasPagas = round2(
    state.bills
      .filter((b) => b.status === 'paga' && monthKeyFromDate(b.dataVencimento) <= monthKey)
      .reduce((s, b) => s + Number(b.valor), 0),
  );
  const cumParcelasPagas = round2(
    allInstallments
      .filter((inst) => inst.status === 'paga' && monthKeyFromDate(inst.dataVencimento) <= monthKey)
      .reduce((s, inst) => s + Number(inst.valor), 0),
  );
  const cumDividasPagas = round2(
    state.debts
      .flatMap((d) => d.pagamentos || [])
      .filter((p) => monthKeyFromDate(p.data) <= monthKey)
      .reduce((s, p) => s + Number(p.valor), 0),
  );
  const cumMetasReservadas = round2(
    state.goals.reduce((s, g) => {
      if (g.contribuicoes && g.contribuicoes.length > 0) {
        return (
          s +
          g.contribuicoes
            .filter((c) => monthKeyFromDate(c.data) <= monthKey)
            .reduce((acc, c) => acc + Number(c.valor), 0)
        );
      }
      return s + Number(g.valorGuardado || 0);
    }, 0),
  );

  const saldoBrutoCaixa = round2(
    cumRecebido - cumDespesasPagas - cumContasPagas - cumParcelasPagas - cumDividasPagas,
  );
  const saldoDisponivel = round2(saldoBrutoCaixa - cumMetasReservadas);

  const plan: MonthlyPlan = state.monthlyPlans[monthKey] || {
    categorias: {},
    metasPlanejadas: 0,
    observacoes: '',
  };
  const totalDespesasPlanejadas = round2(
    Object.values(plan.categorias || {}).reduce((s, v) => s + Number(v || 0), 0),
  );
  const restanteDespesasPlanejadas = Math.max(
    0,
    round2(totalDespesasPlanejadas - despesasPagasMes - despesasPendentesMes),
  );
  const metasPlanejadasRestantes = Math.max(
    0,
    round2(Number(plan.metasPlanejadas || 0) - metasAportadasMes),
  );

  // "Quanto posso gastar agora?" — nunca inclui receitas previstas
  const quantoPossoGastar = round2(
    saldoDisponivel -
      contasPendentesMes -
      despesasPendentesMes -
      parcelasPendentesMes -
      restanteDespesasPlanejadas -
      metasPlanejadasRestantes,
  );

  const saldoPrevistoFimMes = round2(
    saldoDisponivel +
      receitasPrevistasMes -
      contasPendentesMes -
      despesasPendentesMes -
      parcelasPendentesMes -
      restanteDespesasPlanejadas -
      metasPlanejadasRestantes,
  );

  const totalSaidasRealizadasMes = round2(
    despesasPagasMes + contasPagasMes + parcelasPagasMes + pagamentosDividasMes,
  );
  const totalComprometidoMes = round2(
    totalSaidasRealizadasMes + contasPendentesMes + despesasPendentesMes + parcelasPendentesMes,
  );

  return {
    monthKey,
    today,
    monthIncomes,
    monthExpenses,
    monthBills,
    monthInstallments,
    receitasRecebidasMes,
    receitasPrevistasMes,
    totalReceitasMes,
    despesasPagasMes,
    despesasPendentesMes,
    contasPagasMes,
    contasPendentesMes,
    contasAtrasadasMes,
    parcelasPagasMes,
    parcelasPendentesMes,
    totalParcelasFuturas,
    totalDividasEmAberto,
    pagamentosDividasMes,
    totalReservadoMetas,
    metasAportadasMes,
    cumMetasReservadas,
    saldoBrutoCaixa,
    saldoDisponivel,
    plan,
    totalDespesasPlanejadas,
    restanteDespesasPlanejadas,
    metasPlanejadasRestantes,
    quantoPossoGastar,
    saldoPrevistoFimMes,
    totalSaidasRealizadasMes,
    totalComprometidoMes,
  };
}

export function buildCategoryTotals(metrics: MonthlyMetrics): Array<{ category: string; total: number }> {
  const map: Record<string, number> = {};
  for (const e of metrics.monthExpenses) {
    map[e.categoria] = round2((map[e.categoria] || 0) + Number(e.valor));
  }
  for (const b of metrics.monthBills) {
    map[b.categoria] = round2((map[b.categoria] || 0) + Number(b.valor));
  }
  for (const inst of metrics.monthInstallments) {
    map[inst.categoria] = round2((map[inst.categoria] || 0) + Number(inst.valor));
  }
  return Object.entries(map)
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
}

export function buildHistoryLedger(state: AppState): LedgerEntry[] {
  const items: LedgerEntry[] = [];

  for (const i of state.incomes) {
    items.push({
      id: i.id,
      kind: 'receita',
      data: i.dataRecebimento,
      descricao: i.descricao,
      categoria: i.categoria,
      pagamento: 'Recebimento',
      responsavel: i.responsavel,
      status: i.recebida ? 'Recebida' : 'Prevista',
      valor: Number(i.valor),
      sinal: '+',
    });
  }

  for (const e of state.expenses) {
    items.push({
      id: e.id,
      kind: 'despesa',
      data: e.data,
      descricao: e.descricao,
      categoria: e.categoria,
      pagamento: e.formaPagamento,
      responsavel: e.responsavel,
      status: e.pago !== false ? 'Paga' : 'Pendente',
      valor: Number(e.valor),
      sinal: '-',
    });
  }

  for (const b of state.bills) {
    const st = getBillEffectiveStatus(b);
    items.push({
      id: b.id,
      kind: 'conta',
      data: b.dataVencimento,
      descricao: b.nome,
      categoria: b.categoria,
      pagamento: 'Conta a pagar',
      responsavel: b.responsavel,
      status: st === 'paga' ? 'Paga' : st === 'atrasada' ? 'Atrasada' : 'Pendente',
      valor: Number(b.valor),
      sinal: '-',
    });
  }

  for (const p of state.installmentPurchases) {
    for (const inst of p.parcelas || []) {
      items.push({
        id: inst.id,
        parentId: p.id,
        kind: 'parcela',
        data: inst.dataVencimento,
        descricao: `${p.descricao} (${inst.numero}/${inst.total})`,
        categoria: p.categoria,
        pagamento: p.formaPagamento,
        responsavel: p.responsavel,
        status: inst.status === 'paga' ? 'Paga' : 'Pendente',
        valor: Number(inst.valor),
        sinal: '-',
      });
    }
  }

  for (const d of state.debts) {
    for (const pg of d.pagamentos || []) {
      items.push({
        id: pg.id,
        parentId: d.id,
        kind: 'divida',
        data: pg.data,
        descricao: `Pagamento — ${d.nomeCredor}`,
        categoria: 'Dívidas e financiamentos',
        pagamento: 'Amortização',
        responsavel: pg.responsavel,
        status: 'Paga',
        valor: Number(pg.valor),
        sinal: '-',
      });
    }
  }

  return items.sort((a, b) => b.data.localeCompare(a.data));
}

export function getAlerts(state: AppState): AppAlert[] {
  const today = todayISO();
  const limitDate = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();

  const alerts: AppAlert[] = [];

  for (const b of state.bills) {
    const st = getBillEffectiveStatus(b);
    if (st === 'atrasada') {
      alerts.push({
        id: `bill_late_${b.id}`,
        level: 'critical',
        title: `Conta atrasada: ${b.nome}`,
        detail: `Venceu em ${fmtDate(b.dataVencimento)} · ${fmtBRL(b.valor)}`,
        route: 'contas',
      });
    } else if (st === 'pendente' && b.dataVencimento <= limitDate) {
      alerts.push({
        id: `bill_due_${b.id}`,
        level: 'normal',
        title: `Conta próxima do vencimento: ${b.nome}`,
        detail: `Vence em ${fmtDate(b.dataVencimento)} · ${fmtBRL(b.valor)}`,
        route: 'contas',
      });
    }
  }

  for (const p of state.installmentPurchases) {
    for (const inst of p.parcelas || []) {
      if (inst.status !== 'paga' && inst.dataVencimento <= limitDate) {
        alerts.push({
          id: `inst_due_${inst.id}`,
          level: inst.dataVencimento < today ? 'critical' : 'normal',
          title: `Parcela ${inst.numero}/${inst.total}: ${p.descricao}`,
          detail: `Vencimento ${fmtDate(inst.dataVencimento)} · ${fmtBRL(inst.valor)}`,
          route: 'parceladas',
        });
      }
    }
  }

  const mKey = currentMonthKey();
  const m = computeMetrics(state, mKey);
  if (
    m.totalDespesasPlanejadas > 0 &&
    m.despesasPagasMes + m.despesasPendentesMes > m.totalDespesasPlanejadas
  ) {
    const over = round2(m.despesasPagasMes + m.despesasPendentesMes - m.totalDespesasPlanejadas);
    alerts.push({
      id: `budget_over_${mKey}`,
      level: 'critical',
      title: 'Orçamento mensal ultrapassado',
      detail: `Despesas variáveis excederam o planejado em ${fmtBRL(over)}`,
      route: 'planejamento',
    });
  }

  if (m.metasPlanejadasRestantes > 0) {
    alerts.push({
      id: `goal_plan_${mKey}`,
      level: 'normal',
      title: 'Contribuição planejada para metas',
      detail: `Restam ${fmtBRL(m.metasPlanejadasRestantes)} previstos em ${monthLabel(mKey)}`,
      route: 'metas',
    });
  }

  if (new Date().getDate() >= 25) {
    alerts.push({
      id: `closing_${mKey}`,
      level: 'normal',
      title: 'Fechamento mensal se aproximando',
      detail: `Revise contas pendentes e renda prevista de ${monthLabel(mKey)}`,
      route: 'planejamento',
    });
  }

  return alerts;
}
