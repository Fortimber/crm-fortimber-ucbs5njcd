import pb from '@/lib/pocketbase/client'
import type { AgendamentoRecord } from '@/types/crm'

export async function getAgendamentos(
  filter?: string,
  sort = 'data,horario',
): Promise<AgendamentoRecord[]> {
  return pb.collection('agendamentos').getFullList<AgendamentoRecord>({
    filter,
    sort,
    expand: 'cliente',
  })
}

export async function createAgendamento(
  data: Partial<AgendamentoRecord>,
): Promise<AgendamentoRecord> {
  return pb.collection('agendamentos').create<AgendamentoRecord>(data)
}

export async function updateAgendamento(
  id: string,
  data: Partial<AgendamentoRecord>,
): Promise<AgendamentoRecord> {
  return pb.collection('agendamentos').update<AgendamentoRecord>(id, data)
}

export async function deleteAgendamento(id: string): Promise<boolean> {
  return pb.collection('agendamentos').delete(id)
}
