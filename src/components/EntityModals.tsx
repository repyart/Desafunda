import React, { useEffect, useState } from 'react';
import {
  BillItem,
  DebtItem,
  ExpenseItem,
  GoalItem,
  IncomeItem,
  InstallmentPurchase,
  PaymentMethod,
} from '../types';
import { PAYMENT_METHODS, round2, todayISO } from '../utils/format';
import { Field, Modal, btnPrimaryCls, btnSecondaryCls, inputCls } from './UI';

/* ---------------- INCOME MODAL ---------------- */
export const IncomeModal: React.FC<{
  open: boolean;
  item: IncomeItem | null;
  categories: string[];
  defaultDate: string;
  onClose: () => void;
  onSave: (payload: Omit<IncomeItem, 'id' | 'updatedAt' | 'recorrenciaRoot'>, existingId?: string) => void;
}> = ({
  open,
  item,
  categories,
  defaultDate,
  onClose,
  onSave,
}) => {
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const [dataRecebimento, setDataRecebimento] = useState(defaultDate);
  const [categoria, setCategoria] = useState(categories[0] || 'Salário');
  const [tipo, setTipo] = useState<'fixa' | 'variavel'>('fixa');
  const [recebida, setRecebida] = useState(true);
  const [recorrente, setRecorrente] = useState(false);
  const [observacoes, setObservacoes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setDescricao(item?.descricao || '');
    setValor(item ? String(item.valor) : '');
    setDataRecebimento(item?.dataRecebimento || defaultDate);
    setCategoria(item?.categoria || categories[0] || 'Salário');
    setTipo(item?.tipo || 'fixa');
    setRecebida(item ? item.recebida : true);
    setRecorrente(item ? item.recorrente : false);
    setObservacoes(item?.observacoes || '');
  }, [open, item, categories, defaultDate]);

  const handleSubmit = () => {
    const v = round2(valor);
    if (!descricao.trim()) return setError('Informe uma descrição para a renda.');
    if (v <= 0) return setError('Informe um valor maior que zero.');
    if (!dataRecebimento) return setError('Informe a data de recebimento.');
    onSave(
      {
        descricao: descricao.trim(),
        valor: v,
        dataRecebimento,
        categoria,
        tipo,
        recebida,
        recorrente,
        recorrenciaAtiva: recorrente,
        observacoes: observacoes.trim(),
      },
      item?.id,
    );
  };

  return (
    <Modal
      open={open}
      title={item ? 'Editar renda' : 'Nova renda'}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnSecondaryCls}>
            Cancelar
          </button>
          <button type="button" onClick={handleSubmit} className={btnPrimaryCls}>
            Salvar renda
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {error ? (
          <div className="sm:col-span-2 text-xs font-medium text-[#111318] bg-[#F3F5F7] border border-[#111318] rounded-lg px-3 py-2">
            {error}
          </div>
        ) : null}
        <Field label="Descrição" required className="sm:col-span-2">
          <input
            type="text"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Ex: Salário mensal, serviço extra"
            className={inputCls}
          />
        </Field>
        <Field label="Valor (R$)" required>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            className={`${inputCls} tabular-nums`}
          />
        </Field>
        <Field label="Data de recebimento" required>
          <input
            type="date"
            value={dataRecebimento}
            onChange={(e) => setDataRecebimento(e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label="Categoria">
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className={inputCls}>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Tipo">
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value as 'fixa' | 'variavel')}
            className={inputCls}
          >
            <option value="fixa">Fixa</option>
            <option value="variavel">Variável</option>
          </select>
        </Field>
        <div className="sm:col-span-2 flex flex-wrap items-center gap-5 pt-1">
          <label className="flex items-center gap-2 text-xs font-medium text-[#111318] cursor-pointer">
            <input
              type="checkbox"
              checked={recebida}
              onChange={(e) => setRecebida(e.target.checked)}
              className="w-4 h-4 accent-[#142B49]"
            />
            Renda já recebida
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-[#111318] cursor-pointer">
            <input
              type="checkbox"
              checked={recorrente}
              onChange={(e) => setRecorrente(e.target.checked)}
              className="w-4 h-4 accent-[#142B49]"
            />
            Repetir mensalmente
          </label>
        </div>
        <Field label="Observações" className="sm:col-span-2">
          <textarea
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            rows={2}
            className={inputCls}
          />
        </Field>
      </div>
    </Modal>
  );
};

/* ---------------- EXPENSE MODAL ---------------- */
export const ExpenseModal: React.FC<{
  open: boolean;
  item: ExpenseItem | null;
  categories: string[];
  defaultDate: string;
  onClose: () => void;
  onSave: (payload: Omit<ExpenseItem, 'id' | 'updatedAt'>, existingId?: string) => void;
}> = ({
  open,
  item,
  categories,
  defaultDate,
  onClose,
  onSave,
}) => {
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const [data, setData] = useState(defaultDate);
  const [categoria, setCategoria] = useState(categories[0] || 'Alimentação');
  const [formaPagamento, setFormaPagamento] = useState<PaymentMethod>('Pix');
  const [pago, setPago] = useState(true);
  const [observacoes, setObservacoes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setDescricao(item?.descricao || '');
    setValor(item ? String(item.valor) : '');
    setData(item?.data || defaultDate);
    setCategoria(item?.categoria || categories[0] || 'Alimentação');
    setFormaPagamento(item?.formaPagamento || 'Pix');
    setPago(item ? item.pago !== false : true);
    setObservacoes(item?.observacoes || '');
  }, [open, item, categories, defaultDate]);

  const handleSubmit = () => {
    const v = round2(valor);
    if (!descricao.trim()) return setError('Informe uma descrição para a despesa.');
    if (v <= 0) return setError('Informe um valor maior que zero.');
    if (!data) return setError('Informe a data da despesa.');
    onSave(
      {
        descricao: descricao.trim(),
        valor: v,
        data,
        categoria,
        formaPagamento,
        pago,
        observacoes: observacoes.trim(),
      },
      item?.id,
    );
  };

  return (
    <Modal
      open={open}
      title={item ? 'Editar despesa' : 'Nova despesa'}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnSecondaryCls}>
            Cancelar
          </button>
          <button type="button" onClick={handleSubmit} className={btnPrimaryCls}>
            Salvar despesa
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {error ? (
          <div className="sm:col-span-2 text-xs font-medium text-[#111318] bg-[#F3F5F7] border border-[#111318] rounded-lg px-3 py-2">
            {error}
          </div>
        ) : null}
        <Field label="Descrição" required className="sm:col-span-2">
          <input
            type="text"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Ex: Supermercado, combustível"
            className={inputCls}
          />
        </Field>
        <Field label="Valor (R$)" required>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            className={`${inputCls} tabular-nums`}
          />
        </Field>
        <Field label="Data" required>
          <input
            type="date"
            value={data}
            onChange={(e) => setData(e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label="Categoria">
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className={inputCls}>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Forma de pagamento">
          <select
            value={formaPagamento}
            onChange={(e) => setFormaPagamento(e.target.value as PaymentMethod)}
            className={inputCls}
          >
            {PAYMENT_METHODS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </Field>
        <div className="sm:col-span-2 flex items-center pt-1">
          <label className="flex items-center gap-2 text-xs font-medium text-[#111318] cursor-pointer">
            <input
              type="checkbox"
              checked={pago}
              onChange={(e) => setPago(e.target.checked)}
              className="w-4 h-4 accent-[#142B49]"
            />
            Despesa já paga
          </label>
        </div>
        <Field label="Observações" className="sm:col-span-2">
          <textarea
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            rows={2}
            className={inputCls}
          />
        </Field>
      </div>
    </Modal>
  );
};

/* ---------------- BILL MODAL ---------------- */
export const BillModal: React.FC<{
  open: boolean;
  item: BillItem | null;
  categories: string[];
  defaultDate: string;
  onClose: () => void;
  onSave: (
    payload: Pick<
      BillItem,
      'nome' | 'valor' | 'dataVencimento' | 'categoria' | 'recorrente' | 'observacoes'
    >,
    existingId?: string,
  ) => void;
}> = ({ open, item, categories, defaultDate, onClose, onSave }) => {
  const [nome, setNome] = useState('');
  const [valor, setValor] = useState('');
  const [dataVencimento, setDataVencimento] = useState(defaultDate);
  const [categoria, setCategoria] = useState('Moradia');
  const [recorrente, setRecorrente] = useState(true);
  const [observacoes, setObservacoes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setNome(item?.nome || '');
    setValor(item ? String(item.valor) : '');
    setDataVencimento(item?.dataVencimento || defaultDate);
    setCategoria(item?.categoria || (categories.includes('Moradia') ? 'Moradia' : categories[0]));
    setRecorrente(item ? item.recorrente : true);
    setObservacoes(item?.observacoes || '');
  }, [open, item, categories, defaultDate]);

  const handleSubmit = () => {
    const v = round2(valor);
    if (!nome.trim()) return setError('Informe o nome ou descrição da conta.');
    if (v <= 0) return setError('Informe um valor maior que zero.');
    if (!dataVencimento) return setError('Informe a data de vencimento.');
    onSave(
      {
        nome: nome.trim(),
        valor: v,
        dataVencimento,
        categoria,
        recorrente,
        observacoes: observacoes.trim(),
      },
      item?.id,
    );
  };

  return (
    <Modal
      open={open}
      title={item ? 'Editar conta a pagar' : 'Nova conta a pagar'}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnSecondaryCls}>
            Cancelar
          </button>
          <button type="button" onClick={handleSubmit} className={btnPrimaryCls}>
            Salvar conta
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {error ? (
          <div className="sm:col-span-2 text-xs font-medium text-[#111318] bg-[#F3F5F7] border border-[#111318] rounded-lg px-3 py-2">
            {error}
          </div>
        ) : null}
        <Field label="Nome ou descrição" required className="sm:col-span-2">
          <input
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Ex: Água, Energia elétrica, Aluguel, Internet"
            className={inputCls}
          />
        </Field>
        <Field label="Valor (R$)" required>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            className={`${inputCls} tabular-nums`}
          />
        </Field>
        <Field label="Data de vencimento" required>
          <input
            type="date"
            value={dataVencimento}
            onChange={(e) => setDataVencimento(e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label="Categoria">
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className={inputCls}>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <div className="flex items-end pb-1">
          <label className="flex items-center gap-2 text-xs font-medium text-[#111318] cursor-pointer">
            <input
              type="checkbox"
              checked={recorrente}
              onChange={(e) => setRecorrente(e.target.checked)}
              className="w-4 h-4 accent-[#142B49]"
            />
            Conta recorrente mensal (gerar automaticamente nos próximos meses sem duplicidade)
          </label>
        </div>
        <Field label="Observações" className="sm:col-span-2">
          <textarea
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            rows={2}
            className={inputCls}
          />
        </Field>
      </div>
    </Modal>
  );
};

/* ---------------- INSTALLMENT MODAL ---------------- */
export const InstallmentModal: React.FC<{
  open: boolean;
  item: InstallmentPurchase | null;
  categories: string[];
  onClose: () => void;
  onSave: (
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
  ) => void;
}> = ({ open, item, categories, onClose, onSave }) => {
  const [descricao, setDescricao] = useState('');
  const [valorTotal, setValorTotal] = useState('');
  const [qtdParcelas, setQtdParcelas] = useState('3');
  const [valorParcela, setValorParcela] = useState('');
  const [dataCompra, setDataCompra] = useState(todayISO());
  const [primeiraParcelaData, setPrimeiraParcelaData] = useState(todayISO());
  const [categoria, setCategoria] = useState(categories[0] || 'Compras pessoais');
  const [formaPagamento, setFormaPagamento] = useState<PaymentMethod>('Parcelamento direto');
  const [observacoes, setObservacoes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setDescricao(item?.descricao || '');
    setValorTotal(item ? String(item.valorTotal) : '');
    setQtdParcelas(item ? String(item.qtdParcelas) : '3');
    setValorParcela(item ? String(item.valorParcela) : '');
    setDataCompra(item?.dataCompra || todayISO());
    setPrimeiraParcelaData(item?.primeiraParcelaData || todayISO());
    setCategoria(item?.categoria || (categories.includes('Compras pessoais') ? 'Compras pessoais' : categories[0]));
    setFormaPagamento(item?.formaPagamento || 'Parcelamento direto');
    setObservacoes(item?.observacoes || '');
  }, [open, item, categories]);

  const recalcUnit = (totalStr: string, qtdStr: string) => {
    const t = Number(totalStr);
    const q = Math.max(1, parseInt(qtdStr || '1', 10));
    if (t > 0 && q > 0) setValorParcela(round2(t / q).toFixed(2));
  };

  const handleSubmit = () => {
    const t = round2(valorTotal);
    const q = Math.max(1, Math.min(120, parseInt(qtdParcelas || '1', 10)));
    const vp = round2(valorParcela) > 0 ? round2(valorParcela) : round2(t / q);
    if (!descricao.trim()) return setError('Informe a descrição da compra.');
    if (t <= 0) return setError('Informe o valor total da compra.');
    if (!dataCompra || !primeiraParcelaData) return setError('Informe as datas obrigatórias.');
    onSave(
      {
        descricao: descricao.trim(),
        valorTotal: t,
        qtdParcelas: q,
        valorParcela: vp,
        dataCompra,
        primeiraParcelaData,
        categoria,
        formaPagamento,
        observacoes: observacoes.trim(),
      },
      item?.id,
    );
  };

  return (
    <Modal
      open={open}
      size="lg"
      title={item ? 'Editar compra parcelada' : 'Nova compra parcelada'}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnSecondaryCls}>
            Cancelar
          </button>
          <button type="button" onClick={handleSubmit} className={btnPrimaryCls}>
            Salvar parcelamento
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {error ? (
          <div className="sm:col-span-2 text-xs font-medium text-[#111318] bg-[#F3F5F7] border border-[#111318] rounded-lg px-3 py-2">
            {error}
          </div>
        ) : null}
        <Field label="Descrição da compra" required className="sm:col-span-2">
          <input
            type="text"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Ex: Geladeira, curso, móvel planejado"
            className={inputCls}
          />
        </Field>
        <Field label="Valor total (R$)" required>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={valorTotal}
            onChange={(e) => {
              setValorTotal(e.target.value);
              recalcUnit(e.target.value, qtdParcelas);
            }}
            className={`${inputCls} tabular-nums`}
          />
        </Field>
        <Field label="Quantidade de parcelas" required>
          <input
            type="number"
            min="1"
            max="120"
            value={qtdParcelas}
            onChange={(e) => {
              setQtdParcelas(e.target.value);
              recalcUnit(valorTotal, e.target.value);
            }}
            className={`${inputCls} tabular-nums`}
          />
        </Field>
        <Field label="Valor de cada parcela (R$)">
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={valorParcela}
            onChange={(e) => setValorParcela(e.target.value)}
            className={`${inputCls} tabular-nums`}
          />
        </Field>
        <Field label="Data da compra" required>
          <input
            type="date"
            value={dataCompra}
            onChange={(e) => setDataCompra(e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label="Vencimento da 1ª parcela" required>
          <input
            type="date"
            value={primeiraParcelaData}
            onChange={(e) => setPrimeiraParcelaData(e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label="Categoria">
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className={inputCls}>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Forma de pagamento">
          <select
            value={formaPagamento}
            onChange={(e) => setFormaPagamento(e.target.value as PaymentMethod)}
            className={inputCls}
          >
            {PAYMENT_METHODS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Observações"
          className="sm:col-span-2"
          helper="As parcelas dos meses seguintes serão geradas automaticamente. Na edição, o status das parcelas já pagas é preservado."
        >
          <textarea
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            rows={2}
            className={inputCls}
          />
        </Field>
      </div>
    </Modal>
  );
};

/* ---------------- GOAL MODAL ---------------- */
export const GoalModal: React.FC<{
  open: boolean;
  item: GoalItem | null;
  onClose: () => void;
  onSave: (
    payload: {
      nome: string;
      valorDesejado: number;
      valorGuardadoInicial: number;
      dataLimite: string;
      observacoes: string;
    },
    existingId?: string,
  ) => void;
}> = ({ open, item, onClose, onSave }) => {
  const [nome, setNome] = useState('');
  const [valorDesejado, setValorDesejado] = useState('');
  const [valorGuardado, setValorGuardado] = useState('0');
  const [dataLimite, setDataLimite] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setNome(item?.nome || '');
    setValorDesejado(item ? String(item.valorDesejado) : '');
    setValorGuardado(item ? String(item.valorGuardado) : '0');
    setDataLimite(item?.dataLimite || '');
    setObservacoes(item?.observacoes || '');
  }, [open, item]);

  const handleSubmit = () => {
    const vd = round2(valorDesejado);
    if (!nome.trim()) return setError('Informe o nome da meta.');
    if (vd <= 0) return setError('Informe um valor desejado maior que zero.');
    onSave(
      {
        nome: nome.trim(),
        valorDesejado: vd,
        valorGuardadoInicial: Math.max(0, round2(valorGuardado)),
        dataLimite,
        observacoes: observacoes.trim(),
      },
      item?.id,
    );
  };

  return (
    <Modal
      open={open}
      title={item ? 'Editar meta financeira' : 'Nova meta financeira'}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnSecondaryCls}>
            Cancelar
          </button>
          <button type="button" onClick={handleSubmit} className={btnPrimaryCls}>
            Salvar meta
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {error ? (
          <div className="sm:col-span-2 text-xs font-medium text-[#111318] bg-[#F3F5F7] border border-[#111318] rounded-lg px-3 py-2">
            {error}
          </div>
        ) : null}
        <Field label="Nome da meta" required className="sm:col-span-2">
          <input
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Ex: Reserva de emergência, Viagem, Reforma"
            className={inputCls}
          />
        </Field>
        <Field label="Valor desejado (R$)" required>
          <input
            type="number"
            step="0.01"
            min="1"
            value={valorDesejado}
            onChange={(e) => setValorDesejado(e.target.value)}
            className={`${inputCls} tabular-nums`}
          />
        </Field>
        <Field label="Valor já guardado (R$)">
          <input
            type="number"
            step="0.01"
            min="0"
            value={valorGuardado}
            disabled={!!item}
            onChange={(e) => setValorGuardado(e.target.value)}
            className={`${inputCls} tabular-nums disabled:bg-[#F3F5F7] disabled:text-[#737B87]`}
          />
        </Field>
        <Field label="Data limite" className="sm:col-span-2">
          <input
            type="date"
            value={dataLimite}
            onChange={(e) => setDataLimite(e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label="Observações" className="sm:col-span-2">
          <textarea
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            rows={2}
            className={inputCls}
          />
        </Field>
      </div>
    </Modal>
  );
};

/* ---------------- GOAL CONTRIBUTION MODAL ---------------- */
export const GoalContributionModal: React.FC<{
  open: boolean;
  goal: GoalItem | null;
  onClose: () => void;
  onSave: (goalId: string, valor: number, data: string, observacao: string) => void;
}> = ({ open, goal, onClose, onSave }) => {
  const [valor, setValor] = useState('');
  const [data, setData] = useState(todayISO());
  const [observacao, setObservacao] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setValor('');
    setData(todayISO());
    setObservacao('');
  }, [open]);

  if (!goal) return null;

  const handleSubmit = () => {
    const v = round2(valor);
    if (v <= 0) return setError('Informe um valor válido maior que zero.');
    if (!data) return setError('Informe a data do aporte.');
    onSave(goal.id, v, data, observacao.trim());
  };

  return (
    <Modal
      open={open}
      title={`Adicionar valor · ${goal.nome}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnSecondaryCls}>
            Cancelar
          </button>
          <button type="button" onClick={handleSubmit} className={btnPrimaryCls}>
            Confirmar aporte
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {error ? (
          <div className="sm:col-span-2 text-xs font-medium text-[#111318] bg-[#F3F5F7] border border-[#111318] rounded-lg px-3 py-2">
            {error}
          </div>
        ) : null}
        <Field label="Valor a guardar (R$)" required>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            className={`${inputCls} tabular-nums`}
          />
        </Field>
        <Field label="Data" required>
          <input
            type="date"
            value={data}
            onChange={(e) => setData(e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label="Observação" className="sm:col-span-2">
          <input
            type="text"
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            placeholder="Ex: Economia do mês"
            className={inputCls}
          />
        </Field>
      </div>
    </Modal>
  );
};

/* ---------------- DEBT MODAL ---------------- */
export const DebtModal: React.FC<{
  open: boolean;
  item: DebtItem | null;
  onClose: () => void;
  onSave: (
    payload: Omit<DebtItem, 'id' | 'updatedAt' | 'pagamentos'>,
    existingId?: string,
  ) => void;
}> = ({ open, item, onClose, onSave }) => {
  const [nomeCredor, setNomeCredor] = useState('');
  const [valorTotal, setValorTotal] = useState('');
  const [valorPago, setValorPago] = useState('0');
  const [qtdParcelas, setQtdParcelas] = useState('12');
  const [valorParcela, setValorParcela] = useState('0');
  const [dataVencimento, setDataVencimento] = useState(todayISO());
  const [status, setStatus] = useState<'Ativa' | 'Negociada' | 'Quitada'>('Ativa');
  const [observacoes, setObservacoes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setNomeCredor(item?.nomeCredor || '');
    setValorTotal(item ? String(item.valorTotal) : '');
    setValorPago(item ? String(item.valorPago) : '0');
    setQtdParcelas(item ? String(item.qtdParcelas) : '12');
    setValorParcela(item ? String(item.valorParcela) : '0');
    setDataVencimento(item?.dataVencimento || todayISO());
    setStatus(item?.status || 'Ativa');
    setObservacoes(item?.observacoes || '');
  }, [open, item]);

  const handleSubmit = () => {
    const vt = round2(valorTotal);
    if (!nomeCredor.trim()) return setError('Informe o nome da dívida ou credor.');
    if (vt <= 0) return setError('Informe o valor total da dívida.');
    onSave(
      {
        nomeCredor: nomeCredor.trim(),
        valorTotal: vt,
        valorPago: Math.max(0, round2(valorPago)),
        qtdParcelas: Math.max(1, parseInt(qtdParcelas || '1', 10)),
        valorParcela: Math.max(0, round2(valorParcela)),
        dataVencimento,
        status,
        observacoes: observacoes.trim(),
      },
      item?.id,
    );
  };

  return (
    <Modal
      open={open}
      title={item ? 'Editar dívida ou financiamento' : 'Nova dívida ou financiamento'}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnSecondaryCls}>
            Cancelar
          </button>
          <button type="button" onClick={handleSubmit} className={btnPrimaryCls}>
            Salvar dívida
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {error ? (
          <div className="sm:col-span-2 text-xs font-medium text-[#111318] bg-[#F3F5F7] border border-[#111318] rounded-lg px-3 py-2">
            {error}
          </div>
        ) : null}
        <Field label="Nome da dívida ou credor" required className="sm:col-span-2">
          <input
            type="text"
            value={nomeCredor}
            onChange={(e) => setNomeCredor(e.target.value)}
            placeholder="Ex: Financiamento do veículo, empréstimo"
            className={inputCls}
          />
        </Field>
        <Field label="Valor total (R$)" required>
          <input
            type="number"
            step="0.01"
            min="1"
            value={valorTotal}
            onChange={(e) => setValorTotal(e.target.value)}
            className={`${inputCls} tabular-nums`}
          />
        </Field>
        <Field label="Valor já pago (R$)">
          <input
            type="number"
            step="0.01"
            min="0"
            value={valorPago}
            onChange={(e) => setValorPago(e.target.value)}
            className={`${inputCls} tabular-nums`}
          />
        </Field>
        <Field label="Quantidade total de parcelas">
          <input
            type="number"
            min="1"
            value={qtdParcelas}
            onChange={(e) => setQtdParcelas(e.target.value)}
            className={`${inputCls} tabular-nums`}
          />
        </Field>
        <Field label="Valor das parcelas (R$)">
          <input
            type="number"
            step="0.01"
            min="0"
            value={valorParcela}
            onChange={(e) => setValorParcela(e.target.value)}
            className={`${inputCls} tabular-nums`}
          />
        </Field>
        <Field label="Próximo vencimento">
          <input
            type="date"
            value={dataVencimento}
            onChange={(e) => setDataVencimento(e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label="Status">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as 'Ativa' | 'Negociada' | 'Quitada')}
            className={inputCls}
          >
            <option value="Ativa">Ativa</option>
            <option value="Negociada">Negociada</option>
            <option value="Quitada">Quitada</option>
          </select>
        </Field>
        <Field label="Observações" className="sm:col-span-2">
          <textarea
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            rows={2}
            className={inputCls}
          />
        </Field>
      </div>
    </Modal>
  );
};

/* ---------------- DEBT PAYMENT MODAL ---------------- */
export const DebtPaymentModal: React.FC<{
  open: boolean;
  debt: DebtItem | null;
  onClose: () => void;
  onSave: (debtId: string, valor: number, data: string, observacao: string) => void;
}> = ({ open, debt, onClose, onSave }) => {
  const [valor, setValor] = useState('');
  const [data, setData] = useState(todayISO());
  const [observacao, setObservacao] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !debt) return;
    setError('');
    setValor(debt.valorParcela > 0 ? String(debt.valorParcela) : '');
    setData(todayISO());
    setObservacao('');
  }, [open, debt]);

  if (!debt) return null;

  const handleSubmit = () => {
    const v = round2(valor);
    if (v <= 0) return setError('Informe um valor válido.');
    if (!data) return setError('Informe a data do pagamento.');
    onSave(debt.id, v, data, observacao.trim());
  };

  return (
    <Modal
      open={open}
      title={`Registrar pagamento · ${debt.nomeCredor}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={btnSecondaryCls}>
            Cancelar
          </button>
          <button type="button" onClick={handleSubmit} className={btnPrimaryCls}>
            Confirmar pagamento
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {error ? (
          <div className="sm:col-span-2 text-xs font-medium text-[#111318] bg-[#F3F5F7] border border-[#111318] rounded-lg px-3 py-2">
            {error}
          </div>
        ) : null}
        <Field label="Valor pago (R$)" required>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            className={`${inputCls} tabular-nums`}
          />
        </Field>
        <Field label="Data" required>
          <input
            type="date"
            value={data}
            onChange={(e) => setData(e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label="Observação" className="sm:col-span-2">
          <input
            type="text"
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            placeholder="Ex: Amortização mensal"
            className={inputCls}
          />
        </Field>
      </div>
    </Modal>
  );
};

/* ---------------- CATEGORIES MODAL ---------------- */
export const CategoriesModal: React.FC<{
  open: boolean;
  categories: string[];
  onClose: () => void;
  onAdd: (name: string) => void;
  onRename: (oldName: string, newName: string) => void;
  onDelete: (name: string) => void;
}> = ({ open, categories, onClose, onAdd, onRename, onDelete }) => {
  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  return (
    <Modal
      open={open}
      title="Gerenciar categorias"
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose} className={btnPrimaryCls}>
          Concluir
        </button>
      }
    >
      <div className="space-y-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nova categoria..."
            className={inputCls}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && newName.trim()) {
                onAdd(newName.trim());
                setNewName('');
              }
            }}
          />
          <button
            type="button"
            onClick={() => {
              if (!newName.trim()) return;
              onAdd(newName.trim());
              setNewName('');
            }}
            className={btnPrimaryCls}
          >
            Adicionar
          </button>
        </div>

        <div className="divide-y divide-[#E3E7EC] border border-[#E3E7EC] rounded-lg max-h-72 overflow-y-auto">
          {categories.map((cat) => (
            <div
              key={cat}
              className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
            >
              {editing === cat ? (
                <div className="flex items-center gap-2 flex-1">
                  <input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className={`${inputCls} py-1 text-xs`}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (editValue.trim() && editValue.trim() !== cat) {
                        onRename(cat, editValue.trim());
                      }
                      setEditing(null);
                    }}
                    className="text-xs font-semibold text-[#142B49] whitespace-nowrap"
                  >
                    Salvar
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="text-xs text-[#737B87] whitespace-nowrap"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <>
                  <span className="text-[#111318] font-medium truncate">{cat}</span>
                  <div className="flex items-center gap-3 text-xs shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(cat);
                        setEditValue(cat);
                      }}
                      className="text-[#142B49] hover:text-[#111318]"
                    >
                      Renomear
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(cat)}
                      className="text-[#737B87] hover:text-[#111318]"
                    >
                      Excluir
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
};

/* ---------------- QUICK ACTION MODAL ---------------- */
export const QuickActionModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onPick: (action: 'receita' | 'despesa' | 'conta' | 'parcelada' | 'meta' | 'divida') => void;
}> = ({ open, onClose, onPick }) => (
  <Modal
    open={open}
    title="Novo lançamento"
    onClose={onClose}
    footer={
      <button type="button" onClick={onClose} className={btnSecondaryCls}>
        Fechar
      </button>
    }
  >
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {[
        { id: 'receita' as const, label: 'Renda' },
        { id: 'despesa' as const, label: 'Despesa' },
        { id: 'conta' as const, label: 'Conta a pagar' },
        { id: 'parcelada' as const, label: 'Compra parcelada' },
        { id: 'meta' as const, label: 'Meta financeira' },
        { id: 'divida' as const, label: 'Dívida ou financiamento' },
      ].map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => {
            onClose();
            onPick(opt.id);
          }}
          className="px-4 py-3 text-left text-sm font-semibold text-[#111318] border border-[#E3E7EC] rounded-lg hover:bg-[#F3F5F7] hover:border-[#142B49] transition-colors"
        >
          {opt.label}
        </button>
      ))}
    </div>
  </Modal>
);
