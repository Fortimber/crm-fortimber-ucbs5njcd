import pb from '@/lib/pocketbase/client'
import type { ContaReceberRecord, ContaPagarRecord } from '@/types/crm'

export async function getContasReceber(
  filter?: string,
  sort = 'data_vencimento',
): Promise<ContaReceberRecord[]> {
  return pb.collection('contas_receber').getFullList<ContaReceberRecord>({
    filter,
    sort,
    expand: 'cliente',
  })
}

export async function createContaReceber(
  data: Partial<ContaReceberRecord>,
): Promise<ContaReceberRecord> {
  return pb.collection('contas_receber').create<ContaReceberRecord>(data)
}

export async function updateContaReceber(
  id: string,
  data: Partial<ContaReceberRecord>,
): Promise<ContaReceberRecord> {
  return pb.collection('contas_receber').update<ContaReceberRecord>(id, data)
}

export async function deleteContaReceber(id: string): Promise<boolean> {
  return pb.collection('contas_receber').delete(id)
}

export async function getContasPagar(
  filter?: string,
  sort = 'data_vencimento',
): Promise<ContaPagarRecord[]> {
  return pb.collection('contas_pagar').getFullList<ContaPagarRecord>({
    filter,
    sort,
  })
}

export async function createContaPagar(data: Partial<ContaPagarRecord>): Promise<ContaPagarRecord> {
  return pb.collection('contas_pagar').create<ContaPagarRecord>(data)
}

export async function updateContaPagar(
  id: string,
  data: Partial<ContaPagarRecord>,
): Promise<ContaPagarRecord> {
  return pb.collection('contas_pagar').update<ContaPagarRecord>(id, data)
}

export async function deleteContaPagar(id: string): Promise<boolean> {
  return pb.collection('contas_pagar').delete(id)
}
