import pb from '@/lib/pocketbase/client'
import type { AtividadeRecord } from '@/types/crm'

export async function getAtividades(limit = 10): Promise<AtividadeRecord[]> {
  return pb
    .collection('atividades')
    .getList<AtividadeRecord>(1, limit, {
      sort: '-created',
      expand: 'cliente',
    })
    .then((res) => res.items)
}
