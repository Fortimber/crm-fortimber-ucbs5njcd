import React, { useEffect, useState, useMemo, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useRealtime } from '@/hooks/use-realtime'
import {
  getContasReceber,
  createContaReceber,
  updateContaReceber,
  deleteContaReceber,
  getContasPagar,
  createContaPagar,
  updateContaPagar,
  deleteContaPagar,
} from '@/services/financeiro'
import { getClientes } from '@/services/clientes'
import type { ContaReceberRecord, ContaPagarRecord, ContaStatus, ClienteRecord } from '@/types/crm'
import { formatCurrencyBRL, formatDateBR } from '@/lib/formatters'
import { extractFieldErrors } from '@/lib/pocketbase/errors'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import {
  Plus,
  Check,
  Edit2,
  Trash2,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  Calendar,
  AlertCircle,
  Loader2,
  Filter,
} from 'lucide-react'

type PeriodFilter = 'todos' | 'este_mes' | 'mes_passado' | 'personalizado'

export default function FinanceiroPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  // Aba ativa: 'receber' ou 'pagar' (suporte a ?aba=receber)
  const initialAba = searchParams.get('aba') === 'pagar' ? 'pagar' : 'receber'
  const [activeTab, setActiveTab] = useState<'receber' | 'pagar'>(initialAba)

  const [contasReceber, setContasReceber] = useState<ContaReceberRecord[]>([])
  const [contasPagar, setContasPagar] = useState<ContaPagarRecord[]>([])
  const [clientes, setClientes] = useState<ClienteRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Filtro de Período
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('todos')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')

  // Modais de Criação / Edição
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalType, setModalType] = useState<'receber' | 'pagar'>('receber')
  const [editingReceber, setEditingReceber] = useState<ContaReceberRecord | null>(null)
  const [editingPagar, setEditingPagar] = useState<ContaPagarRecord | null>(null)

  // Modal de Exclusão
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string
    descricao: string
    type: 'receber' | 'pagar'
  } | null>(null)

  // Formulário compartilhado
  const [formClienteId, setFormClienteId] = useState('')
  const [formFornecedor, setFormFornecedor] = useState('')
  const [formDescricao, setFormDescricao] = useState('')
  const [formValor, setFormValor] = useState('')
  const [formDataVencimento, setFormDataVencimento] = useState('')
  const [formStatus, setFormStatus] = useState<ContaStatus>('pendente')
  const [formSubmitting, setFormSubmitting] = useState(false)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  // Buscar todos os dados
  const fetchData = useCallback(async () => {
    try {
      const [cr, cp, cls] = await Promise.all([
        getContasReceber('', 'data_vencimento'),
        getContasPagar('', 'data_vencimento'),
        getClientes(),
      ])
      setContasReceber(cr)
      setContasPagar(cp)
      setClientes(cls)
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar dados financeiros')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Real-time
  useRealtime<ContaReceberRecord>('contas_receber', () => fetchData())
  useRealtime<ContaPagarRecord>('contas_pagar', () => fetchData())

  // Sincronizar query param aba
  useEffect(() => {
    const pAba = searchParams.get('aba')
    if (pAba === 'receber' || pAba === 'pagar') {
      setActiveTab(pAba)
    }
  }, [searchParams])

  const handleTabChange = (val: string) => {
    const newTab = val as 'receber' | 'pagar'
    setActiveTab(newTab)
    setSearchParams({ aba: newTab })
  }

  // Mini-cards do Cabeçalho Compartilhado (Mês Vigente)
  const now = new Date()
  const currentMonth = now.getMonth()
  const currentYear = now.getFullYear()

  const summaryMonth = useMemo(() => {
    // Receitas do mês corrente
    const receitasDoMes = contasReceber
      .filter((cr) => {
        const d = new Date(cr.data_pagamento || cr.data_vencimento)
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear
      })
      .reduce((sum, item) => sum + (item.valor || 0), 0)

    // Despesas do mês corrente
    const despesasDoMes = contasPagar
      .filter((cp) => {
        const d = new Date(cp.data_pagamento || cp.data_vencimento)
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear
      })
      .reduce((sum, item) => sum + (item.valor || 0), 0)

    const saldo = receitasDoMes - despesasDoMes
    return {
      receitas: receitasDoMes,
      despesas: despesasDoMes,
      saldo,
      saldoPositivo: saldo >= 0,
    }
  }, [contasReceber, contasPagar, currentMonth, currentYear])

  // Filtragem por período
  const filterByPeriod = useCallback(
    <T extends { data_vencimento: string }>(items: T[]) => {
      const today = new Date()
      return items.filter((item) => {
        const itemDate = new Date(item.data_vencimento)
        if (isNaN(itemDate.getTime())) return true

        if (periodFilter === 'este_mes') {
          return (
            itemDate.getMonth() === today.getMonth() &&
            itemDate.getFullYear() === today.getFullYear()
          )
        }
        if (periodFilter === 'mes_passado') {
          const prevMonth = today.getMonth() === 0 ? 11 : today.getMonth() - 1
          const prevYear = today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear()
          return itemDate.getMonth() === prevMonth && itemDate.getFullYear() === prevYear
        }
        if (periodFilter === 'personalizado') {
          if (customStart && customEnd) {
            const start = new Date(`${customStart}T00:00:00`)
            const end = new Date(`${customEnd}T23:59:59`)
            return itemDate >= start && itemDate <= end
          }
        }
        return true
      })
    },
    [periodFilter, customStart, customEnd],
  )

  const filteredReceber = useMemo(
    () => filterByPeriod(contasReceber),
    [contasReceber, filterByPeriod],
  )
  const filteredPagar = useMemo(() => filterByPeriod(contasPagar), [contasPagar, filterByPeriod])

  // Resumos da aba Contas a Receber
  const summaryReceber = useMemo(() => {
    const totalRecebido = filteredReceber
      .filter((c) => c.status === 'pago')
      .reduce((sum, item) => sum + item.valor, 0)
    const aReceber = filteredReceber
      .filter((c) => c.status === 'pendente')
      .reduce((sum, item) => sum + item.valor, 0)
    const atrasado = filteredReceber
      .filter((c) => c.status === 'atrasado')
      .reduce((sum, item) => sum + item.valor, 0)

    return { totalRecebido, aReceber, atrasado }
  }, [filteredReceber])

  // Resumos da aba Contas a Pagar
  const summaryPagar = useMemo(() => {
    const totalPago = filteredPagar
      .filter((c) => c.status === 'pago')
      .reduce((sum, item) => sum + item.valor, 0)
    const aPagar = filteredPagar
      .filter((c) => c.status === 'pendente')
      .reduce((sum, item) => sum + item.valor, 0)
    const atrasado = filteredPagar
      .filter((c) => c.status === 'atrasado')
      .reduce((sum, item) => sum + item.valor, 0)

    return { totalPago, aPagar, atrasado }
  }, [filteredPagar])

  // Formatação de entrada monetária (apenas números para float)
  const handleCurrencyInput = (val: string) => {
    const cleanDigits = val.replace(/\D/g, '')
    if (!cleanDigits) {
      setFormValor('')
      return
    }
    const num = parseFloat(cleanDigits) / 100
    setFormValor(num.toFixed(2))
  }

  // Abrir modal de criação ou edição
  const openModal = (type: 'receber' | 'pagar', item?: ContaReceberRecord | ContaPagarRecord) => {
    setModalType(type)
    setFormErrors({})

    const todayStr = new Date().toISOString().split('T')[0]

    if (item) {
      if (type === 'receber') {
        const rec = item as ContaReceberRecord
        setEditingReceber(rec)
        setEditingPagar(null)
        setFormClienteId(rec.cliente || '')
        setFormDescricao(rec.descricao)
        setFormValor(rec.valor.toFixed(2))
        setFormDataVencimento(rec.data_vencimento ? rec.data_vencimento.split('T')[0] : todayStr)
        setFormStatus(rec.status)
      } else {
        const pag = item as ContaPagarRecord
        setEditingPagar(pag)
        setEditingReceber(null)
        setFormFornecedor(pag.fornecedor)
        setFormDescricao(pag.descricao)
        setFormValor(pag.valor.toFixed(2))
        setFormDataVencimento(pag.data_vencimento ? pag.data_vencimento.split('T')[0] : todayStr)
        setFormStatus(pag.status)
      }
    } else {
      setEditingReceber(null)
      setEditingPagar(null)
      setFormClienteId('')
      setFormFornecedor('')
      setFormDescricao('')
      setFormValor('')
      setFormDataVencimento(todayStr)
      setFormStatus('pendente')
    }
    setIsModalOpen(true)
  }

  // Salvar Conta (Receber ou Pagar)
  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormErrors({})

    const errors: Record<string, string> = {}
    if (modalType === 'pagar' && !formFornecedor.trim()) {
      errors.fornecedor = 'Fornecedor é obrigatório.'
    }
    if (!formDescricao.trim()) errors.descricao = 'Descrição é obrigatória.'
    if (!formValor || parseFloat(formValor) <= 0) errors.valor = 'Informe um valor válido.'
    if (!formDataVencimento) errors.data_vencimento = 'Data de vencimento é obrigatória.'

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }

    setFormSubmitting(true)
    try {
      const valorNum = parseFloat(formValor)

      if (modalType === 'receber') {
        const payload: Partial<ContaReceberRecord> = {
          cliente: formClienteId || undefined,
          descricao: formDescricao.trim(),
          valor: valorNum,
          data_vencimento: `${formDataVencimento} 00:00:00.000Z`,
          status: formStatus,
        }

        if (editingReceber) {
          await updateContaReceber(editingReceber.id, payload)
          toast.success('Conta a receber atualizada!')
        } else {
          await createContaReceber(payload)
          toast.success('Conta a receber adicionada!')
        }
      } else {
        const payload: Partial<ContaPagarRecord> = {
          fornecedor: formFornecedor.trim(),
          descricao: formDescricao.trim(),
          valor: valorNum,
          data_vencimento: `${formDataVencimento} 00:00:00.000Z`,
          status: formStatus,
        }

        if (editingPagar) {
          await updateContaPagar(editingPagar.id, payload)
          toast.success('Conta a pagar atualizada!')
        } else {
          await createContaPagar(payload)
          toast.success('Conta a pagar adicionada!')
        }
      }

      setIsModalOpen(false)
      fetchData()
    } catch (err: any) {
      const extracted = extractFieldErrors(err)
      if (Object.keys(extracted).length > 0) {
        setFormErrors(extracted)
      } else {
        toast.error(err?.message || 'Erro ao salvar registro financeiro.')
      }
    } finally {
      setFormSubmitting(false)
    }
  }

  // Marcar como pago inline
  const handleMarkAsPaid = async (type: 'receber' | 'pagar', id: string) => {
    try {
      const nowIso = new Date().toISOString()
      if (type === 'receber') {
        await updateContaReceber(id, { status: 'pago', data_pagamento: nowIso })
        toast.success('Conta a receber marcada como paga!')
      } else {
        await updateContaPagar(id, { status: 'pago', data_pagamento: nowIso })
        toast.success('Despesa marcada como paga!')
      }
      fetchData()
    } catch (err) {
      toast.error('Erro ao atualizar status de pagamento.')
    }
  }

  // Confirmar exclusão
  const confirmDelete = (type: 'receber' | 'pagar', id: string, descricao: string) => {
    setDeleteTarget({ type, id, descricao })
    setIsDeleteOpen(true)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      if (deleteTarget.type === 'receber') {
        await deleteContaReceber(deleteTarget.id)
      } else {
        await deleteContaPagar(deleteTarget.id)
      }
      toast.success('Registro excluído com sucesso.')
      setIsDeleteOpen(false)
      fetchData()
    } catch (err) {
      toast.error('Erro ao excluir registro.')
    }
  }

  // Badge de Status com cálculo de atraso
  const renderStatusBadge = (status: ContaStatus, vencimentoStr: string) => {
    const isAtrasado =
      status === 'atrasado' ||
      (status === 'pendente' &&
        new Date(vencimentoStr) < new Date(now.getFullYear(), now.getMonth(), now.getDate()))

    if (status === 'pago') {
      return (
        <Badge
          variant="secondary"
          className="bg-emerald-100 text-[#2D7A4D] border-emerald-200 capitalize text-xs"
        >
          Pago
        </Badge>
      )
    }
    if (isAtrasado) {
      return (
        <Badge
          variant="secondary"
          className="bg-red-100 text-[#D9534F] border-red-200 capitalize text-xs"
        >
          Atrasado
        </Badge>
      )
    }
    return (
      <Badge
        variant="secondary"
        className="bg-amber-100 text-[#D97706] border-amber-200 capitalize text-xs"
      >
        Pendente
      </Badge>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C4A2E] tracking-tight">
            Gestão Financeira
          </h1>
          <p className="text-sm text-[#4A5A4E] mt-1">
            Fluxo de caixa, recebimentos de obras em timber framing e despesas de insumos.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => openModal('receber')}
            className="bg-[#2D7A4D] hover:bg-[#245E3C] text-white shadow-sm font-semibold"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Nova Conta a Receber
          </Button>
          <Button
            onClick={() => openModal('pagar')}
            variant="outline"
            className="border-[#E3EFE7] text-[#2B3A2E] hover:bg-white bg-white/80 font-semibold"
          >
            <Plus className="w-4 h-4 mr-1.5 text-[#D9534F]" />
            Nova Conta a Pagar
          </Button>
        </div>
      </div>

      {/* 3 Mini-Cards do Cabeçalho Compartilhado */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-[#E3EFE7] bg-white rounded-xl shadow-sm p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4A5A4E]">
              Receita do Mês
            </span>
            <div className="p-2 rounded-lg bg-[#D9EFE3] text-[#2D7A4D]">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#2D7A4D] tabular-nums mt-2">
            {formatCurrencyBRL(summaryMonth.receitas)}
          </div>
          <p className="text-[11px] text-[#4A5A4E] mt-0.5">Entradas faturadas no período</p>
        </Card>

        <Card className="border-[#E3EFE7] bg-white rounded-xl shadow-sm p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4A5A4E]">
              Despesas do Mês
            </span>
            <div className="p-2 rounded-lg bg-rose-50 text-[#D9534F]">
              <ArrowDownRight className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#D9534F] tabular-nums mt-2">
            {formatCurrencyBRL(summaryMonth.despesas)}
          </div>
          <p className="text-[11px] text-[#4A5A4E] mt-0.5">Gastos e fornecedores do período</p>
        </Card>

        <Card className="border-[#E3EFE7] bg-white rounded-xl shadow-sm p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4A5A4E]">
              Saldo do Mês
            </span>
            <div
              className={`p-2 rounded-lg ${
                summaryMonth.saldoPositivo
                  ? 'bg-[#D9EFE3] text-[#2D7A4D]'
                  : 'bg-rose-50 text-[#D9534F]'
              }`}
            >
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div
            className={`text-xl sm:text-2xl font-extrabold tabular-nums mt-2 ${
              summaryMonth.saldoPositivo ? 'text-[#2D7A4D]' : 'text-[#D9534F]'
            }`}
          >
            {formatCurrencyBRL(summaryMonth.saldo)}
          </div>
          <p className="text-[11px] text-[#4A5A4E] mt-0.5">Resultado operacional mensal</p>
        </Card>
      </div>

      {/* Barra de Filtro de Período Compartilhado */}
      <div className="bg-white p-3.5 rounded-xl border border-[#E3EFE7] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#2D7A4D]" />
          <span className="font-bold text-[#2B3A2E]">Filtrar por Vencimento:</span>
          <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0">
            {(['todos', 'este_mes', 'mes_passado', 'personalizado'] as const).map((period) => (
              <button
                key={period}
                type="button"
                onClick={() => setPeriodFilter(period)}
                className={`px-2.5 py-1 rounded-full font-semibold transition-colors whitespace-nowrap ${
                  periodFilter === period
                    ? 'bg-[#1C4A2E] text-white'
                    : 'bg-gray-100 text-[#4A5A4E] hover:bg-gray-200'
                }`}
              >
                {period === 'todos' && 'Todos'}
                {period === 'este_mes' && 'Este mês'}
                {period === 'mes_passado' && 'Mês passado'}
                {period === 'personalizado' && 'Personalizado'}
              </button>
            ))}
          </div>
        </div>

        {periodFilter === 'personalizado' && (
          <div className="flex items-center gap-2 pt-2 md:pt-0 border-t md:border-0 border-gray-100">
            <Input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="h-8 text-xs border-[#E3EFE7] focus-visible:ring-[#2D7A4D]"
            />
            <span className="text-gray-400">até</span>
            <Input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="h-8 text-xs border-[#E3EFE7] focus-visible:ring-[#2D7A4D]"
            />
          </div>
        )}
      </div>

      {/* Tabs Principais: Contas a Receber e Contas a Pagar */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="bg-white border border-[#E3EFE7] p-1 rounded-xl w-full sm:w-auto grid grid-cols-2">
          <TabsTrigger
            value="receber"
            className="text-xs sm:text-sm font-bold data-[state=active]:bg-[#2D7A4D] data-[state=active]:text-white transition-all py-2 px-6"
          >
            Contas a Receber
          </TabsTrigger>
          <TabsTrigger
            value="pagar"
            className="text-xs sm:text-sm font-bold data-[state=active]:bg-[#1C4A2E] data-[state=active]:text-white transition-all py-2 px-6"
          >
            Contas a Pagar
          </TabsTrigger>
        </TabsList>

        {/* ABA 1: CONTAS A RECEBER */}
        <TabsContent value="receber" className="space-y-4 pt-2">
          {/* Resumos Receber */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 bg-emerald-50/70 border border-emerald-100 rounded-xl">
              <span className="text-[11px] font-bold text-[#2D7A4D] uppercase tracking-wider">
                Total Recebido
              </span>
              <p className="text-xl font-extrabold text-[#2D7A4D] tabular-nums mt-0.5">
                {formatCurrencyBRL(summaryReceber.totalRecebido)}
              </p>
            </div>
            <div className="p-3.5 bg-amber-50/70 border border-amber-100 rounded-xl">
              <span className="text-[11px] font-bold text-[#D97706] uppercase tracking-wider">
                A Receber (Pendente)
              </span>
              <p className="text-xl font-extrabold text-[#D97706] tabular-nums mt-0.5">
                {formatCurrencyBRL(summaryReceber.aReceber)}
              </p>
            </div>
            <div className="p-3.5 bg-red-50/70 border border-red-100 rounded-xl">
              <span className="text-[11px] font-bold text-[#D9534F] uppercase tracking-wider">
                Vencido / Atrasado
              </span>
              <p className="text-xl font-extrabold text-[#D9534F] tabular-nums mt-0.5">
                {formatCurrencyBRL(summaryReceber.atrasado)}
              </p>
            </div>
          </div>

          {/* Tabela Desktop */}
          <div className="hidden md:block bg-white rounded-xl border border-[#E3EFE7] shadow-sm overflow-hidden">
            <Table>
              <TableHeader className="bg-[#F5F8F6]">
                <TableRow className="border-[#E3EFE7]">
                  <TableHead className="font-bold text-[#2B3A2E]">Cliente</TableHead>
                  <TableHead className="font-bold text-[#2B3A2E]">Descrição</TableHead>
                  <TableHead className="font-bold text-[#2B3A2E]">Vencimento</TableHead>
                  <TableHead className="font-bold text-[#2B3A2E]">Valor</TableHead>
                  <TableHead className="font-bold text-[#2B3A2E]">Status</TableHead>
                  <TableHead className="text-right font-bold text-[#2B3A2E]">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10 text-gray-400">
                      Carregando contas...
                    </TableCell>
                  </TableRow>
                ) : filteredReceber.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10 text-gray-500">
                      Nenhuma conta a receber encontrada para os filtros selecionados.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredReceber.map((item) => (
                    <TableRow key={item.id} className="border-[#E3EFE7] hover:bg-[#F5F8F6]/50">
                      <TableCell className="font-semibold text-xs text-[#1C4A2E]">
                        {item.expand?.cliente?.nome || '—'}
                      </TableCell>
                      <TableCell
                        className="text-xs text-[#2B3A2E] max-w-xs truncate"
                        title={item.descricao}
                      >
                        {item.descricao}
                      </TableCell>
                      <TableCell className="text-xs text-[#4A5A4E]">
                        {formatDateBR(item.data_vencimento)}
                      </TableCell>
                      <TableCell className="font-bold text-xs text-[#2D7A4D] tabular-nums">
                        {formatCurrencyBRL(item.valor)}
                      </TableCell>
                      <TableCell>{renderStatusBadge(item.status, item.data_vencimento)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {item.status !== 'pago' && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleMarkAsPaid('receber', item.id)}
                              className="h-8 w-8 text-[#2D7A4D] hover:bg-emerald-50"
                              title="Marcar como Pago"
                            >
                              <Check className="w-4 h-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openModal('receber', item)}
                            className="h-8 w-8 text-[#4A5A4E] hover:text-[#2D7A4D] hover:bg-emerald-50"
                            title="Editar conta"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => confirmDelete('receber', item.id, item.descricao)}
                            className="h-8 w-8 text-[#4A5A4E] hover:text-[#D9534F] hover:bg-red-50"
                            title="Excluir conta"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Cards Mobile Receber */}
          <div className="md:hidden space-y-3">
            {filteredReceber.length === 0 ? (
              <div className="bg-white p-6 rounded-xl border border-[#E3EFE7] text-center text-xs text-gray-500">
                Nenhuma conta a receber encontrada.
              </div>
            ) : (
              filteredReceber.map((item) => (
                <Card
                  key={item.id}
                  className="border-[#E3EFE7] bg-white rounded-xl shadow-sm p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-sm text-[#1C4A2E]">{item.descricao}</p>
                      <p className="text-xs text-[#4A5A4E]">
                        {item.expand?.cliente?.nome || 'Cliente não associado'}
                      </p>
                    </div>
                    {renderStatusBadge(item.status, item.data_vencimento)}
                  </div>
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-gray-100">
                    <span className="text-gray-500">
                      Venc: {formatDateBR(item.data_vencimento)}
                    </span>
                    <span className="font-bold text-[#2D7A4D] text-sm tabular-nums">
                      {formatCurrencyBRL(item.valor)}
                    </span>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                    {item.status !== 'pago' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleMarkAsPaid('receber', item.id)}
                        className="h-8 text-xs border-[#2D7A4D] text-[#2D7A4D] hover:bg-emerald-50"
                      >
                        <Check className="w-3.5 h-3.5 mr-1" />
                        Marcar Pago
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openModal('receber', item)}
                      className="h-8 text-xs border-[#E3EFE7]"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => confirmDelete('receber', item.id, item.descricao)}
                      className="h-8 text-xs border-red-200 text-[#D9534F]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* ABA 2: CONTAS A PAGAR */}
        <TabsContent value="pagar" className="space-y-4 pt-2">
          {/* Resumos Pagar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 bg-emerald-50/70 border border-emerald-100 rounded-xl">
              <span className="text-[11px] font-bold text-[#2D7A4D] uppercase tracking-wider">
                Total Pago
              </span>
              <p className="text-xl font-extrabold text-[#2D7A4D] tabular-nums mt-0.5">
                {formatCurrencyBRL(summaryPagar.totalPago)}
              </p>
            </div>
            <div className="p-3.5 bg-amber-50/70 border border-amber-100 rounded-xl">
              <span className="text-[11px] font-bold text-[#D97706] uppercase tracking-wider">
                A Pagar (Pendente)
              </span>
              <p className="text-xl font-extrabold text-[#D97706] tabular-nums mt-0.5">
                {formatCurrencyBRL(summaryPagar.aPagar)}
              </p>
            </div>
            <div className="p-3.5 bg-red-50/70 border border-red-100 rounded-xl">
              <span className="text-[11px] font-bold text-[#D9534F] uppercase tracking-wider">
                Vencido / Atrasado
              </span>
              <p className="text-xl font-extrabold text-[#D9534F] tabular-nums mt-0.5">
                {formatCurrencyBRL(summaryPagar.atrasado)}
              </p>
            </div>
          </div>

          {/* Tabela Desktop */}
          <div className="hidden md:block bg-white rounded-xl border border-[#E3EFE7] shadow-sm overflow-hidden">
            <Table>
              <TableHeader className="bg-[#F5F8F6]">
                <TableRow className="border-[#E3EFE7]">
                  <TableHead className="font-bold text-[#2B3A2E]">Fornecedor</TableHead>
                  <TableHead className="font-bold text-[#2B3A2E]">Descrição</TableHead>
                  <TableHead className="font-bold text-[#2B3A2E]">Vencimento</TableHead>
                  <TableHead className="font-bold text-[#2B3A2E]">Valor</TableHead>
                  <TableHead className="font-bold text-[#2B3A2E]">Status</TableHead>
                  <TableHead className="text-right font-bold text-[#2B3A2E]">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10 text-gray-400">
                      Carregando despesas...
                    </TableCell>
                  </TableRow>
                ) : filteredPagar.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10 text-gray-500">
                      Nenhuma conta a pagar encontrada para os filtros selecionados.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPagar.map((item) => (
                    <TableRow key={item.id} className="border-[#E3EFE7] hover:bg-[#F5F8F6]/50">
                      <TableCell className="font-semibold text-xs text-[#1C4A2E]">
                        {item.fornecedor}
                      </TableCell>
                      <TableCell
                        className="text-xs text-[#2B3A2E] max-w-xs truncate"
                        title={item.descricao}
                      >
                        {item.descricao}
                      </TableCell>
                      <TableCell className="text-xs text-[#4A5A4E]">
                        {formatDateBR(item.data_vencimento)}
                      </TableCell>
                      <TableCell className="font-bold text-xs text-[#D9534F] tabular-nums">
                        {formatCurrencyBRL(item.valor)}
                      </TableCell>
                      <TableCell>{renderStatusBadge(item.status, item.data_vencimento)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {item.status !== 'pago' && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleMarkAsPaid('pagar', item.id)}
                              className="h-8 w-8 text-[#2D7A4D] hover:bg-emerald-50"
                              title="Marcar como Pago"
                            >
                              <Check className="w-4 h-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openModal('pagar', item)}
                            className="h-8 w-8 text-[#4A5A4E] hover:text-[#2D7A4D] hover:bg-emerald-50"
                            title="Editar despesa"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => confirmDelete('pagar', item.id, item.descricao)}
                            className="h-8 w-8 text-[#4A5A4E] hover:text-[#D9534F] hover:bg-red-50"
                            title="Excluir despesa"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Cards Mobile Pagar */}
          <div className="md:hidden space-y-3">
            {filteredPagar.length === 0 ? (
              <div className="bg-white p-6 rounded-xl border border-[#E3EFE7] text-center text-xs text-gray-500">
                Nenhuma conta a pagar encontrada.
              </div>
            ) : (
              filteredPagar.map((item) => (
                <Card
                  key={item.id}
                  className="border-[#E3EFE7] bg-white rounded-xl shadow-sm p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-sm text-[#1C4A2E]">{item.descricao}</p>
                      <p className="text-xs text-[#4A5A4E] font-medium">{item.fornecedor}</p>
                    </div>
                    {renderStatusBadge(item.status, item.data_vencimento)}
                  </div>
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-gray-100">
                    <span className="text-gray-500">
                      Venc: {formatDateBR(item.data_vencimento)}
                    </span>
                    <span className="font-bold text-[#D9534F] text-sm tabular-nums">
                      {formatCurrencyBRL(item.valor)}
                    </span>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                    {item.status !== 'pago' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleMarkAsPaid('pagar', item.id)}
                        className="h-8 text-xs border-[#2D7A4D] text-[#2D7A4D] hover:bg-emerald-50"
                      >
                        <Check className="w-3.5 h-3.5 mr-1" />
                        Marcar Pago
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openModal('pagar', item)}
                      className="h-8 text-xs border-[#E3EFE7]"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => confirmDelete('pagar', item.id, item.descricao)}
                      className="h-8 text-xs border-red-200 text-[#D9534F]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Modal Compartilhado de Nova/Editar Conta */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-lg bg-white border-[#E3EFE7]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-[#1C4A2E]">
              {modalType === 'receber'
                ? editingReceber
                  ? 'Editar Conta a Receber'
                  : 'Nova Conta a Receber'
                : editingPagar
                  ? 'Editar Conta a Pagar'
                  : 'Nova Conta a Pagar'}
            </DialogTitle>
            <DialogDescription className="text-sm text-[#4A5A4E]">
              {modalType === 'receber'
                ? 'Informe o cliente, valor e data de vencimento da fatura.'
                : 'Registre despesas com serrarias, ferragens e insumos.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveModal} className="space-y-4 pt-2">
            {modalType === 'receber' ? (
              <div className="space-y-1">
                <Label htmlFor="clienteSelect" className="text-xs font-semibold text-[#2B3A2E]">
                  Cliente (Opcional)
                </Label>
                <Select value={formClienteId} onValueChange={(val) => setFormClienteId(val)}>
                  <SelectTrigger className="border-[#E3EFE7] focus:ring-[#2D7A4D] bg-white">
                    <SelectValue placeholder="Selecione o cliente da obra" />
                  </SelectTrigger>
                  <SelectContent className="bg-white max-h-56">
                    {clientes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nome} {c.empresa ? `(${c.empresa})` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-1">
                <Label htmlFor="fornecedor" className="text-xs font-semibold text-[#2B3A2E]">
                  Fornecedor / Favorecido *
                </Label>
                <Input
                  id="fornecedor"
                  value={formFornecedor}
                  onChange={(e) => setFormFornecedor(e.target.value)}
                  placeholder="ex: Serraria Pinus Nobre ou Conectores Fortaço"
                  className={`border-[#E3EFE7] focus-visible:ring-[#2D7A4D] ${
                    formErrors.fornecedor ? 'border-[#D9534F]' : ''
                  }`}
                />
                {formErrors.fornecedor && (
                  <p className="text-xs text-[#D9534F] font-medium">{formErrors.fornecedor}</p>
                )}
              </div>
            )}

            <div className="space-y-1">
              <Label htmlFor="descricao" className="text-xs font-semibold text-[#2B3A2E]">
                Descrição da Operação *
              </Label>
              <Input
                id="descricao"
                value={formDescricao}
                onChange={(e) => setFormDescricao(e.target.value)}
                placeholder={
                  modalType === 'receber'
                    ? 'ex: Parcela 2/3 - Fabricação Estrutura Timber Framing'
                    : 'ex: Compra de parafusos estruturais galvanizados'
                }
                className={`border-[#E3EFE7] focus-visible:ring-[#2D7A4D] ${
                  formErrors.descricao ? 'border-[#D9534F]' : ''
                }`}
              />
              {formErrors.descricao && (
                <p className="text-xs text-[#D9534F] font-medium">{formErrors.descricao}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="valor" className="text-xs font-semibold text-[#2B3A2E]">
                  Valor (BRL) *
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-500 font-bold">
                    R$
                  </span>
                  <Input
                    id="valor"
                    type="number"
                    step="0.01"
                    value={formValor}
                    onChange={(e) => setFormValor(e.target.value)}
                    placeholder="0.00"
                    className={`pl-9 border-[#E3EFE7] focus-visible:ring-[#2D7A4D] ${
                      formErrors.valor ? 'border-[#D9534F]' : ''
                    }`}
                  />
                </div>
                {formErrors.valor && (
                  <p className="text-xs text-[#D9534F] font-medium">{formErrors.valor}</p>
                )}
              </div>

              <div className="space-y-1">
                <Label htmlFor="data_vencimento" className="text-xs font-semibold text-[#2B3A2E]">
                  Data de Vencimento *
                </Label>
                <Input
                  id="data_vencimento"
                  type="date"
                  value={formDataVencimento}
                  onChange={(e) => setFormDataVencimento(e.target.value)}
                  className={`border-[#E3EFE7] focus-visible:ring-[#2D7A4D] ${
                    formErrors.data_vencimento ? 'border-[#D9534F]' : ''
                  }`}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="statusSelect" className="text-xs font-semibold text-[#2B3A2E]">
                Status da Conta
              </Label>
              <Select value={formStatus} onValueChange={(val: ContaStatus) => setFormStatus(val)}>
                <SelectTrigger className="border-[#E3EFE7] focus:ring-[#2D7A4D] bg-white">
                  <SelectValue placeholder="Selecione o status" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="pendente">Pendente</SelectItem>
                  <SelectItem value="pago">Pago / Liquidado</SelectItem>
                  <SelectItem value="atrasado">Atrasado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
                className="border-[#E3EFE7]"
                disabled={formSubmitting}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={formSubmitting}
                className="bg-[#2D7A4D] hover:bg-[#245E3C] text-white font-semibold"
              >
                {formSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Salvando...
                  </>
                ) : (
                  'Salvar Conta'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Confirmar Exclusão */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="sm:max-w-md bg-white border-[#E3EFE7]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-[#D9534F]">
              Confirmar Exclusão
            </DialogTitle>
            <DialogDescription className="text-sm text-[#4A5A4E] pt-2">
              Deseja realmente excluir a conta <strong>"{deleteTarget?.descricao}"</strong>? Esta
              ação removerá o registro financeiro permanentemente.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsDeleteOpen(false)}
              className="border-[#E3EFE7]"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleDelete}
              className="bg-[#D9534F] hover:bg-red-700 text-white font-semibold"
            >
              Excluir Registro
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
