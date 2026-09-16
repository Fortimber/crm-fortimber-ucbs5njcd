import pb from '@/lib/pocketbase/client'
import type { OrcamentoRecord } from '@/types/crm'

export async function getOrcamentos(
  filter?: string,
  sort = '-data_criacao',
): Promise<OrcamentoRecord[]> {
  return pb.collection('orcamentos').getFullList<OrcamentoRecord>({
    filter,
    sort,
    expand: 'cliente',
  })
}

export async function createOrcamento(data: Partial<OrcamentoRecord>): Promise<OrcamentoRecord> {
  return pb.collection('orcamentos').create<OrcamentoRecord>(data)
}

export async function updateOrcamento(
  id: string,
  data: Partial<OrcamentoRecord>,
): Promise<OrcamentoRecord> {
  return pb.collection('orcamentos').update<OrcamentoRecord>(id, data)
}
