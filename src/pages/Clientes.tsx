import React, { useEffect, useState, useMemo, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useRealtime } from '@/hooks/use-realtime'
import { getClientes, createCliente, updateCliente, deleteCliente } from '@/services/clientes'
import { getOrcamentos } from '@/services/orcamentos'
import { getAgendamentos } from '@/services/agendamentos'
import { getContasReceber } from '@/services/financeiro'
import type {
  ClienteRecord,
  ClienteStatus,
  OrcamentoRecord,
  AgendamentoRecord,
  ContaReceberRecord,
} from '@/types/crm'
import {
  formatCurrencyBRL,
  formatDateBR,
  formatRelativeTime,
  maskPhone,
  getInitials,
} from '@/lib/formatters'
import { extractFieldErrors } from '@/lib/pocketbase/errors'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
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
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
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
  Search,
  Plus,
  Edit2,
  Trash2,
  Building,
  Mail,
  Phone,
  MapPin,
  Calendar,
  FileText,
  DollarSign,
  ArrowUpDown,
  UserCheck,
  ChevronRight,
  Loader2,
} from 'lucide-react'

export default function ClientesPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [clientes, setClientes] = useState<ClienteRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<'todos' | ClienteStatus>('todos')
  const [sortField, setSortField] = useState<'nome' | 'status' | 'created'>('nome')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')

  // Modais e Drawer
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [selectedCliente, setSelectedCliente] = useState<ClienteRecord | null>(null)
  const [clienteToDelete, setClienteToDelete] = useState<ClienteRecord | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerCliente, setDrawerCliente] = useState<ClienteRecord | null>(null)

  // Dados do drawer (orçamentos, agenda, contas)
  const [drawerOrcamentos, setDrawerOrcamentos] = useState<OrcamentoRecord[]>([])
  const [drawerAgendamentos, setDrawerAgendamentos] = useState<AgendamentoRecord[]>([])
  const [drawerContas, setDrawerContas] = useState<ContaReceberRecord[]>([])
  const [drawerLoading, setDrawerLoading] = useState(false)

  // Formulário de cliente
  const [formNome, setFormNome] = useState('')
  const [formEmail, setFormEmail] = useState('')
  const [formTelefone, setFormTelefone] = useState('')
  const [formEmpresa, setFormEmpresa] = useState('')
  const [formStatus, setFormStatus] = useState<ClienteStatus>('prospecto')
  const [formEndereco, setFormEndereco] = useState('')
  const [formObservacoes, setFormObservacoes] = useState('')
  const [formSubmitting, setFormSubmitting] = useState(false)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  // Carregar lista de clientes
  const fetchClientes = useCallback(async () => {
    try {
      const data = await getClientes()
      setClientes(data)
    } catch (err) {
      console.error(err)
      toast.error('Erro ao buscar clientes')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchClientes()
  }, [fetchClientes])

  // Real-time clientes
  useRealtime<ClienteRecord>('clientes', () => {
    fetchClientes()
  })

  // Checar query param ?cliente=ID
  useEffect(() => {
    const clienteIdParam = searchParams.get('cliente')
    if (clienteIdParam && clientes.length > 0) {
      const found = clientes.find((c) => c.id === clienteIdParam)
      if (found) {
        openDrawer(found)
      }
    }
  }, [searchParams, clientes])

  // Abrir modal de criação/edição
  const openFormModal = (cliente?: ClienteRecord) => {
    setFormErrors({})
    if (cliente) {
      setSelectedCliente(cliente)
      setFormNome(cliente.nome)
      setFormEmail(cliente.email)
      setFormTelefone(cliente.telefone)
      setFormEmpresa(cliente.empresa || '')
      setFormStatus(cliente.status)
      setFormEndereco(cliente.endereco || '')
      setFormObservacoes(cliente.observacoes ? cliente.observacoes.replace(/<[^>]+>/g, '') : '')
    } else {
      setSelectedCliente(null)
      setFormNome('')
      setFormEmail('')
      setFormTelefone('')
      setFormEmpresa('')
      setFormStatus('prospecto')
      setFormEndereco('')
      setFormObservacoes('')
    }
    setIsFormOpen(true)
  }

  // Submeter formulário de cliente
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormErrors({})

    const errors: Record<string, string> = {}
    if (!formNome.trim()) errors.nome = 'Nome é obrigatório.'
    if (!formEmail.trim()) {
      errors.email = 'Email é obrigatório.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formEmail)) {
      errors.email = 'Formato de email inválido.'
    }
    if (!formTelefone.trim()) errors.telefone = 'Telefone é obrigatório.'

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }

    setFormSubmitting(true)
    try {
      const payload: Partial<ClienteRecord> = {
        nome: formNome.trim(),
        email: formEmail.trim(),
        telefone: formTelefone.trim(),
        empresa: formEmpresa.trim(),
        status: formStatus,
        endereco: formEndereco.trim(),
        observacoes: formObservacoes.trim() ? `<p>${formObservacoes.trim()}</p>` : '',
      }

      if (selectedCliente) {
        await updateCliente(selectedCliente.id, payload)
        toast.success('Cliente atualizado com sucesso!')
        if (drawerCliente && drawerCliente.id === selectedCliente.id) {
          setDrawerCliente((prev) => (prev ? { ...prev, ...payload } : null))
        }
      } else {
        await createCliente(payload)
        toast.success('Cliente cadastrado com sucesso!')
      }
      setIsFormOpen(false)
      fetchClientes()
    } catch (err: any) {
      const extracted = extractFieldErrors(err)
      if (Object.keys(extracted).length > 0) {
        setFormErrors(extracted)
      } else {
        toast.error(err?.message || 'Erro ao salvar cliente.')
      }
    } finally {
      setFormSubmitting(false)
    }
  }

  // Excluir cliente
  const confirmDelete = (cliente: ClienteRecord) => {
    setClienteToDelete(cliente)
    setIsDeleteOpen(true)
  }

  const handleDelete = async () => {
    if (!clienteToDelete) return
    try {
      await deleteCliente(clienteToDelete.id)
      toast.success('Cliente excluído com sucesso.')
      setIsDeleteOpen(false)
      if (drawerCliente && drawerCliente.id === clienteToDelete.id) {
        setDrawerOpen(false)
      }
      fetchClientes()
    } catch (err: any) {
      toast.error('Não foi possível excluir o cliente. Verifique se ele possui vínculos.')
    }
  }

  // Abrir Drawer de detalhes
  const openDrawer = async (cliente: ClienteRecord) => {
    setDrawerCliente(cliente)
    setDrawerOpen(true)
    setDrawerLoading(true)
    try {
      const [orcs, ags, cts] = await Promise.all([
        getOrcamentos(`cliente = '${cliente.id}'`),
        getAgendamentos(`cliente = '${cliente.id}'`),
        getContasReceber(`cliente = '${cliente.id}'`),
      ])
      setDrawerOrcamentos(orcs)
      setDrawerAgendamentos(ags)
      setDrawerContas(cts)
    } catch (err) {
      console.error('Erro ao carregar relações do cliente:', err)
    } finally {
      setDrawerLoading(false)
    }
  }

  // Filtragem e ordenação em memória
  const filteredClientes = useMemo(() => {
    return clientes
      .filter((c) => {
        const matchesStatus = statusFilter === 'todos' || c.status === statusFilter
        const term = searchTerm.toLowerCase().trim()
        const matchesSearch =
          !term ||
          c.nome.toLowerCase().includes(term) ||
          c.email.toLowerCase().includes(term) ||
          c.telefone.includes(term) ||
          (c.empresa && c.empresa.toLowerCase().includes(term))
        return matchesStatus && matchesSearch
      })
      .sort((a, b) => {
        let valA = a[sortField] || ''
        let valB = b[sortField] || ''
        if (sortField === 'created') {
          valA = new Date(a.created).getTime()
          valB = new Date(b.created).getTime()
        }
        if (valA < valB) return sortOrder === 'asc' ? -1 : 1
        if (valA > valB) return sortOrder === 'asc' ? 1 : -1
        return 0
      })
  }, [clientes, statusFilter, searchTerm, sortField, sortOrder])

  // Contagens para os chips
  const countTodos = clientes.length
  const countAtivo = clientes.filter((c) => c.status === 'ativo').length
  const countProspecto = clientes.filter((c) => c.status === 'prospecto').length
  const countInativo = clientes.filter((c) => c.status === 'inativo').length

  const handleSort = (field: 'nome' | 'status' | 'created') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortOrder('asc')
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C4A2E] tracking-tight">
            Gestão de Clientes
          </h1>
          <p className="text-sm text-[#4A5A4E] mt-1">
            Total de {countTodos} contatos e empresas cadastradas no CRM.
          </p>
        </div>

        <Button
          onClick={() => openFormModal()}
          className="bg-[#2D7A4D] hover:bg-[#245E3C] text-white shadow-sm font-semibold"
        >
          <Plus className="w-4 h-4 mr-2" />
          Novo Cliente
        </Button>
      </div>

      {/* Barra de Busca + Chips de Filtro */}
      <div className="bg-white p-4 rounded-xl border border-[#E3EFE7] shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
          {/* Campo de Busca */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Buscar por nome, email, telefone ou empresa..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 h-10 border-[#E3EFE7] focus-visible:ring-[#2D7A4D] bg-[#F5F8F6]/50"
            />
          </div>

          {/* Chips de Status */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              type="button"
              onClick={() => setStatusFilter('todos')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                statusFilter === 'todos'
                  ? 'bg-[#1C4A2E] text-white'
                  : 'bg-gray-100 text-[#4A5A4E] hover:bg-gray-200'
              }`}
            >
              Todos <span className="opacity-70">({countTodos})</span>
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('ativo')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                statusFilter === 'ativo'
                  ? 'bg-[#2D7A4D] text-white'
                  : 'bg-emerald-50 text-[#2D7A4D] hover:bg-emerald-100'
              }`}
            >
              Ativos <span className="opacity-70">({countAtivo})</span>
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('prospecto')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                statusFilter === 'prospecto'
                  ? 'bg-[#D97706] text-white'
                  : 'bg-amber-50 text-[#D97706] hover:bg-amber-100'
              }`}
            >
              Prospectos <span className="opacity-70">({countProspecto})</span>
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('inativo')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                statusFilter === 'inativo'
                  ? 'bg-gray-700 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Inativos <span className="opacity-70">({countInativo})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabela Desktop & Tablet / Cards no Mobile */}
      {isLoading ? (
        <div className="bg-white rounded-xl border border-[#E3EFE7] p-12 text-center text-[#4A5A4E]">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#2D7A4D] mb-3" />
          <p className="text-sm font-medium">Carregando lista de clientes...</p>
        </div>
      ) : filteredClientes.length === 0 ? (
        /* Empty State */
        <div className="bg-white rounded-xl border border-[#E3EFE7] p-12 text-center text-[#4A5A4E]">
          <div className="w-16 h-16 rounded-full bg-[#D9EFE3] text-[#2D7A4D] flex items-center justify-center mx-auto mb-4">
            <UserCheck className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-[#1C4A2E]">Nenhum cliente encontrado</h3>
          <p className="text-sm mt-1 max-w-sm mx-auto text-[#4A5A4E]">
            {searchTerm || statusFilter !== 'todos'
              ? 'Tente ajustar os filtros ou o termo de busca para localizar outros contatos.'
              : 'Comece adicionando o primeiro cliente da sua madeireira.'}
          </p>
          <Button
            onClick={() => openFormModal()}
            className="mt-5 bg-[#2D7A4D] hover:bg-[#245E3C] text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            Cadastrar Cliente
          </Button>
        </div>
      ) : (
        <>
          {/* Tabela Desktop (hidden em telas < md) */}
          <div className="hidden md:block bg-white rounded-xl border border-[#E3EFE7] shadow-sm overflow-hidden">
            <Table>
              <TableHeader className="bg-[#F5F8F6]">
                <TableRow className="border-[#E3EFE7]">
                  <TableHead
                    className="cursor-pointer font-bold text-[#2B3A2E]"
                    onClick={() => handleSort('nome')}
                  >
                    <div className="flex items-center gap-1.5">
                      Nome / Empresa
                      <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
                    </div>
                  </TableHead>
                  <TableHead className="font-bold text-[#2B3A2E]">Contato</TableHead>
                  <TableHead
                    className="cursor-pointer font-bold text-[#2B3A2E]"
                    onClick={() => handleSort('status')}
                  >
                    <div className="flex items-center gap-1.5">
                      Status
                      <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer font-bold text-[#2B3A2E]"
                    onClick={() => handleSort('created')}
                  >
                    <div className="flex items-center gap-1.5">
                      Cadastrado
                      <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
                    </div>
                  </TableHead>
                  <TableHead className="text-right font-bold text-[#2B3A2E]">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClientes.map((cliente) => (
                  <TableRow
                    key={cliente.id}
                    className="border-[#E3EFE7] hover:bg-[#F5F8F6]/60 transition-colors"
                  >
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => openDrawer(cliente)}
                        className="flex items-center gap-3 text-left group"
                      >
                        <div className="w-10 h-10 rounded-full bg-[#D9EFE3] text-[#2D7A4D] font-bold text-xs flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                          {getInitials(cliente.nome)}
                        </div>
                        <div>
                          <p className="font-bold text-sm text-[#1C4A2E] group-hover:text-[#2D7A4D] transition-colors">
                            {cliente.nome}
                          </p>
                          {cliente.empresa && (
                            <p className="text-xs text-[#4A5A4E] flex items-center gap-1">
                              <Building className="w-3 h-3 text-gray-400" />
                              {cliente.empresa}
                            </p>
                          )}
                        </div>
                      </button>
                    </TableCell>

                    <TableCell>
                      <div className="space-y-0.5 text-xs">
                        <p className="text-[#2B3A2E] font-medium flex items-center gap-1.5">
                          <Mail className="w-3 h-3 text-gray-400" />
                          {cliente.email}
                        </p>
                        <p className="text-[#4A5A4E] flex items-center gap-1.5">
                          <Phone className="w-3 h-3 text-gray-400" />
                          {cliente.telefone}
                        </p>
                      </div>
                    </TableCell>

                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={`text-xs capitalize font-semibold ${
                          cliente.status === 'ativo'
                            ? 'bg-emerald-100 text-[#2D7A4D] border-emerald-200'
                            : cliente.status === 'prospecto'
                              ? 'bg-amber-100 text-[#D97706] border-amber-200'
                              : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {cliente.status}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-xs text-[#4A5A4E]">
                      {formatDateBR(cliente.created)}
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openFormModal(cliente)}
                          className="h-8 w-8 text-[#4A5A4E] hover:text-[#2D7A4D] hover:bg-emerald-50"
                          title="Editar cliente"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => confirmDelete(cliente)}
                          className="h-8 w-8 text-[#4A5A4E] hover:text-[#D9534F] hover:bg-red-50"
                          title="Excluir cliente"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Cards Mobile (visível apenas em telas < md) */}
          <div className="md:hidden space-y-3">
            {filteredClientes.map((cliente) => (
              <Card
                key={cliente.id}
                className="border-[#E3EFE7] bg-white rounded-xl shadow-sm p-4 space-y-3"
              >
                <div
                  onClick={() => openDrawer(cliente)}
                  className="flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#D9EFE3] text-[#2D7A4D] font-bold text-xs flex items-center justify-center flex-shrink-0">
                      {getInitials(cliente.nome)}
                    </div>
                    <div>
                      <p className="font-bold text-sm text-[#1C4A2E]">{cliente.nome}</p>
                      {cliente.empresa && (
                        <p className="text-xs text-[#4A5A4E]">{cliente.empresa}</p>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </div>

                <div className="pt-2 border-t border-[#E3EFE7] text-xs space-y-1 text-[#4A5A4E]">
                  <p className="flex items-center gap-1.5">
                    <Mail className="w-3 h-3 text-gray-400" />
                    {cliente.email}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Phone className="w-3 h-3 text-gray-400" />
                    {cliente.telefone}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <Badge
                    variant="secondary"
                    className={`text-xs capitalize font-semibold ${
                      cliente.status === 'ativo'
                        ? 'bg-emerald-100 text-[#2D7A4D] border-emerald-200'
                        : cliente.status === 'prospecto'
                          ? 'bg-amber-100 text-[#D97706] border-amber-200'
                          : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {cliente.status}
                  </Badge>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openFormModal(cliente)}
                      className="h-8 border-[#E3EFE7] text-xs text-[#2B3A2E]"
                    >
                      <Edit2 className="w-3.5 h-3.5 mr-1" />
                      Editar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => confirmDelete(cliente)}
                      className="h-8 border-red-200 text-xs text-[#D9534F] hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* Modal Form Cliente (Novo / Editar) */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-lg bg-white border-[#E3EFE7] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-[#1C4A2E]">
              {selectedCliente ? 'Editar Cliente' : 'Novo Cliente'}
            </DialogTitle>
            <DialogDescription className="text-sm text-[#4A5A4E]">
              Preencha as informações para registrar o contato na base Fortimber.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleFormSubmit} className="space-y-4 pt-2">
            <div className="space-y-1">
              <Label htmlFor="nome" className="text-xs font-semibold text-[#2B3A2E]">
                Nome Completo *
              </Label>
              <Input
                id="nome"
                value={formNome}
                onChange={(e) => setFormNome(e.target.value)}
                placeholder="ex: João Pereira"
                className={`border-[#E3EFE7] focus-visible:ring-[#2D7A4D] ${
                  formErrors.nome ? 'border-[#D9534F]' : ''
                }`}
              />
              {formErrors.nome && (
                <p className="text-xs text-[#D9534F] font-medium">{formErrors.nome}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="email" className="text-xs font-semibold text-[#2B3A2E]">
                  Email *
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="joao@exemplo.com.br"
                  className={`border-[#E3EFE7] focus-visible:ring-[#2D7A4D] ${
                    formErrors.email ? 'border-[#D9534F]' : ''
                  }`}
                />
                {formErrors.email && (
                  <p className="text-xs text-[#D9534F] font-medium">{formErrors.email}</p>
                )}
              </div>

              <div className="space-y-1">
                <Label htmlFor="telefone" className="text-xs font-semibold text-[#2B3A2E]">
                  Telefone *
                </Label>
                <Input
                  id="telefone"
                  value={formTelefone}
                  onChange={(e) => setFormTelefone(maskPhone(e.target.value))}
                  placeholder="(11) 98765-4321"
                  className={`border-[#E3EFE7] focus-visible:ring-[#2D7A4D] ${
                    formErrors.telefone ? 'border-[#D9534F]' : ''
                  }`}
                />
                {formErrors.telefone && (
                  <p className="text-xs text-[#D9534F] font-medium">{formErrors.telefone}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="empresa" className="text-xs font-semibold text-[#2B3A2E]">
                  Empresa / Razão Social
                </Label>
                <Input
                  id="empresa"
                  value={formEmpresa}
                  onChange={(e) => setFormEmpresa(e.target.value)}
                  placeholder="ex: Silva Engenharia"
                  className="border-[#E3EFE7] focus-visible:ring-[#2D7A4D]"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="status" className="text-xs font-semibold text-[#2B3A2E]">
                  Status do Relacionamento
                </Label>
                <Select
                  value={formStatus}
                  onValueChange={(val: ClienteStatus) => setFormStatus(val)}
                >
                  <SelectTrigger className="border-[#E3EFE7] focus:ring-[#2D7A4D] bg-white">
                    <SelectValue placeholder="Selecione o status" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="prospecto">Prospecto (Em negociação)</SelectItem>
                    <SelectItem value="ativo">Ativo (Com projetos vigentes)</SelectItem>
                    <SelectItem value="inativo">Inativo (Sem obras recentes)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="endereco" className="text-xs font-semibold text-[#2B3A2E]">
                Endereço da Obra ou Sede
              </Label>
              <Input
                id="endereco"
                value={formEndereco}
                onChange={(e) => setFormEndereco(e.target.value)}
                placeholder="Rua, número, bairro, cidade - UF"
                className="border-[#E3EFE7] focus-visible:ring-[#2D7A4D]"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="observacoes" className="text-xs font-semibold text-[#2B3A2E]">
                Observações e Especificações
              </Label>
              <Textarea
                id="observacoes"
                value={formObservacoes}
                onChange={(e) => setFormObservacoes(e.target.value)}
                placeholder="Ex: preferência por MLC, prazos específicos, tipo de cobertura..."
                rows={3}
                className="border-[#E3EFE7] focus-visible:ring-[#2D7A4D]"
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0 pt-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsFormOpen(false)}
                className="border-[#E3EFE7] text-[#2B3A2E]"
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
                  'Salvar Cliente'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal de Exclusão */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="sm:max-w-md bg-white border-[#E3EFE7]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-[#D9534F]">
              Confirmar Exclusão
            </DialogTitle>
            <DialogDescription className="text-sm text-[#4A5A4E] pt-2">
              Tem certeza que deseja excluir o cliente <strong>{clienteToDelete?.nome}</strong>?
              Esta ação não pode ser desfeita e removerá seus registros associados.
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
              Excluir Definitivamente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Drawer Lateral */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-xl bg-white border-l border-[#E3EFE7] p-6 overflow-y-auto"
        >
          {drawerCliente && (
            <div className="space-y-6">
              {/* Header do Drawer */}
              <div className="flex items-start justify-between gap-4 border-b border-[#E3EFE7] pb-5">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#D9EFE3] text-[#2D7A4D] font-extrabold text-lg flex items-center justify-center flex-shrink-0 shadow-sm">
                    {getInitials(drawerCliente.nome)}
                  </div>
                  <div>
                    <SheetTitle className="text-xl font-extrabold text-[#1C4A2E]">
                      {drawerCliente.nome}
                    </SheetTitle>
                    <SheetDescription className="text-xs text-[#4A5A4E]">
                      {drawerCliente.empresa || 'Pessoa Física / Particular'}
                    </SheetDescription>
                    <div className="mt-1">
                      <Badge
                        variant="secondary"
                        className={`text-xs capitalize font-semibold ${
                          drawerCliente.status === 'ativo'
                            ? 'bg-emerald-100 text-[#2D7A4D] border-emerald-200'
                            : drawerCliente.status === 'prospecto'
                              ? 'bg-amber-100 text-[#D97706] border-amber-200'
                              : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {drawerCliente.status}
                      </Badge>
                    </div>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openFormModal(drawerCliente)}
                  className="border-[#E3EFE7] text-[#2B3A2E] hover:bg-[#F5F8F6]"
                >
                  <Edit2 className="w-3.5 h-3.5 mr-1 text-[#2D7A4D]" />
                  Editar
                </Button>
              </div>

              {/* Grid de Informações de Contato */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-[#F5F8F6] rounded-xl border border-[#E3EFE7] text-xs">
                <div className="space-y-1">
                  <span className="font-semibold text-gray-400 uppercase tracking-wider text-[10px]">
                    Email Corporativo
                  </span>
                  <p className="font-medium text-[#2B3A2E] break-all">{drawerCliente.email}</p>
                </div>

                <div className="space-y-1">
                  <span className="font-semibold text-gray-400 uppercase tracking-wider text-[10px]">
                    Telefone
                  </span>
                  <p className="font-medium text-[#2B3A2E]">{drawerCliente.telefone}</p>
                </div>

                {drawerCliente.endereco && (
                  <div className="space-y-1 sm:col-span-2">
                    <span className="font-semibold text-gray-400 uppercase tracking-wider text-[10px]">
                      Endereço Cadastrado
                    </span>
                    <p className="font-medium text-[#2B3A2E] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#2D7A4D] flex-shrink-0" />
                      {drawerCliente.endereco}
                    </p>
                  </div>
                )}

                {drawerCliente.observacoes && (
                  <div className="space-y-1 sm:col-span-2 pt-1 border-t border-[#E3EFE7]">
                    <span className="font-semibold text-gray-400 uppercase tracking-wider text-[10px]">
                      Observações Internas
                    </span>
                    <div
                      className="text-[#4A5A4E] text-xs leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: drawerCliente.observacoes }}
                    />
                  </div>
                )}
              </div>

              {/* Abas: Histórico (Orçamentos), Agenda (Agendamentos), Financeiro (Contas a Receber) */}
              <Tabs defaultValue="historico" className="w-full">
                <TabsList className="grid grid-cols-3 bg-[#F5F8F6] p-1 border border-[#E3EFE7] rounded-lg">
                  <TabsTrigger
                    value="historico"
                    className="text-xs data-[state=active]:bg-white data-[state=active]:text-[#1C4A2E] data-[state=active]:shadow-sm font-semibold"
                  >
                    Orçamentos ({drawerOrcamentos.length})
                  </TabsTrigger>
                  <TabsTrigger
                    value="agenda"
                    className="text-xs data-[state=active]:bg-white data-[state=active]:text-[#1C4A2E] data-[state=active]:shadow-sm font-semibold"
                  >
                    Agenda ({drawerAgendamentos.length})
                  </TabsTrigger>
                  <TabsTrigger
                    value="financeiro"
                    className="text-xs data-[state=active]:bg-white data-[state=active]:text-[#1C4A2E] data-[state=active]:shadow-sm font-semibold"
                  >
                    Financeiro ({drawerContas.length})
                  </TabsTrigger>
                </TabsList>

                {/* Aba Histórico de Orçamentos */}
                <TabsContent value="historico" className="pt-4 space-y-3">
                  {drawerLoading ? (
                    <div className="py-8 text-center text-xs text-gray-500">Carregando...</div>
                  ) : drawerOrcamentos.length === 0 ? (
                    <div className="py-8 text-center text-xs text-gray-500 bg-[#F5F8F6] rounded-lg border border-[#E3EFE7]">
                      Nenhum orçamento cadastrado para este cliente.
                    </div>
                  ) : (
                    drawerOrcamentos.map((o) => (
                      <div
                        key={o.id}
                        className="p-3 bg-white border border-[#E3EFE7] rounded-xl shadow-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <p className="font-bold text-xs text-[#1C4A2E] truncate pr-2">
                            {o.descricao}
                          </p>
                          <Badge
                            variant="secondary"
                            className={`text-[10px] capitalize ${
                              o.status === 'aprovado'
                                ? 'bg-emerald-100 text-[#2D7A4D]'
                                : o.status === 'enviado'
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {o.status}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between text-xs pt-1 border-t border-gray-100">
                          <span className="text-gray-500">
                            {formatDateBR(o.data_criacao || o.created)}
                          </span>
                          <span className="font-bold text-[#2D7A4D]">
                            {formatCurrencyBRL(o.valor)}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </TabsContent>

                {/* Aba Agenda */}
                <TabsContent value="agenda" className="pt-4 space-y-3">
                  {drawerLoading ? (
                    <div className="py-8 text-center text-xs text-gray-500">Carregando...</div>
                  ) : drawerAgendamentos.length === 0 ? (
                    <div className="py-8 text-center text-xs text-gray-500 bg-[#F5F8F6] rounded-lg border border-[#E3EFE7]">
                      Nenhum agendamento vinculado a este cliente.
                    </div>
                  ) : (
                    drawerAgendamentos.map((a) => {
                      const dayIso = a.data.includes('T') ? a.data.split('T')[0] : a.data
                      return (
                        <div
                          key={a.id}
                          onClick={() => {
                            setDrawerOpen(false)
                            navigate(`/agenda?data=${dayIso}`)
                          }}
                          className="p-3 bg-white border border-[#E3EFE7] rounded-xl shadow-xs space-y-1.5 cursor-pointer hover:border-[#2D7A4D] transition-colors"
                        >
                          <div className="flex items-center justify-between">
                            <p className="font-bold text-xs text-[#1C4A2E] truncate pr-2">
                              {a.titulo}
                            </p>
                            <Badge
                              variant="secondary"
                              className={`text-[10px] capitalize ${
                                a.status === 'confirmado'
                                  ? 'bg-emerald-100 text-[#2D7A4D]'
                                  : 'bg-amber-100 text-[#D97706]'
                              }`}
                            >
                              {a.status}
                            </Badge>
                          </div>
                          <div className="flex items-center justify-between text-xs text-gray-500 pt-1 border-t border-gray-100">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-[#2D7A4D]" />
                              {formatDateBR(a.data)} às {a.horario}
                            </span>
                            <span className="text-[11px] text-[#2D7A4D] font-medium hover:underline">
                              Ver na agenda →
                            </span>
                          </div>
                        </div>
                      )
                    })
                  )}
                </TabsContent>

                {/* Aba Financeiro */}
                <TabsContent value="financeiro" className="pt-4 space-y-3">
                  {drawerLoading ? (
                    <div className="py-8 text-center text-xs text-gray-500">Carregando...</div>
                  ) : drawerContas.length === 0 ? (
                    <div className="py-8 text-center text-xs text-gray-500 bg-[#F5F8F6] rounded-lg border border-[#E3EFE7]">
                      Nenhuma conta a receber associada a este cliente.
                    </div>
                  ) : (
                    drawerContas.map((c) => (
                      <div
                        key={c.id}
                        onClick={() => {
                          setDrawerOpen(false)
                          navigate('/financeiro?aba=receber')
                        }}
                        className="p-3 bg-white border border-[#E3EFE7] rounded-xl shadow-xs space-y-1.5 cursor-pointer hover:border-[#2D7A4D] transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <p className="font-bold text-xs text-[#1C4A2E] truncate pr-2">
                            {c.descricao}
                          </p>
                          <Badge
                            variant="secondary"
                            className={`text-[10px] capitalize ${
                              c.status === 'pago'
                                ? 'bg-emerald-100 text-[#2D7A4D]'
                                : c.status === 'atrasado'
                                  ? 'bg-red-100 text-[#D9534F]'
                                  : 'bg-amber-100 text-[#D97706]'
                            }`}
                          >
                            {c.status}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between text-xs pt-1 border-t border-gray-100">
                          <span className="text-gray-500">
                            Vencimento: {formatDateBR(c.data_vencimento)}
                          </span>
                          <span className="font-bold text-[#2B3A2E]">
                            {formatCurrencyBRL(c.valor)}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </TabsContent>
              </Tabs>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
