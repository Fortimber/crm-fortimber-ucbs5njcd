import pb from '@/lib/pocketbase/client'
import type { ClienteRecord } from '@/types/crm'

export async function getClientes(filter?: string, sort = 'nome'): Promise<ClienteRecord[]> {
  return pb.collection('clientes').getFullList<ClienteRecord>({
    filter,
    sort,
  })
}

export async function getClienteById(id: string): Promise<ClienteRecord> {
  return pb.collection('clientes').getOne<ClienteRecord>(id)
}

export async function createCliente(data: Partial<ClienteRecord>): Promise<ClienteRecord> {
  return pb.collection('clientes').create<ClienteRecord>(data)
}

export async function updateCliente(
  id: string,
  data: Partial<ClienteRecord>,
): Promise<ClienteRecord> {
  return pb.collection('clientes').update<ClienteRecord>(id, data)
}

export async function deleteCliente(id: string): Promise<boolean> {
  return pb.collection('clientes').delete(id)
}
