export type RouteId =
  | 'dashboard'
  | 'receitas'
  | 'despesas'
  | 'contas'
  | 'parceladas'
  | 'metas'
  | 'planejamento'
  | 'dividas'
  | 'historico'
  | 'relatorios'
  | 'configuracoes';

export type PaymentMethod =
  | 'Dinheiro'
  | 'Pix'
  | 'Cartão de débito'
  | 'Transferência'
  | 'Parcelamento direto';

export interface UserProfile {
  nome: string;
  usuario: string;
  fotoUrl?: string;
  notificacoesAtivas: boolean;
  onboarded: boolean;
}

export interface IncomeItem {
  id: string;
  descricao: string;
  valor: number;
  dataRecebimento: string; // YYYY-MM-DD
  categoria: string;
  tipo: 'fixa' | 'variavel';
  responsavel?: string;
  recebida: boolean;
  recorrente: boolean;
  recorrenciaRoot: string | null;
  recorrenciaAtiva?: boolean;
  observacoes?: string;
  criadoPor?: string;
  updatedAt: string;
}

export interface ExpenseItem {
  id: string;
  descricao: string;
  valor: number;
  data: string; // YYYY-MM-DD
  categoria: string;
  formaPagamento: PaymentMethod;
  responsavel?: string;
  pago: boolean;
  observacoes?: string;
  criadoPor?: string;
  updatedAt: string;
}

export interface BillItem {
  id: string;
  nome: string;
  valor: number;
  dataVencimento: string; // YYYY-MM-DD
  categoria: string;
  responsavel?: string;
  status: 'pendente' | 'paga';
  dataPagamento: string;
  recorrente: boolean;
  recorrenciaRoot: string | null;
  recorrenciaAtiva?: boolean;
  observacoes?: string;
  criadoPor?: string;
  updatedAt: string;
}

export interface InstallmentEntry {
  id: string;
  compraId: string;
  numero: number;
  total: number;
  valor: number;
  dataVencimento: string; // YYYY-MM-DD
  status: 'pendente' | 'paga';
  dataPagamento: string;
}

export interface InstallmentPurchase {
  id: string;
  descricao: string;
  valorTotal: number;
  qtdParcelas: number;
  valorParcela: number;
  dataCompra: string; // YYYY-MM-DD
  primeiraParcelaData: string; // YYYY-MM-DD
  categoria: string;
  formaPagamento: PaymentMethod;
  responsavel?: string;
  observacoes?: string;
  parcelas: InstallmentEntry[];
  criadoPor?: string;
  updatedAt: string;
}

export interface GoalContribution {
  id: string;
  valor: number;
  data: string; // YYYY-MM-DD
  responsavel?: string;
  observacao?: string;
}

export interface GoalItem {
  id: string;
  nome: string;
  valorDesejado: number;
  valorGuardado: number;
  dataLimite: string; // YYYY-MM-DD or ''
  observacoes?: string;
  contribuicoes: GoalContribution[];
  criadoPor?: string;
  updatedAt: string;
}

export interface DebtPayment {
  id: string;
  valor: number;
  data: string; // YYYY-MM-DD
  responsavel?: string;
  observacao?: string;
}

export interface DebtItem {
  id: string;
  nomeCredor: string;
  valorTotal: number;
  valorPago: number;
  qtdParcelas: number;
  valorParcela: number;
  dataVencimento: string; // YYYY-MM-DD
  status: 'Ativa' | 'Negociada' | 'Quitada';
  observacoes?: string;
  pagamentos: DebtPayment[];
  criadoPor?: string;
  updatedAt: string;
}

export interface MonthlyPlan {
  categorias: Record<string, number>;
  metasPlanejadas: number;
  observacoes?: string;
}

export interface DeletedTombstone {
  id: string;
  deletedAt: string;
}

export interface AppState {
  version: number;
  profile: UserProfile;
  categories: string[];
  incomeCategories: string[];
  incomes: IncomeItem[];
  expenses: ExpenseItem[];
  bills: BillItem[];
  installmentPurchases: InstallmentPurchase[];
  goals: GoalItem[];
  debts: DebtItem[];
  monthlyPlans: Record<string, MonthlyPlan>;
  deletedIds: DeletedTombstone[];
}

export interface AppAlert {
  id: string;
  level: 'critical' | 'normal';
  title: string;
  detail: string;
  route: RouteId;
}

export interface LedgerEntry {
  id: string;
  parentId?: string;
  kind: 'receita' | 'despesa' | 'conta' | 'parcela' | 'divida';
  data: string;
  descricao: string;
  categoria: string;
  pagamento: string;
  responsavel?: string;
  status: string;
  valor: number;
  sinal: '+' | '-';
}
