import React, { useEffect, useState, useMemo, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useRealtime } from '@/hooks/use-realtime'
import {
  getAgendamentos,
  createAgendamento,
  updateAgendamento,
  deleteAgendamento,
} from '@/services/agendamentos'
import { getClientes } from '@/services/clientes'
import type { AgendamentoRecord, AgendamentoStatus, ClienteRecord } from '@/types/crm'
import { formatDateBR } from '@/lib/formatters'
import { extractFieldErrors } from '@/lib/pocketbase/errors'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  User,
  Edit2,
  Trash2,
  MapPin,
  Calendar as CalendarIcon,
  Loader2,
  CheckCircle2,
} from 'lucide-react'

export default function AgendaPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [agendamentos, setAgendamentos] = useState<AgendamentoRecord[]>([])
  const [clientes, setClientes] = useState<ClienteRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Data Selecionada e Navegação de Mês do Calendário
  const today = new Date()
  const [currentYear, setCurrentYear] = useState(today.getFullYear())
  const [currentMonth, setCurrentMonth] = useState(today.getMonth()) // 0-indexed

  // Format YYYY-MM-DD helper
  const toIsoDateString = (date: Date) => {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }

  // Estado da data ativa selecionada
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const param = searchParams.get('data')
    return param || toIsoDateString(new Date())
  })

  // Filtro de status na lista do dia
  const [statusFilter, setStatusFilter] = useState<'todos' | AgendamentoStatus>('todos')

  // Modais e Drawer
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<AgendamentoRecord | null>(null)
  const [itemToDelete, setItemToDelete] = useState<AgendamentoRecord | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerItem, setDrawerItem] = useState<AgendamentoRecord | null>(null)

  // Formulário
  const [formClienteId, setFormClienteId] = useState('')
  const [formTitulo, setFormTitulo] = useState('')
  const [formData, setFormData] = useState('')
  const [formHorario, setFormHorario] = useState('09:00')
  const [formStatus, setFormStatus] = useState<AgendamentoStatus>('confirmado')
  const [formObservacoes, setFormObservacoes] = useState('')
  const [formSubmitting, setFormSubmitting] = useState(false)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  // Buscar dados
  const fetchData = useCallback(async () => {
    try {
      const [ags, cls] = await Promise.all([getAgendamentos('', 'data,horario'), getClientes()])
      setAgendamentos(ags)
      setClientes(cls)
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar agendamentos')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Real-time
  useRealtime<AgendamentoRecord>('agendamentos', () => {
    fetchData()
  })

  // Sincronizar com query param ?data=YYYY-MM-DD
  useEffect(() => {
    const paramData = searchParams.get('data')
    if (paramData && paramData !== selectedDate) {
      setSelectedDate(paramData)
      const parsed = new Date(`${paramData}T00:00:00`)
      if (!isNaN(parsed.getTime())) {
        setCurrentYear(parsed.getFullYear())
        setCurrentMonth(parsed.getMonth())
      }
    }
  }, [searchParams])

  const handleSelectDate = (dateStr: string) => {
    setSelectedDate(dateStr)
    setSearchParams({ data: dateStr })
  }

  // Voltar para hoje
  const handleGoToday = () => {
    const nowStr = toIsoDateString(new Date())
    setCurrentYear(today.getFullYear())
    setCurrentMonth(today.getMonth())
    handleSelectDate(nowStr)
  }

  // Navegar mês
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11)
      setCurrentYear(currentYear - 1)
    } else {
      setCurrentMonth(currentMonth - 1)
    }
  }

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0)
      setCurrentYear(currentYear + 1)
    } else {
      setCurrentMonth(currentMonth + 1)
    }
  }

  // Mapear dias com agendamentos para exibir pontinhos verdes
  const datesWithEvents = useMemo(() => {
    const setDates = new Set<string>()
    agendamentos.forEach((a) => {
      const day = a.data.includes('T') ? a.data.split('T')[0] : a.data
      setDates.add(day)
    })
    return setDates
  }, [agendamentos])

  // Matriz de dias para o mês atual
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1)
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate()
    const startDayIndex = firstDayOfMonth.getDay() // 0 = Domingo

    const days = []
    // Dias vazios no início
    for (let i = 0; i < startDayIndex; i++) {
      days.push(null)
    }
    // Dias do mês
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      days.push({
        dayNumber: d,
        dateStr,
        hasEvent: datesWithEvents.has(dateStr),
        isToday: dateStr === toIsoDateString(new Date()),
        isSelected: dateStr === selectedDate,
      })
    }
    return days
  }, [currentYear, currentMonth, datesWithEvents, selectedDate])

  const monthName = useMemo(() => {
    const d = new Date(currentYear, currentMonth, 1)
    return d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  }, [currentYear, currentMonth])

  // Agendamentos filtrados para o dia selecionado
  const agendamentosDoDia = useMemo(() => {
    return agendamentos
      .filter((a) => {
        const day = a.data.includes('T') ? a.data.split('T')[0] : a.data
        const matchesDate = day === selectedDate
        const matchesStatus = statusFilter === 'todos' || a.status === statusFilter
        return matchesDate && matchesStatus
      })
      .sort((a, b) => a.horario.localeCompare(b.horario))
  }, [agendamentos, selectedDate, statusFilter])

  // Abrir Modal de Novo/Editar Agendamento
  const openFormModal = (item?: AgendamentoRecord) => {
    setFormErrors({})
    if (item) {
      setEditingItem(item)
      setFormClienteId(item.cliente)
      setFormTitulo(item.titulo)
      setFormData(item.data.includes('T') ? item.data.split('T')[0] : item.data)
      setFormHorario(item.horario)
      setFormStatus(item.status)
      setFormObservacoes(item.observacoes ? item.observacoes.replace(/<[^>]+>/g, '') : '')
    } else {
      setEditingItem(null)
      setFormClienteId(clientes.length > 0 ? clientes[0].id : '')
      setFormTitulo('')
      setFormData(selectedDate)
      setFormHorario('09:00')
      setFormStatus('confirmado')
      setFormObservacoes('')
    }
    setIsFormOpen(true)
  }

  // Salvar agendamento
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormErrors({})

    const errors: Record<string, string> = {}
    if (!formClienteId) errors.cliente = 'Selecione um cliente.'
    if (!formTitulo.trim()) errors.titulo = 'Título do compromisso é obrigatório.'
    if (!formData) errors.data = 'Data é obrigatória.'
    if (!formHorario) errors.horario = 'Horário é obrigatório.'

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }

    setFormSubmitting(true)
    try {
      const payload: Partial<AgendamentoRecord> = {
        cliente: formClienteId,
        titulo: formTitulo.trim(),
        data: `${formData} 00:00:00.000Z`,
        horario: formHorario.trim(),
        status: formStatus,
        observacoes: formObservacoes.trim() ? `<p>${formObservacoes.trim()}</p>` : '',
      }

      if (editingItem) {
        await updateAgendamento(editingItem.id, payload)
        toast.success('Agendamento atualizado com sucesso!')
        if (drawerItem && drawerItem.id === editingItem.id) {
          setDrawerItem((prev) => (prev ? { ...prev, ...payload } : null))
        }
      } else {
        await createAgendamento(payload)
        toast.success('Compromisso agendado com sucesso!')
      }
      setIsFormOpen(false)
      fetchData()
    } catch (err: any) {
      const extracted = extractFieldErrors(err)
      if (Object.keys(extracted).length > 0) {
        setFormErrors(extracted)
      } else {
        toast.error(err?.message || 'Erro ao salvar agendamento.')
      }
    } finally {
      setFormSubmitting(false)
    }
  }

  // Excluir agendamento
  const confirmDelete = (item: AgendamentoRecord) => {
    setItemToDelete(item)
    setIsDeleteOpen(true)
  }

  const handleDelete = async () => {
    if (!itemToDelete) return
    try {
      await deleteAgendamento(itemToDelete.id)
      toast.success('Agendamento excluído.')
      setIsDeleteOpen(false)
      if (drawerItem && drawerItem.id === itemToDelete.id) {
        setDrawerOpen(false)
      }
      fetchData()
    } catch (err) {
      toast.error('Erro ao excluir agendamento.')
    }
  }

  // Atualizar status inline no drawer
  const handleUpdateStatusInline = async (newStatus: AgendamentoStatus) => {
    if (!drawerItem) return
    try {
      await updateAgendamento(drawerItem.id, { status: newStatus })
      setDrawerItem((prev) => (prev ? { ...prev, status: newStatus } : null))
      toast.success(`Status alterado para ${newStatus}`)
      fetchData()
    } catch (err) {
      toast.error('Falha ao atualizar status.')
    }
  }

  // Abrir Drawer de detalhes
  const openDetailDrawer = (item: AgendamentoRecord) => {
    setDrawerItem(item)
    setDrawerOpen(true)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Topo da Página */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C4A2E] tracking-tight">
            Agenda de Serviços
          </h1>
          <p className="text-sm text-[#4A5A4E] mt-1">
            Planejamento de visitas técnicas, montagens de timber framing e entregas.
          </p>
        </div>

        <Button
          onClick={() => openFormModal()}
          className="bg-[#2D7A4D] hover:bg-[#245E3C] text-white shadow-sm font-semibold"
        >
          <Plus className="w-4 h-4 mr-2" />
          Novo Agendamento
        </Button>
      </div>

      {/* Grid: Calendário (Esquerda) e Painel do Dia (Direita) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar do Calendário (4 colunas no lg) */}
        <Card className="lg:col-span-5 xl:col-span-4 border-[#E3EFE7] bg-white rounded-xl shadow-sm">
          <CardHeader className="pb-3 border-b border-[#E3EFE7]">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-base text-[#1C4A2E] capitalize">
                {monthName}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handlePrevMonth}
                  className="h-8 w-8 border-[#E3EFE7] text-[#2B3A2E]"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleGoToday}
                  className="h-8 px-2.5 text-xs font-semibold border-[#E3EFE7] text-[#2D7A4D] hover:bg-emerald-50"
                >
                  Hoje
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleNextMonth}
                  className="h-8 w-8 border-[#E3EFE7] text-[#2B3A2E]"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-4 pb-5">
            {/* Dias da semana */}
            <div className="grid grid-cols-7 text-center text-xs font-bold text-[#4A5A4E] mb-2 uppercase tracking-wider">
              <span>Dom</span>
              <span>Seg</span>
              <span>Ter</span>
              <span>Qua</span>
              <span>Qui</span>
              <span>Sex</span>
              <span>Sáb</span>
            </div>

            {/* Grid dos Dias */}
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((item, idx) => {
                if (!item) {
                  return <div key={`empty-${idx}`} className="h-10" />
                }

                return (
                  <button
                    key={item.dateStr}
                    type="button"
                    onClick={() => handleSelectDate(item.dateStr)}
                    className={`h-10 rounded-lg flex flex-col items-center justify-center relative font-medium text-xs transition-all ${
                      item.isSelected
                        ? 'bg-[#2D7A4D] text-white font-bold shadow-sm'
                        : item.isToday
                          ? 'bg-[#D9EFE3] text-[#1C4A2E] font-bold border border-[#2D7A4D]'
                          : 'hover:bg-[#F5F8F6] text-[#2B3A2E]'
                    }`}
                  >
                    <span>{item.dayNumber}</span>
                    {item.hasEvent && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                          item.isSelected ? 'bg-white' : 'bg-[#2D7A4D]'
                        }`}
                      />
                    )}
                  </button>
                )
              })}
            </div>

            <div className="mt-5 pt-4 border-t border-[#E3EFE7] flex items-center justify-between text-xs text-[#4A5A4E]">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#2D7A4D]" />
                <span>Dia com compromisso</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-md bg-[#D9EFE3] border border-[#2D7A4D]" />
                <span>Hoje</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Painel do Dia Selecionado (7 colunas no lg) */}
        <Card className="lg:col-span-7 xl:col-span-8 border-[#E3EFE7] bg-white rounded-xl shadow-sm min-h-[460px] flex flex-col">
          <CardHeader className="border-b border-[#E3EFE7] pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-lg font-bold text-[#1C4A2E] flex items-center gap-2">
                  <CalendarIcon className="w-5 h-5 text-[#2D7A4D]" />
                  <span>{formatDateBR(selectedDate)}</span>
                </CardTitle>
                <p className="text-xs text-[#4A5A4E] mt-0.5">
                  {agendamentosDoDia.length}{' '}
                  {agendamentosDoDia.length === 1
                    ? 'compromisso agendado'
                    : 'compromissos agendados'}
                </p>
              </div>

              {/* Filtros de status do dia */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
                {(['todos', 'confirmado', 'pendente', 'concluido', 'cancelado'] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize transition-colors whitespace-nowrap ${
                        statusFilter === st
                          ? 'bg-[#1C4A2E] text-white'
                          : 'bg-gray-100 text-[#4A5A4E] hover:bg-gray-200'
                      }`}
                    >
                      {st}
                    </button>
                  ),
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex-1 p-5">
            {isLoading ? (
              <div className="py-16 text-center text-[#4A5A4E]">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#2D7A4D] mb-3" />
                <p className="text-sm font-medium">Carregando compromissos...</p>
              </div>
            ) : agendamentosDoDia.length === 0 ? (
              <div className="py-16 text-center text-[#4A5A4E] flex flex-col items-center justify-center">
                <div className="w-14 h-14 rounded-full bg-emerald-50 text-[#2D7A4D] flex items-center justify-center mb-3">
                  <CalendarDays className="w-7 h-7" />
                </div>
                <h4 className="font-bold text-[#1C4A2E] text-base">
                  Nenhum compromisso para este dia.
                </h4>
                <p className="text-xs text-[#4A5A4E] mt-1 max-w-xs">
                  Aproveite para agendar uma nova visita técnica ou reunião de alinhamento com seu
                  cliente.
                </p>
                <Button
                  onClick={() => openFormModal()}
                  className="mt-4 bg-[#2D7A4D] hover:bg-[#245E3C] text-white text-xs font-semibold"
                >
                  <Plus className="w-4 h-4 mr-1.5" />
                  Agendar para este dia
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {agendamentosDoDia.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => openDetailDrawer(item)}
                    className="p-3.5 sm:p-4 rounded-xl border border-[#E3EFE7] bg-white hover:border-[#2D7A4D] transition-all hover:shadow-xs cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                      {/* Bloco de Horário */}
                      <div className="w-16 py-2 px-1 bg-[#D9EFE3] text-[#1C4A2E] rounded-lg text-center font-extrabold text-sm flex-shrink-0 flex items-center justify-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#2D7A4D]" />
                        <span>{item.horario}</span>
                      </div>

                      <div className="min-w-0">
                        <h4 className="font-bold text-sm text-[#1C4A2E] group-hover:text-[#2D7A4D] transition-colors truncate">
                          {item.titulo}
                        </h4>
                        <p className="text-xs text-[#4A5A4E] flex items-center gap-1.5 mt-0.5 truncate">
                          <User className="w-3 h-3 text-[#2D7A4D] flex-shrink-0" />
                          <span className="font-medium text-[#2B3A2E]">
                            {item.expand?.cliente?.nome || 'Cliente não identificado'}
                          </span>
                          {item.expand?.cliente?.empresa && (
                            <span className="text-gray-400 truncate">
                              • {item.expand?.cliente?.empresa}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2.5 pt-2 sm:pt-0 border-t sm:border-0 border-gray-100">
                      <Badge
                        variant="secondary"
                        className={`text-xs capitalize font-semibold ${
                          item.status === 'confirmado'
                            ? 'bg-emerald-100 text-[#2D7A4D] border-emerald-200'
                            : item.status === 'pendente'
                              ? 'bg-amber-100 text-[#D97706] border-amber-200'
                              : item.status === 'concluido'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-red-100 text-[#D9534F]'
                        }`}
                      >
                        {item.status}
                      </Badge>

                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openFormModal(item)}
                          className="h-8 w-8 text-[#4A5A4E] hover:text-[#2D7A4D] hover:bg-emerald-50"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => confirmDelete(item)}
                          className="h-8 w-8 text-[#4A5A4E] hover:text-[#D9534F] hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modal Formulário Novo/Editar Agendamento */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-lg bg-white border-[#E3EFE7]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-[#1C4A2E]">
              {editingItem ? 'Editar Agendamento' : 'Novo Agendamento'}
            </DialogTitle>
            <DialogDescription className="text-sm text-[#4A5A4E]">
              Registre a data, cliente e detalhes do compromisso.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4 pt-2">
            <div className="space-y-1">
              <Label htmlFor="clienteSelect" className="text-xs font-semibold text-[#2B3A2E]">
                Cliente Vinculado *
              </Label>
              <Select value={formClienteId} onValueChange={(val) => setFormClienteId(val)}>
                <SelectTrigger className="border-[#E3EFE7] focus:ring-[#2D7A4D] bg-white">
                  <SelectValue placeholder="Selecione o cliente" />
                </SelectTrigger>
                <SelectContent className="bg-white max-h-56">
                  {clientes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.nome} {c.empresa ? `(${c.empresa})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {formErrors.cliente && (
                <p className="text-xs text-[#D9534F] font-medium">{formErrors.cliente}</p>
              )}
            </div>

            <div className="space-y-1">
              <Label htmlFor="titulo" className="text-xs font-semibold text-[#2B3A2E]">
                Título / Finalidade do Agendamento *
              </Label>
              <Input
                id="titulo"
                value={formTitulo}
                onChange={(e) => setFormTitulo(e.target.value)}
                placeholder="ex: Medição de vigas estruturais e fundação"
                className={`border-[#E3EFE7] focus-visible:ring-[#2D7A4D] ${
                  formErrors.titulo ? 'border-[#D9534F]' : ''
                }`}
              />
              {formErrors.titulo && (
                <p className="text-xs text-[#D9534F] font-medium">{formErrors.titulo}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="data" className="text-xs font-semibold text-[#2B3A2E]">
                  Data do Compromisso *
                </Label>
                <Input
                  id="data"
                  type="date"
                  value={formData}
                  onChange={(e) => setFormData(e.target.value)}
                  className={`border-[#E3EFE7] focus-visible:ring-[#2D7A4D] ${
                    formErrors.data ? 'border-[#D9534F]' : ''
                  }`}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="horario" className="text-xs font-semibold text-[#2B3A2E]">
                  Horário (HH:mm) *
                </Label>
                <Input
                  id="horario"
                  type="time"
                  value={formHorario}
                  onChange={(e) => setFormHorario(e.target.value)}
                  className={`border-[#E3EFE7] focus-visible:ring-[#2D7A4D] ${
                    formErrors.horario ? 'border-[#D9534F]' : ''
                  }`}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="status" className="text-xs font-semibold text-[#2B3A2E]">
                Status do Agendamento
              </Label>
              <Select
                value={formStatus}
                onValueChange={(val: AgendamentoStatus) => setFormStatus(val)}
              >
                <SelectTrigger className="border-[#E3EFE7] focus:ring-[#2D7A4D] bg-white">
                  <SelectValue placeholder="Selecione o status" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="confirmado">Confirmado</SelectItem>
                  <SelectItem value="pendente">Pendente de Confirmação</SelectItem>
                  <SelectItem value="concluido">Concluído</SelectItem>
                  <SelectItem value="cancelado">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="observacoes" className="text-xs font-semibold text-[#2B3A2E]">
                Observações / Orientações para a Equipe
              </Label>
              <Textarea
                id="observacoes"
                value={formObservacoes}
                onChange={(e) => setFormObservacoes(e.target.value)}
                placeholder="Ex: levar trena a laser, conferir pontos elétricos do pilar..."
                rows={3}
                className="border-[#E3EFE7] focus-visible:ring-[#2D7A4D]"
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsFormOpen(false)}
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
                  'Salvar Compromisso'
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
              Excluir Agendamento
            </DialogTitle>
            <DialogDescription className="text-sm text-[#4A5A4E] pt-2">
              Deseja realmente remover o agendamento <strong>"{itemToDelete?.titulo}"</strong>?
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
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Drawer de Detalhes do Agendamento */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-md bg-white border-l border-[#E3EFE7] p-6 overflow-y-auto"
        >
          {drawerItem && (
            <div className="space-y-6">
              <div className="border-b border-[#E3EFE7] pb-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#2D7A4D]">
                  Detalhes do Compromisso
                </span>
                <SheetTitle className="text-xl font-extrabold text-[#1C4A2E] mt-1">
                  {drawerItem.titulo}
                </SheetTitle>
                <SheetDescription className="text-xs text-[#4A5A4E] mt-1">
                  Criado em {formatDateBR(drawerItem.created)}
                </SheetDescription>
              </div>

              {/* Status Inline Editável */}
              <div className="p-3 bg-[#F5F8F6] rounded-xl border border-[#E3EFE7] space-y-1.5">
                <span className="text-xs font-bold text-[#2B3A2E]">
                  Status do Agendamento (alteração rápida)
                </span>
                <Select
                  value={drawerItem.status}
                  onValueChange={(val: AgendamentoStatus) => handleUpdateStatusInline(val)}
                >
                  <SelectTrigger className="bg-white border-[#E3EFE7]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="confirmado">Confirmado</SelectItem>
                    <SelectItem value="pendente">Pendente de Confirmação</SelectItem>
                    <SelectItem value="concluido">Concluído</SelectItem>
                    <SelectItem value="cancelado">Cancelado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Dados Principais */}
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-lg border border-[#E3EFE7]">
                  <span className="font-semibold text-gray-400 block mb-1">Cliente Vinculado</span>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-sm text-[#1C4A2E]">
                        {drawerItem.expand?.cliente?.nome || 'Cliente não identificado'}
                      </p>
                      {drawerItem.expand?.cliente?.telefone && (
                        <p className="text-gray-500">{drawerItem.expand.cliente.telefone}</p>
                      )}
                    </div>
                    {drawerItem.cliente && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setDrawerOpen(false)
                          navigate(`/clientes?cliente=${drawerItem.cliente}`)
                        }}
                        className="text-xs text-[#2D7A4D] font-semibold hover:underline"
                      >
                        Ver Cliente →
                      </Button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg border border-[#E3EFE7]">
                    <span className="font-semibold text-gray-400 block mb-1">Data</span>
                    <p className="font-bold text-sm text-[#1C4A2E]">
                      {formatDateBR(drawerItem.data)}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-[#E3EFE7]">
                    <span className="font-semibold text-gray-400 block mb-1">Horário</span>
                    <p className="font-bold text-sm text-[#1C4A2E]">{drawerItem.horario}</p>
                  </div>
                </div>

                {drawerItem.observacoes && (
                  <div className="p-3 rounded-lg border border-[#E3EFE7]">
                    <span className="font-semibold text-gray-400 block mb-1">Observações</span>
                    <div
                      className="text-[#4A5A4E] leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: drawerItem.observacoes }}
                    />
                  </div>
                )}
              </div>

              {/* Ações do Drawer */}
              <div className="pt-4 border-t border-[#E3EFE7] flex items-center justify-between gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setDrawerOpen(false)
                    openFormModal(drawerItem)
                  }}
                  className="flex-1 border-[#E3EFE7] text-[#2B3A2E]"
                >
                  <Edit2 className="w-3.5 h-3.5 mr-1.5 text-[#2D7A4D]" />
                  Editar Completo
                </Button>
                <Button
                  variant="outline"
                  onClick={() => confirmDelete(drawerItem)}
                  className="border-red-200 text-[#D9534F] hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
