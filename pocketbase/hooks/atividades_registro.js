// Hook para registrar atividades automaticamente após inserções e atualizações relevantes
// IMPORTANTE: Toda a lógica é autocontida e usa $app

onRecordAfterCreateSuccess(
  (e) => {
    const record = e.record
    const colName = record.collection().name

    try {
      const atividadesCol = $app.findCollectionByNameOrId('atividades')
      const atividade = new Record(atividadesCol)
      let registrar = false

      if (colName === 'clientes') {
        const nome = record.getString('nome') || 'Cliente'
        atividade.set('tipo', 'cliente_criado')
        atividade.set('descricao', 'Novo cliente cadastrado: ' + nome)
        atividade.set('cliente', record.id)
        registrar = true
      } else if (colName === 'orcamentos') {
        const desc = record.getString('descricao') || 'Orçamento'
        const status = record.getString('status')
        atividade.set('tipo', status === 'aprovado' ? 'orcamento_aprovado' : 'orcamento_criado')
        atividade.set(
          'descricao',
          (status === 'aprovado' ? 'Orçamento aprovado: ' : 'Novo orçamento gerado: ') + desc,
        )
        if (record.getString('cliente')) atividade.set('cliente', record.getString('cliente'))
        registrar = true
      } else if (colName === 'agendamentos') {
        const titulo = record.getString('titulo') || 'Compromisso'
        atividade.set('tipo', 'agendamento_criado')
        atividade.set('descricao', 'Novo agendamento: ' + titulo)
        if (record.getString('cliente')) atividade.set('cliente', record.getString('cliente'))
        registrar = true
      } else if (colName === 'contas_receber') {
        const desc = record.getString('descricao') || 'Conta'
        const status = record.getString('status')
        atividade.set('tipo', status === 'pago' ? 'conta_paga' : 'conta_criada')
        atividade.set(
          'descricao',
          (status === 'pago' ? 'Conta a receber liquidada: ' : 'Nova conta a receber: ') + desc,
        )
        if (record.getString('cliente')) atividade.set('cliente', record.getString('cliente'))
        registrar = true
      } else if (colName === 'contas_pagar') {
        const desc = record.getString('descricao') || 'Despesa'
        const status = record.getString('status')
        atividade.set('tipo', status === 'pago' ? 'conta_paga' : 'conta_criada')
        atividade.set(
          'descricao',
          (status === 'pago' ? 'Despesa paga: ' : 'Nova conta a pagar: ') + desc,
        )
        registrar = true
      }

      if (registrar) {
        $app.save(atividade)
      }
    } catch (err) {
      console.log('Erro ao registrar atividade pós-create: ' + err)
    }

    e.next()
  },
  'clientes',
  'orcamentos',
  'agendamentos',
  'contas_receber',
  'contas_pagar',
)

onRecordAfterUpdateSuccess(
  (e) => {
    const record = e.record
    const colName = record.collection().name

    try {
      const atividadesCol = $app.findCollectionByNameOrId('atividades')
      const atividade = new Record(atividadesCol)
      let registrar = false

      if (colName === 'orcamentos') {
        const status = record.getString('status')
        const origStatus = record.original() ? record.original().getString('status') : ''
        if (status === 'aprovado' && origStatus !== 'aprovado') {
          const desc = record.getString('descricao') || 'Orçamento'
          atividade.set('tipo', 'orcamento_aprovado')
          atividade.set('descricao', 'Orçamento aprovado: ' + desc)
          if (record.getString('cliente')) atividade.set('cliente', record.getString('cliente'))
          registrar = true
        }
      } else if (colName === 'agendamentos') {
        const status = record.getString('status')
        const origStatus = record.original() ? record.original().getString('status') : ''
        if (status !== origStatus) {
          const titulo = record.getString('titulo') || 'Compromisso'
          atividade.set('tipo', 'agendamento_atualizado')
          atividade.set(
            'descricao',
            'Status do agendamento alterado para ' + status + ': ' + titulo,
          )
          if (record.getString('cliente')) atividade.set('cliente', record.getString('cliente'))
          registrar = true
        }
      } else if (colName === 'contas_receber' || colName === 'contas_pagar') {
        const status = record.getString('status')
        const origStatus = record.original() ? record.original().getString('status') : ''
        if (status === 'pago' && origStatus !== 'pago') {
          const desc = record.getString('descricao') || 'Conta'
          atividade.set('tipo', 'conta_paga')
          atividade.set('descricao', 'Pagamento concluído: ' + desc)
          if (colName === 'contas_receber' && record.getString('cliente')) {
            atividade.set('cliente', record.getString('cliente'))
          }
          registrar = true
        }
      }

      if (registrar) {
        $app.save(atividade)
      }
    } catch (err) {
      console.log('Erro ao registrar atividade pós-update: ' + err)
    }

    e.next()
  },
  'orcamentos',
  'agendamentos',
  'contas_receber',
  'contas_pagar',
)
