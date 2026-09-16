import type { RecordModel } from 'pocketbase'

export interface UserRecord extends RecordModel {
  email: string
  name: string
  avatar?: string
}

export type ClienteStatus = 'ativo' | 'inativo' | 'prospecto'

export interface ClienteRecord extends RecordModel {
  nome: string
  email: string
  telefone: string
  empresa?: string
  status: ClienteStatus
  endereco?: string
  observacoes?: string
}

export type AgendamentoStatus = 'pendente' | 'confirmado' | 'concluido' | 'cancelado'

export interface AgendamentoRecord extends RecordModel {
  cliente: string
  titulo: string
  data: string
  horario: string
  status: AgendamentoStatus
  observacoes?: string
  expand?: {
    cliente?: ClienteRecord
  }
}

export type OrcamentoStatus = 'rascunho' | 'enviado' | 'aprovado' | 'rejeitado'

export interface OrcamentoRecord extends RecordModel {
  cliente: string
  descricao: string
  valor: number
  status: OrcamentoStatus
  data_criacao: string
  expand?: {
    cliente?: ClienteRecord
  }
}

export type ContaStatus = 'pendente' | 'pago' | 'atrasado'

export interface ContaReceberRecord extends RecordModel {
  cliente?: string
  descricao: string
  valor: number
  data_vencimento: string
  status: ContaStatus
  data_pagamento?: string
  expand?: {
    cliente?: ClienteRecord
  }
}

export interface ContaPagarRecord extends RecordModel {
  fornecedor: string
  descricao: string
  valor: number
  data_vencimento: string
  status: ContaStatus
  data_pagamento?: string
}

export type AtividadeTipo =
  | 'cliente_criado'
  | 'orcamento_aprovado'
  | 'orcamento_criado'
  | 'agendamento_criado'
  | 'agendamento_atualizado'
  | 'conta_paga'
  | 'conta_criada'

export interface AtividadeRecord extends RecordModel {
  tipo: AtividadeTipo
  descricao: string
  cliente?: string
  expand?: {
    cliente?: ClienteRecord
  }
}
