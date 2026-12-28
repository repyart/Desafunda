import { AppState, DeletedTombstone } from '../types';
import { DEFAULT_EXPENSE_CATEGORIES, INCOME_CATEGORIES } from './format';

const DB_NAME = 'desafunda_db';
const STORE_NAME = 'app_state';
const LS_KEY = 'desafunda_state_v1';

export function createInitialState(): AppState {
  return {
    version: 1,
    profile: {
      nome: 'Meu perfil',
      usuario: '',
      fotoUrl: '',
      notificacoesAtivas: false,
      onboarded: false,
    },
    categories: [...DEFAULT_EXPENSE_CATEGORIES],
    incomeCategories: [...INCOME_CATEGORIES],
    incomes: [],
    expenses: [],
    bills: [],
    installmentPurchases: [],
    goals: [],
    debts: [],
    monthlyPlans: {},
    deletedIds: [],
  };
}

export function migrateState(raw: Partial<AppState> | null | undefined): AppState {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return base;
  const rawProfile = (raw.profile || {}) as Partial<AppState['profile']> & {
    ativoUsuario?: string;
    parceiro1?: string;
  };
  return {
    ...base,
    ...raw,
    profile: {
      nome: rawProfile.nome || rawProfile.ativoUsuario || rawProfile.parceiro1 || base.profile.nome,
      usuario: typeof rawProfile.usuario === 'string' ? rawProfile.usuario : '',
      fotoUrl: typeof rawProfile.fotoUrl === 'string' ? rawProfile.fotoUrl : '',
      notificacoesAtivas: Boolean(rawProfile.notificacoesAtivas),
      onboarded: Boolean(rawProfile.onboarded),
    },
    categories:
      Array.isArray(raw.categories) && raw.categories.length > 0
        ? raw.categories
        : base.categories,
    incomeCategories:
      Array.isArray(raw.incomeCategories) && raw.incomeCategories.length > 0
        ? raw.incomeCategories
        : base.incomeCategories,
    incomes: Array.isArray(raw.incomes) ? raw.incomes : [],
    expenses: Array.isArray(raw.expenses) ? raw.expenses : [],
    bills: Array.isArray(raw.bills) ? raw.bills : [],
    installmentPurchases: Array.isArray(raw.installmentPurchases)
      ? raw.installmentPurchases
      : [],
    goals: Array.isArray(raw.goals) ? raw.goals : [],
    debts: Array.isArray(raw.debts) ? raw.debts : [],
    monthlyPlans:
      raw.monthlyPlans && typeof raw.monthlyPlans === 'object' ? raw.monthlyPlans : {},
    deletedIds: Array.isArray(raw.deletedIds) ? raw.deletedIds : [],
  };
}

function openIDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB indisponível'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadAppState(): Promise<AppState> {
  try {
    const db = await openIDB();
    const saved = await new Promise<Partial<AppState> | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get('main');
      req.onsuccess = () => resolve(req.result as Partial<AppState> | undefined);
      req.onerror = () => reject(req.error);
    });
    if (saved) return migrateState(saved);
  } catch {
    // Fall back to localStorage below
  }

  try {
    const raw = window.localStorage.getItem(LS_KEY);
    if (raw) return migrateState(JSON.parse(raw) as Partial<AppState>);
  } catch {
    // Return blank state
  }

  return createInitialState();
}

export async function saveAppState(next: AppState): Promise<void> {
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors on fallback mirror
  }

  try {
    const db = await openIDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const req = tx.objectStore(STORE_NAME).put(next, 'main');
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore if IDB blocked
  }
}

function mergeById<T extends { id: string; updatedAt?: string }>(
  localArr: T[],
  remoteArr: T[],
  deletedSet: Set<string>,
): T[] {
  const map = new Map<string, T>();
  for (const item of [...localArr, ...remoteArr]) {
    if (!item || !item.id || deletedSet.has(item.id)) continue;
    const prev = map.get(item.id);
    if (!prev || (item.updatedAt || '') >= (prev.updatedAt || '')) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

export function mergeStates(local: AppState, remoteRaw: Partial<AppState>): AppState {
  const remote = migrateState(remoteRaw);
  const tombstoneMap = new Map<string, DeletedTombstone>();
  for (const t of [...local.deletedIds, ...remote.deletedIds]) {
    const prev = tombstoneMap.get(t.id);
    if (!prev || t.deletedAt >= prev.deletedAt) {
      tombstoneMap.set(t.id, t);
    }
  }
  const deletedIds = Array.from(tombstoneMap.values()).slice(-800);
  const deletedSet = new Set(deletedIds.map((d) => d.id));

  const mergedPlans = { ...local.monthlyPlans };
  for (const [k, rp] of Object.entries(remote.monthlyPlans)) {
    const lp = mergedPlans[k];
    if (!lp) {
      mergedPlans[k] = rp;
    } else {
      mergedPlans[k] = {
        categorias: { ...lp.categorias, ...rp.categorias },
        metasPlanejadas: rp.metasPlanejadas || lp.metasPlanejadas,
        observacoes: rp.observacoes || lp.observacoes || '',
      };
    }
  }

  return {
    ...local,
    categories: Array.from(new Set([...local.categories, ...remote.categories])),
    incomeCategories: Array.from(new Set([...local.incomeCategories, ...remote.incomeCategories])),
    incomes: mergeById(local.incomes, remote.incomes, deletedSet),
    expenses: mergeById(local.expenses, remote.expenses, deletedSet),
    bills: mergeById(local.bills, remote.bills, deletedSet),
    installmentPurchases: mergeById(
      local.installmentPurchases,
      remote.installmentPurchases,
      deletedSet,
    ),
    goals: mergeById(local.goals, remote.goals, deletedSet),
    debts: mergeById(local.debts, remote.debts, deletedSet),
    monthlyPlans: mergedPlans,
    deletedIds,
  };
}
