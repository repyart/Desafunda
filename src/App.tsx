import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Bell,
  CalendarClock,
  CheckSquare,
  Clock,
  LayoutGrid,
  ListChecks,
  Menu,
  Plus,
  Settings,
  Shield,
  Target,
  X,
} from 'lucide-react';
import {
  AppState,
  BillItem,
  DebtItem,
  ExpenseItem,
  GoalItem,
  IncomeItem,
  InstallmentPurchase,
  LedgerEntry,
  PaymentMethod,
  RouteId,
} from './types';
import {
  MONTHS_PT,
  addMonthsISO,
  defaultDateInMonth,
  downloadTextFile,
  fmtDate,
  round2,
  toMonthKey,
  todayISO,
} from './utils/format';
import { uid } from './utils/format';
import { createInitialState, loadAppState, mergeStates, migrateState, saveAppState } from './utils/storage';
import {
  buildHistoryLedger,
  getAlerts,
  materializeRecurrencesForMonth,
} from './utils/finance';
import {
  BrandLogo,
  ConfirmModal,
  ToastContainer,
  btnPrimaryCls,
} from './components/UI';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { UserAvatar } from './components/UserAvatar';
import {
  BillModal,
  CategoriesModal,
  DebtModal,
  DebtPaymentModal,
  ExpenseModal,
  GoalContributionModal,
  GoalModal,
  IncomeModal,
  InstallmentModal,
  QuickActionModal,
} from './components/EntityModals';
import { DashboardView } from './views/DashboardView';
import { ContasView, DespesasView, ReceitasView } from './views/TransactionsViews';
import { DividasView, MetasView, ParceladasView } from './views/CommitmentsViews';
import {
  ConfiguracoesView,
  HistoricoView,
  PlanejamentoView,
  RelatoriosView,
} from './views/PlanningAnalyticsViews';

const NAV_ITEMS: Array<{
  id: RouteId;
  label: string;
  short: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Início / Dashboard', short: 'Início', icon: LayoutGrid },
  { id: 'receitas', label: 'Renda', short: 'Renda', icon: ArrowUpRight },
  { id: 'despesas', label: 'Despesas', short: 'Despesas', icon: ArrowDownLeft },
  { id: 'contas', label: 'Contas a pagar', short: 'Contas', icon: CalendarClock },
  { id: 'parceladas', label: 'Compras parceladas', short: 'Parcelas', icon: ListChecks },
  { id: 'metas', label: 'Metas financeiras', short: 'Metas', icon: Target },
  { id: 'planejamento', label: 'Planejamento mensal', short: 'Plano', icon: CheckSquare },
  { id: 'dividas', label: 'Dívidas e financiamentos', short: 'Dívidas', icon: Shield },
  { id: 'historico', label: 'Histórico financeiro', short: 'Histórico', icon: Clock },
  { id: 'relatorios', label: 'Relatórios', short: 'Relatórios', icon: BarChart3 },
  { id: 'configuracoes', label: 'Configurações', short: 'Ajustes', icon: Settings },
];

export default function App() {
  const [state, setState] = useState<AppState>(() => createInitialState());
  const [hydrated, setHydrated] = useState(false);
  const [route, setRoute] = useState<RouteId>('dashboard');
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [toasts, setToasts] = useState<Array<{ id: number; text: string }>>([]);
  const toastSeq = useRef(0);

  // Modal states
  const [quickOpen, setQuickOpen] = useState(false);
  const [incomeModal, setIncomeModal] = useState<{ open: boolean; item: IncomeItem | null }>({
    open: false,
    item: null,
  });
  const [expenseModal, setExpenseModal] = useState<{ open: boolean; item: ExpenseItem | null }>({
    open: false,
    item: null,
  });
  const [billModal, setBillModal] = useState<{ open: boolean; item: BillItem | null }>({
    open: false,
    item: null,
  });
  const [installmentModal, setInstallmentModal] = useState<{
    open: boolean;
    item: InstallmentPurchase | null;
  }>({ open: false, item: null });
  const [goalModal, setGoalModal] = useState<{ open: boolean; item: GoalItem | null }>({
    open: false,
    item: null,
  });
  const [goalContribModal, setGoalContribModal] = useState<{
    open: boolean;
    goal: GoalItem | null;
  }>({ open: false, goal: null });
  const [debtModal, setDebtModal] = useState<{ open: boolean; item: DebtItem | null }>({
    open: false,
    item: null,
  });
  const [debtPaymentModal, setDebtPaymentModal] = useState<{
    open: boolean;
    debt: DebtItem | null;
  }>({ open: false, debt: null });
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    action: () => void;
  }>({
    open: false,
    title: '',
    message: '',
    action: () => {},
  });

  const notify = (text: string) => {
    const id = ++toastSeq.current;
    setToasts((prev) => [...prev, { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  // Load persisted state from IndexedDB / localStorage on mount
  useEffect(() => {
    let active = true;
    loadAppState().then((loaded) => {
      if (!active) return;
      const mKey = toMonthKey(new Date().getFullYear(), new Date().getMonth() + 1);
      const { nextState } = materializeRecurrencesForMonth(loaded, mKey);
      setState(nextState);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist changes automatically once hydrated
  useEffect(() => {
    if (!hydrated) return;
    void saveAppState(state);
  }, [state, hydrated]);

  // Materialize recurrences for selected month without duplicates
  const monthKey = toMonthKey(year, month);
  useEffect(() => {
    if (!hydrated) return;
    setState((prev) => {
      const { nextState, changed } = materializeRecurrencesForMonth(prev, monthKey);
      return changed ? nextState : prev;
    });
  }, [monthKey, hydrated]);

  // Optional browser notification once on load if granted
  useEffect(() => {
    if (!hydrated || !state.profile.notificacoesAtivas) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    if (window.sessionStorage.getItem('desafunda_notified')) return;
    const critical = getAlerts(state).filter((a) => a.level === 'critical');
    if (critical.length > 0) {
      new Notification('DESAFUNDA — Lembretes financeiros', {
        body: `${critical.length} alerta(s) importante(s): ${critical[0].title}`,
        icon: `${import.meta.env.BASE_URL}pwa-192x192.png`,
      });
      window.sessionStorage.setItem('desafunda_notified', '1');
    }
  }, [hydrated, state]);

  const alerts = useMemo(() => getAlerts(state), [state]);
  const activeNav = NAV_ITEMS.find((n) => n.id === route) || NAV_ITEMS[0];

  const baseYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 9 }, (_, i) => baseYear - 3 + i);

  const addTombstone = (prev: AppState, id: string) => [
    ...prev.deletedIds.slice(-799),
    { id, deletedAt: new Date().toISOString() },
  ];

  const askConfirm = (
    title: string,
    message: string,
    action: () => void,
    confirmLabel = 'Excluir',
  ) => {
    setConfirmState({ open: true, title, message, confirmLabel, action });
  };

  /* -------------------- CRUD HANDLERS -------------------- */
  const handleSaveIncome = (
    payload: Omit<IncomeItem, 'id' | 'updatedAt' | 'recorrenciaRoot'>,
    existingId?: string,
  ) => {
    const now = new Date().toISOString();
    setState((prev) => {
      if (existingId) {
        return {
          ...prev,
          incomes: prev.incomes.map((i) =>
            i.id === existingId
              ? {
                  ...i,
                  ...payload,
                  recorrenciaRoot: payload.recorrente ? i.recorrenciaRoot || existingId : null,
                  updatedAt: now,
                }
              : i,
          ),
        };
      }
      const newId = uid('inc');
      return {
        ...prev,
        incomes: [
          ...prev.incomes,
          {
            ...payload,
            id: newId,
            recorrenciaRoot: payload.recorrente ? newId : null,
            criadoPor: prev.profile.nome,
            updatedAt: now,
          },
        ],
      };
    });
    setIncomeModal({ open: false, item: null });
    notify('Renda salva com sucesso.');
  };

  const handleToggleIncomeReceived = (id: string) => {
    setState((prev) => ({
      ...prev,
      incomes: prev.incomes.map((i) =>
        i.id === id ? { ...i, recebida: !i.recebida, updatedAt: new Date().toISOString() } : i,
      ),
    }));
  };

  const handleDeleteIncome = (id: string) => {
    askConfirm('Excluir renda', 'Deseja excluir permanentemente esta renda?', () => {
      setState((prev) => ({
        ...prev,
        incomes: prev.incomes.filter((i) => i.id !== id),
        deletedIds: addTombstone(prev, id),
      }));
      setConfirmState((c) => ({ ...c, open: false }));
      notify('Renda excluída.');
    });
  };

  const handleSaveExpense = (
    payload: Omit<ExpenseItem, 'id' | 'updatedAt'>,
    existingId?: string,
  ) => {
    const now = new Date().toISOString();
    setState((prev) => {
      if (existingId) {
        return {
          ...prev,
          expenses: prev.expenses.map((e) =>
            e.id === existingId ? { ...e, ...payload, updatedAt: now } : e,
          ),
        };
      }
      return {
        ...prev,
        expenses: [
          ...prev.expenses,
          {
            ...payload,
            id: uid('exp'),
            criadoPor: prev.profile.nome,
            updatedAt: now,
          },
        ],
      };
    });
    setExpenseModal({ open: false, item: null });
    notify('Despesa salva com sucesso.');
  };

  const handleToggleExpensePaid = (id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) =>
        e.id === id ? { ...e, pago: e.pago === false, updatedAt: new Date().toISOString() } : e,
      ),
    }));
  };

  const handleDeleteExpense = (id: string) => {
    askConfirm('Excluir despesa', 'Deseja excluir permanentemente esta despesa?', () => {
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== id),
        deletedIds: addTombstone(prev, id),
      }));
      setConfirmState((c) => ({ ...c, open: false }));
      notify('Despesa excluída.');
    });
  };

  const handleSaveBill = (
    payload: Pick<
      BillItem,
      'nome' | 'valor' | 'dataVencimento' | 'categoria' | 'recorrente' | 'observacoes'
    >,
    existingId?: string,
  ) => {
    const now = new Date().toISOString();
    setState((prev) => {
      if (existingId) {
        return {
          ...prev,
          bills: prev.bills.map((b) =>
            b.id === existingId
              ? {
                  ...b,
                  ...payload,
                  recorrenciaRoot: payload.recorrente ? b.recorrenciaRoot || existingId : null,
                  recorrenciaAtiva: payload.recorrente,
                  updatedAt: now,
                }
              : b,
          ),
        };
      }
      const newId = uid('bill');
      return {
        ...prev,
        bills: [
          ...prev.bills,
          {
            ...payload,
            id: newId,
            status: 'pendente',
            dataPagamento: '',
            recorrenciaRoot: payload.recorrente ? newId : null,
            recorrenciaAtiva: payload.recorrente,
            criadoPor: prev.profile.nome,
            updatedAt: now,
          },
        ],
      };
    });
    setBillModal({ open: false, item: null });
    notify('Conta salva com sucesso.');
  };

  const handleMarkBillPaid = (id: string) => {
    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((b) =>
        b.id === id
          ? { ...b, status: 'paga', dataPagamento: todayISO(), updatedAt: new Date().toISOString() }
          : b,
      ),
    }));
    notify('Conta marcada como paga.');
  };

  const handleReopenBill = (id: string) => {
    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((b) =>
        b.id === id
          ? { ...b, status: 'pendente', dataPagamento: '', updatedAt: new Date().toISOString() }
          : b,
      ),
    }));
  };

  const handleToggleBillRecurrence = (id: string) => {
    setState((prev) => {
      const target = prev.bills.find((b) => b.id === id);
      if (!target) return prev;
      const nextActive = target.recorrenciaAtiva === false;
      return {
        ...prev,
        bills: prev.bills.map((b) =>
          b.id === id || (target.recorrenciaRoot && b.recorrenciaRoot === target.recorrenciaRoot)
            ? { ...b, recorrenciaAtiva: nextActive, updatedAt: new Date().toISOString() }
            : b,
        ),
      };
    });
    notify('Recorrência atualizada.');
  };

  const handleDeleteBill = (id: string) => {
    askConfirm('Excluir conta', 'Deseja excluir esta conta a pagar?', () => {
      setState((prev) => ({
        ...prev,
        bills: prev.bills.filter((b) => b.id !== id),
        deletedIds: addTombstone(prev, id),
      }));
      setConfirmState((c) => ({ ...c, open: false }));
      notify('Conta excluída.');
    });
  };

  const handleSaveInstallment = (
    payload: {
      descricao: string;
      valorTotal: number;
      qtdParcelas: number;
      valorParcela: number;
      dataCompra: string;
      primeiraParcelaData: string;
      categoria: string;
      formaPagamento: PaymentMethod;
      observacoes: string;
    },
    existingId?: string,
  ) => {
    setState((prev) => {
      const purchaseId = existingId || uid('inst');
      const existing = existingId
        ? prev.installmentPurchases.find((p) => p.id === existingId)
        : undefined;
      const baseParcela =
        payload.valorParcela > 0
          ? payload.valorParcela
          : round2(payload.valorTotal / payload.qtdParcelas);

      const parcelas = [];
      let acumulado = 0;
      for (let i = 1; i <= payload.qtdParcelas; i++) {
        let v = baseParcela;
        if (
          i === payload.qtdParcelas &&
          Math.abs(round2(baseParcela * payload.qtdParcelas) - payload.valorTotal) < 2
        ) {
          v = round2(payload.valorTotal - acumulado);
        }
        acumulado = round2(acumulado + v);
        const old = existing?.parcelas?.find((x) => x.numero === i);
        parcelas.push({
          id: old?.id || uid('parc'),
          compraId: purchaseId,
          numero: i,
          total: payload.qtdParcelas,
          valor: Math.max(0.01, v),
          dataVencimento: addMonthsISO(payload.primeiraParcelaData, i - 1),
          status: old?.status || ('pendente' as const),
          dataPagamento: old?.dataPagamento || '',
        });
      }

      const nextObj: InstallmentPurchase = {
        id: purchaseId,
        ...payload,
        valorParcela: baseParcela,
        parcelas,
        criadoPor: existing?.criadoPor || prev.profile.nome,
        updatedAt: new Date().toISOString(),
      };

      return {
        ...prev,
        installmentPurchases: existing
          ? prev.installmentPurchases.map((p) => (p.id === purchaseId ? nextObj : p))
          : [...prev.installmentPurchases, nextObj],
      };
    });
    setInstallmentModal({ open: false, item: null });
    notify('Compra parcelada salva.');
  };

  const handleToggleInstallmentPaid = (compraId: string, parcelaId: string) => {
    setState((prev) => ({
      ...prev,
      installmentPurchases: prev.installmentPurchases.map((p) => {
        if (p.id !== compraId) return p;
        return {
          ...p,
          updatedAt: new Date().toISOString(),
          parcelas: p.parcelas.map((inst) =>
            inst.id === parcelaId
              ? {
                  ...inst,
                  status: inst.status === 'paga' ? 'pendente' : 'paga',
                  dataPagamento: inst.status === 'paga' ? '' : todayISO(),
                }
              : inst,
          ),
        };
      }),
    }));
  };

  const handleDeleteInstallment = (id: string) => {
    askConfirm(
      'Excluir compra parcelada',
      'Deseja excluir esta compra e todas as suas parcelas?',
      () => {
        setState((prev) => ({
          ...prev,
          installmentPurchases: prev.installmentPurchases.filter((p) => p.id !== id),
          deletedIds: addTombstone(prev, id),
        }));
        setConfirmState((c) => ({ ...c, open: false }));
        notify('Compra parcelada excluída.');
      },
    );
  };

  const handleSaveGoal = (
    payload: {
      nome: string;
      valorDesejado: number;
      valorGuardadoInicial: number;
      dataLimite: string;
      observacoes: string;
    },
    existingId?: string,
  ) => {
    const now = new Date().toISOString();
    setState((prev) => {
      if (existingId) {
        return {
          ...prev,
          goals: prev.goals.map((g) =>
            g.id === existingId
              ? {
                  ...g,
                  nome: payload.nome,
                  valorDesejado: payload.valorDesejado,
                  dataLimite: payload.dataLimite,
                  observacoes: payload.observacoes,
                  updatedAt: now,
                }
              : g,
          ),
        };
      }
      const contribs =
        payload.valorGuardadoInicial > 0
          ? [
              {
                id: uid('gc'),
                valor: payload.valorGuardadoInicial,
                data: todayISO(),
                responsavel: prev.profile.nome,
                observacao: 'Saldo inicial',
              },
            ]
          : [];
      return {
        ...prev,
        goals: [
          ...prev.goals,
          {
            id: uid('goal'),
            nome: payload.nome,
            valorDesejado: payload.valorDesejado,
            valorGuardado: payload.valorGuardadoInicial,
            dataLimite: payload.dataLimite,
            observacoes: payload.observacoes,
            contribuicoes: contribs,
            criadoPor: prev.profile.nome,
            updatedAt: now,
          },
        ],
      };
    });
    setGoalModal({ open: false, item: null });
    notify('Meta financeira salva.');
  };

  const handleAddGoalContribution = (
    goalId: string,
    valor: number,
    data: string,
    observacao: string,
  ) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              valorGuardado: round2(Number(g.valorGuardado || 0) + valor),
              contribuicoes: [
                ...(g.contribuicoes || []),
                {
                  id: uid('gc'),
                  valor,
                  data,
                  responsavel: prev.profile.nome,
                  observacao,
                },
              ],
              updatedAt: new Date().toISOString(),
            }
          : g,
      ),
    }));
    setGoalContribModal({ open: false, goal: null });
    notify('Valor reservado na meta.');
  };

  const handleDeleteGoal = (id: string) => {
    askConfirm('Excluir meta', 'Deseja excluir esta meta financeira?', () => {
      setState((prev) => ({
        ...prev,
        goals: prev.goals.filter((g) => g.id !== id),
        deletedIds: addTombstone(prev, id),
      }));
      setConfirmState((c) => ({ ...c, open: false }));
      notify('Meta excluída.');
    });
  };

  const handleSaveDebt = (
    payload: Omit<DebtItem, 'id' | 'updatedAt' | 'pagamentos'>,
    existingId?: string,
  ) => {
    const now = new Date().toISOString();
    setState((prev) => {
      if (existingId) {
        return {
          ...prev,
          debts: prev.debts.map((d) =>
            d.id === existingId ? { ...d, ...payload, updatedAt: now } : d,
          ),
        };
      }
      return {
        ...prev,
        debts: [
          ...prev.debts,
          {
            ...payload,
            id: uid('debt'),
            pagamentos: [],
            criadoPor: prev.profile.nome,
            updatedAt: now,
          },
        ],
      };
    });
    setDebtModal({ open: false, item: null });
    notify('Dívida salva com sucesso.');
  };

  const handleAddDebtPayment = (
    debtId: string,
    valor: number,
    data: string,
    observacao: string,
  ) => {
    setState((prev) => ({
      ...prev,
      debts: prev.debts.map((d) => {
        if (d.id !== debtId) return d;
        const novoPago = Math.min(d.valorTotal, round2(Number(d.valorPago || 0) + valor));
        const quitada = novoPago >= d.valorTotal;
        return {
          ...d,
          valorPago: novoPago,
          status: quitada ? 'Quitada' : d.status,
          dataVencimento: !quitada && d.dataVencimento ? addMonthsISO(d.dataVencimento, 1) : d.dataVencimento,
          pagamentos: [
            ...(d.pagamentos || []),
            {
              id: uid('dp'),
              valor,
              data,
              responsavel: prev.profile.nome,
              observacao,
            },
          ],
          updatedAt: new Date().toISOString(),
        };
      }),
    }));
    setDebtPaymentModal({ open: false, debt: null });
    notify('Pagamento registrado.');
  };

  const handleDeleteDebt = (id: string) => {
    askConfirm('Excluir dívida', 'Deseja excluir este registro de dívida?', () => {
      setState((prev) => ({
        ...prev,
        debts: prev.debts.filter((d) => d.id !== id),
        deletedIds: addTombstone(prev, id),
      }));
      setConfirmState((c) => ({ ...c, open: false }));
      notify('Dívida excluída.');
    });
  };

  const handleUpdatePlanCategory = (mKey: string, category: string, value: number) => {
    setState((prev) => {
      const existing = prev.monthlyPlans[mKey] || {
        categorias: {},
        metasPlanejadas: 0,
        observacoes: '',
      };
      return {
        ...prev,
        monthlyPlans: {
          ...prev.monthlyPlans,
          [mKey]: {
            ...existing,
            categorias: { ...existing.categorias, [category]: value },
          },
        },
      };
    });
  };

  const handleUpdatePlanGoal = (mKey: string, value: number) => {
    setState((prev) => {
      const existing = prev.monthlyPlans[mKey] || {
        categorias: {},
        metasPlanejadas: 0,
        observacoes: '',
      };
      return {
        ...prev,
        monthlyPlans: {
          ...prev.monthlyPlans,
          [mKey]: { ...existing, metasPlanejadas: value },
        },
      };
    });
  };

  const handleAddCategory = (name: string) => {
    if (state.categories.includes(name)) return notify('Essa categoria já existe.');
    setState((prev) => ({ ...prev, categories: [...prev.categories, name] }));
    notify('Categoria adicionada.');
  };

  const handleRenameCategory = (oldName: string, newName: string) => {
    if (state.categories.includes(newName)) return notify('Já existe uma categoria com esse nome.');
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c === oldName ? newName : c)),
      expenses: prev.expenses.map((e) => (e.categoria === oldName ? { ...e, categoria: newName } : e)),
      bills: prev.bills.map((b) => (b.categoria === oldName ? { ...b, categoria: newName } : b)),
      installmentPurchases: prev.installmentPurchases.map((p) =>
        p.categoria === oldName ? { ...p, categoria: newName } : p,
      ),
    }));
    notify('Categoria renomeada.');
  };

  const handleDeleteCategory = (name: string) => {
    if (state.categories.length <= 1) return notify('Mantenha pelo menos uma categoria.');
    setState((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c !== name),
    }));
    notify('Categoria removida.');
  };

  /* -------------------- HISTORY ACTIONS -------------------- */
  const handleEditLedgerEntry = (entry: LedgerEntry) => {
    if (entry.kind === 'receita') {
      const item = state.incomes.find((i) => i.id === entry.id) || null;
      if (item) setIncomeModal({ open: true, item });
    } else if (entry.kind === 'despesa') {
      const item = state.expenses.find((e) => e.id === entry.id) || null;
      if (item) setExpenseModal({ open: true, item });
    } else if (entry.kind === 'conta') {
      const item = state.bills.find((b) => b.id === entry.id) || null;
      if (item) setBillModal({ open: true, item });
    } else if (entry.kind === 'parcela' && entry.parentId) {
      handleToggleInstallmentPaid(entry.parentId, entry.id);
    }
  };

  const handleDeleteLedgerEntry = (entry: LedgerEntry) => {
    if (entry.kind === 'receita') handleDeleteIncome(entry.id);
    else if (entry.kind === 'despesa') handleDeleteExpense(entry.id);
    else if (entry.kind === 'conta') handleDeleteBill(entry.id);
  };

  /* -------------------- SETTINGS / SYNC / BACKUP -------------------- */
  const handleSaveProfile = (nome: string, usuario: string, fotoUrl: string) => {
    const cleanUser = usuario.trim().replace(/^@+/, '').toLowerCase();
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        nome: nome.trim() || 'Meu perfil',
        usuario: cleanUser,
        fotoUrl: fotoUrl || '',
        onboarded: true,
      },
    }));
    notify('Perfil atualizado com sucesso.');
  };

  const handleRequestNotifications = () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return notify('Este navegador não oferece suporte a notificações do sistema.');
    }
    Notification.requestPermission().then((perm) => {
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, notificacoesAtivas: perm === 'granted' },
      }));
      notify(
        perm === 'granted'
          ? 'Notificações ativadas neste dispositivo.'
          : 'Permissão recusada. Os alertas continuarão visíveis dentro do aplicativo.',
      );
    });
  };

  const handleExportSync = () => {
    downloadTextFile(
      `desafunda-sync-${todayISO()}.json`,
      JSON.stringify(state),
      'application/json',
    );
    notify('Pacote de sincronização gerado.');
  };

  const handleMergeImport = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const remote = JSON.parse(String(reader.result));
        setState((prev) => mergeStates(prev, remote));
        notify('Dados mesclados com sucesso.');
      } catch {
        notify('Arquivo inválido para sincronização.');
      }
    };
    reader.readAsText(file);
  };

  const handleExportBackup = () => {
    downloadTextFile(
      `desafunda-backup-${todayISO()}.json`,
      JSON.stringify(state, null, 2),
      'application/json',
    );
    notify('Backup exportado.');
  };

  const handleRestoreBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = migrateState(JSON.parse(String(reader.result)));
        askConfirm(
          'Restaurar backup',
          'Restaurar este backup substituirá todos os dados atuais neste dispositivo. Deseja continuar?',
          () => {
            setState(parsed);
            setConfirmState((c) => ({ ...c, open: false }));
            notify('Backup restaurado com sucesso.');
          },
          'Restaurar',
        );
      } catch {
        notify('Arquivo de backup inválido.');
      }
    };
    reader.readAsText(file);
  };

  const handleExportCSV = () => {
    const rows = [
      ['Data', 'Tipo', 'Descrição', 'Categoria', 'Pagamento', 'Status', 'Valor'],
    ];
    for (const r of buildHistoryLedger(state)) {
      const signed = r.sinal === '-' ? -r.valor : r.valor;
      rows.push([
        fmtDate(r.data),
        r.kind,
        `"${(r.descricao || '').replace(/"/g, '""')}"`,
        r.categoria,
        r.pagamento,
        r.status,
        signed.toFixed(2),
      ]);
    }
    downloadTextFile(
      `desafunda-historico-${todayISO()}.csv`,
      '\uFEFF' + rows.map((r) => r.join(';')).join('\n'),
      'text/csv;charset=utf-8',
    );
    notify('Histórico exportado em CSV.');
  };

  const handleResetAll = () => {
    askConfirm(
      'Zerar todos os dados',
      'Esta ação apagará todas as rendas, despesas, contas, parcelas, metas e dívidas salvas neste dispositivo.',
      () => {
        setState(createInitialState());
        setConfirmState((c) => ({ ...c, open: false }));
        notify('Todos os dados foram removidos.');
      },
      'Apagar tudo',
    );
  };

  const navigateTo = (next: RouteId) => {
    setRoute(next);
    setMobileMenuOpen(false);
    setNotifOpen(false);
  };

  const mobileBottomItems = NAV_ITEMS.slice(0, 4);

  return (
    <div className="min-h-screen flex bg-[#F3F5F7] text-[#111318]">
      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-40 bg-[#111318]/45 md:hidden no-print"
          onClick={() => setMobileMenuOpen(false)}
        />
      ) : null}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-[#E3E7EC] flex flex-col transition-transform duration-200 md:translate-x-0 no-print ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="pt-safe md:pt-0 bg-white border-b border-[#E3E7EC]">
          <div className="h-14 md:h-16 px-4 sm:px-5 flex items-center justify-between gap-2">
            <BrandLogo />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="md:hidden w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#737B87] hover:text-[#111318] hover:bg-[#F3F5F7]"
              aria-label="Fechar menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors text-left whitespace-nowrap ${
                  active
                    ? 'bg-[#142B49] text-white'
                    : 'text-[#737B87] hover:bg-[#F3F5F7] hover:text-[#111318]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3.5 border-t border-[#E3E7EC] bg-[#F3F5F7] space-y-2.5">
          <PWAInstallButton variant="full" />
          <button
            type="button"
            onClick={() => navigateTo('configuracoes')}
            className="w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-white transition-colors text-left"
          >
            <UserAvatar name={state.profile.nome} fotoUrl={state.profile.fotoUrl} size="md" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[#111318] truncate">
                {state.profile.nome}
              </div>
              <div className="text-[11px] text-[#737B87] truncate">
                {state.profile.usuario ? `@${state.profile.usuario}` : 'Editar perfil'}
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 md:ml-64 flex flex-col min-w-0 header-mobile-offset md:pt-16 pb-mobile-nav md:pb-8">
        {/* Topbar */}
        <header className="fixed top-0 inset-x-0 md:left-64 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E3E7EC] pt-safe no-print">
          <div className="h-14 md:h-16 px-3.5 sm:px-6 flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="md:hidden w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#E3E7EC] bg-white text-[#111318] shrink-0"
                aria-label="Abrir menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <h1 className="text-[15px] sm:text-lg font-semibold sm:font-bold text-[#111318] truncate leading-none">
                <span className="sm:hidden">{activeNav.short}</span>
                <span className="hidden sm:inline">{activeNav.label}</span>
              </h1>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div className="h-9 inline-flex items-center bg-[#F3F5F7] border border-[#E3E7EC] rounded-lg px-1.5 gap-0.5">
                <select
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                  className="h-full bg-transparent border-none text-xs font-semibold text-[#111318] px-1 text-center appearance-none focus:outline-none focus:shadow-none cursor-pointer leading-none"
                  aria-label="Mês de referência"
                >
                  {MONTHS_PT.map((m, idx) => (
                    <option key={m} value={idx + 1}>
                      {m.slice(0, 3)}
                    </option>
                  ))}
                </select>
                <span className="text-[#CBD2DC] text-xs select-none" aria-hidden="true">
                  /
                </span>
                <select
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="h-full bg-transparent border-none text-xs font-semibold text-[#111318] px-1 text-center appearance-none focus:outline-none focus:shadow-none tabular-nums cursor-pointer leading-none"
                  aria-label="Ano de referência"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#E3E7EC] bg-white text-[#111318] hover:bg-[#F3F5F7] shrink-0"
                aria-label="Abrir lembretes"
              >
                <Bell className="w-4 h-4" />
                {alerts.length > 0 ? (
                  <span className="absolute top-0.5 right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#111318] text-white text-[9px] font-bold flex items-center justify-center tabular-nums leading-none">
                    {alerts.length}
                  </span>
                ) : null}
              </button>

              <button
                type="button"
                onClick={() => setQuickOpen(true)}
                className={`hidden sm:inline-flex ${btnPrimaryCls}`}
              >
                <Plus className="w-4 h-4" />
                Novo lançamento
              </button>

              <button
                type="button"
                onClick={() => navigateTo('configuracoes')}
                className="sm:hidden w-9 h-9 inline-flex items-center justify-center rounded-full shrink-0 focus-visible:ring-2 focus-visible:ring-[#142B49]"
                aria-label="Abrir perfil"
              >
                <UserAvatar name={state.profile.nome} fotoUrl={state.profile.fotoUrl} size="md" />
              </button>
            </div>
          </div>
        </header>

        {/* Notifications Popover */}
        {notifOpen ? (
          <div className="fixed popover-mobile-offset md:top-[4.25rem] right-3.5 sm:right-6 z-40 w-[calc(100vw-1.75rem)] max-w-sm bg-white border border-[#E3E7EC] rounded-xl overflow-hidden shadow-lg shadow-[#111318]/10 no-print">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#E3E7EC]">
              <h2 className="text-sm font-bold text-[#111318]">Lembretes e alertas</h2>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="text-xs font-medium text-[#737B87] hover:text-[#111318]"
              >
                Fechar
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-[#E3E7EC]">
              {alerts.length > 0 ? (
                alerts.map((a) => (
                  <div key={a.id} className="px-4 py-3 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-[#111318]">{a.title}</p>
                      <span className="text-[11px] font-semibold text-[#737B87] shrink-0">
                        {a.level === 'critical' ? 'Atenção' : 'Lembrete'}
                      </span>
                    </div>
                    <p className="text-xs text-[#737B87]">{a.detail}</p>
                    <button
                      type="button"
                      onClick={() => navigateTo(a.route)}
                      className="text-xs font-semibold text-[#142B49] hover:text-[#111318] pt-0.5"
                    >
                      Abrir área
                    </button>
                  </div>
                ))
              ) : (
                <div className="px-4 py-8 text-center">
                  <p className="text-xs font-semibold text-[#111318]">Tudo em ordem</p>
                  <p className="text-xs text-[#737B87] mt-1">
                    Nenhum vencimento próximo ou alerta pendente.
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : null}

        {/* Content Viewport */}
        <main className="flex-1 w-full max-w-[1320px] mx-auto px-3.5 sm:px-6 py-4 sm:py-6">
          {route === 'dashboard' ? (
            <DashboardView
              state={state}
              monthKey={monthKey}
              alerts={alerts}
              onNavigate={navigateTo}
              onOpenIncome={() => setIncomeModal({ open: true, item: null })}
              onOpenExpense={() => setExpenseModal({ open: true, item: null })}
              onOpenBill={() => setBillModal({ open: true, item: null })}
              onOpenNotifs={() => setNotifOpen(true)}
              onDismissOnboarding={() =>
                setState((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, onboarded: true },
                }))
              }
            />
          ) : null}

          {route === 'receitas' ? (
            <ReceitasView
              state={state}
              monthKey={monthKey}
              onAdd={() => setIncomeModal({ open: true, item: null })}
              onEdit={(item) => setIncomeModal({ open: true, item })}
              onToggleReceived={handleToggleIncomeReceived}
              onDelete={handleDeleteIncome}
            />
          ) : null}

          {route === 'despesas' ? (
            <DespesasView
              state={state}
              monthKey={monthKey}
              onAdd={() => setExpenseModal({ open: true, item: null })}
              onEdit={(item) => setExpenseModal({ open: true, item })}
              onTogglePaid={handleToggleExpensePaid}
              onDelete={handleDeleteExpense}
              onManageCategories={() => setCategoriesOpen(true)}
            />
          ) : null}

          {route === 'contas' ? (
            <ContasView
              state={state}
              monthKey={monthKey}
              onAdd={() => setBillModal({ open: true, item: null })}
              onEdit={(item) => setBillModal({ open: true, item })}
              onMarkPaid={handleMarkBillPaid}
              onReopen={handleReopenBill}
              onToggleRecurrence={handleToggleBillRecurrence}
              onDelete={handleDeleteBill}
            />
          ) : null}

          {route === 'parceladas' ? (
            <ParceladasView
              state={state}
              monthKey={monthKey}
              onAdd={() => setInstallmentModal({ open: true, item: null })}
              onEdit={(item) => setInstallmentModal({ open: true, item })}
              onToggleInstallment={handleToggleInstallmentPaid}
              onDelete={handleDeleteInstallment}
            />
          ) : null}

          {route === 'metas' ? (
            <MetasView
              state={state}
              onAdd={() => setGoalModal({ open: true, item: null })}
              onEdit={(item) => setGoalModal({ open: true, item })}
              onAddContribution={(goal) => setGoalContribModal({ open: true, goal })}
              onDelete={handleDeleteGoal}
            />
          ) : null}

          {route === 'planejamento' ? (
            <PlanejamentoView
              state={state}
              monthKey={monthKey}
              onUpdatePlanCategory={handleUpdatePlanCategory}
              onUpdatePlanGoal={handleUpdatePlanGoal}
            />
          ) : null}

          {route === 'dividas' ? (
            <DividasView
              state={state}
              onAdd={() => setDebtModal({ open: true, item: null })}
              onEdit={(item) => setDebtModal({ open: true, item })}
              onAddPayment={(debt) => setDebtPaymentModal({ open: true, debt })}
              onDelete={handleDeleteDebt}
            />
          ) : null}

          {route === 'historico' ? (
            <HistoricoView
              state={state}
              month={month}
              year={year}
              onEditEntry={handleEditLedgerEntry}
              onDeleteEntry={handleDeleteLedgerEntry}
            />
          ) : null}

          {route === 'relatorios' ? (
            <RelatoriosView
              state={state}
              monthKey={monthKey}
              onExportCSV={handleExportCSV}
            />
          ) : null}

          {route === 'configuracoes' ? (
            <ConfiguracoesView
              state={state}
              onSaveProfile={handleSaveProfile}
              onRequestNotifications={handleRequestNotifications}
              onManageCategories={() => setCategoriesOpen(true)}
              onExportSync={handleExportSync}
              onMergeImport={handleMergeImport}
              onExportBackup={handleExportBackup}
              onRestoreBackup={handleRestoreBackup}
              onExportCSV={handleExportCSV}
              onResetAll={handleResetAll}
            />
          ) : null}
        </main>
      </div>

      {/* Mobile Floating Quick Add Button */}
      <button
        type="button"
        onClick={() => setQuickOpen(true)}
        className="sm:hidden fixed right-4 fab-mobile-offset z-30 w-12 h-12 rounded-full bg-[#142B49] text-white flex items-center justify-center shadow-lg shadow-[#111318]/20 active:scale-95 transition-transform no-print"
        aria-label="Novo lançamento"
      >
        <Plus className="w-5 h-5" />
      </button>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-sm border-t border-[#E3E7EC] grid grid-cols-5 items-center pt-1 pb-safe no-print"
        aria-label="Navegação inferior"
      >
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold ${
                active ? 'text-[#142B49]' : 'text-[#737B87]'
              }`}
            >
              <Icon className="w-[19px] h-[19px]" />
              <span>{item.short}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold ${
            !mobileBottomItems.some((m) => m.id === route) ? 'text-[#142B49]' : 'text-[#737B87]'
          }`}
        >
          <Menu className="w-[19px] h-[19px]" />
          <span>Mais</span>
        </button>
      </nav>

      {/* Modals */}
      <QuickActionModal
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        onPick={(action) => {
          if (action === 'receita') setIncomeModal({ open: true, item: null });
          else if (action === 'despesa') setExpenseModal({ open: true, item: null });
          else if (action === 'conta') setBillModal({ open: true, item: null });
          else if (action === 'parcelada') setInstallmentModal({ open: true, item: null });
          else if (action === 'meta') setGoalModal({ open: true, item: null });
          else if (action === 'divida') setDebtModal({ open: true, item: null });
        }}
      />

      <IncomeModal
        open={incomeModal.open}
        item={incomeModal.item}
        categories={state.incomeCategories}
        defaultDate={defaultDateInMonth(year, month)}
        onClose={() => setIncomeModal({ open: false, item: null })}
        onSave={handleSaveIncome}
      />

      <ExpenseModal
        open={expenseModal.open}
        item={expenseModal.item}
        categories={state.categories}
        defaultDate={defaultDateInMonth(year, month)}
        onClose={() => setExpenseModal({ open: false, item: null })}
        onSave={handleSaveExpense}
      />

      <BillModal
        open={billModal.open}
        item={billModal.item}
        categories={state.categories}
        defaultDate={defaultDateInMonth(year, month, 10)}
        onClose={() => setBillModal({ open: false, item: null })}
        onSave={handleSaveBill}
      />

      <InstallmentModal
        open={installmentModal.open}
        item={installmentModal.item}
        categories={state.categories}
        onClose={() => setInstallmentModal({ open: false, item: null })}
        onSave={handleSaveInstallment}
      />

      <GoalModal
        open={goalModal.open}
        item={goalModal.item}
        onClose={() => setGoalModal({ open: false, item: null })}
        onSave={handleSaveGoal}
      />

      <GoalContributionModal
        open={goalContribModal.open}
        goal={goalContribModal.goal}
        onClose={() => setGoalContribModal({ open: false, goal: null })}
        onSave={handleAddGoalContribution}
      />

      <DebtModal
        open={debtModal.open}
        item={debtModal.item}
        onClose={() => setDebtModal({ open: false, item: null })}
        onSave={handleSaveDebt}
      />

      <DebtPaymentModal
        open={debtPaymentModal.open}
        debt={debtPaymentModal.debt}
        onClose={() => setDebtPaymentModal({ open: false, debt: null })}
        onSave={handleAddDebtPayment}
      />

      <CategoriesModal
        open={categoriesOpen}
        categories={state.categories}
        onClose={() => setCategoriesOpen(false)}
        onAdd={handleAddCategory}
        onRename={handleRenameCategory}
        onDelete={handleDeleteCategory}
      />

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        onConfirm={confirmState.action}
        onCancel={() => setConfirmState((c) => ({ ...c, open: false }))}
      />

      <OfflineIndicator />
      <ToastContainer messages={toasts} />
    </div>
  );
}
