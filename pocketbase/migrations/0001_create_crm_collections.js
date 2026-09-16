migrate(
  (app) => {
    // 1. Coleção clientes
    const clientes = new Collection({
      name: 'clientes',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'nome', type: 'text', required: true },
        { name: 'email', type: 'email', required: true },
        { name: 'telefone', type: 'text', required: true },
        { name: 'empresa', type: 'text' },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['ativo', 'inativo', 'prospecto'],
          maxSelect: 1,
        },
        { name: 'endereco', type: 'text' },
        { name: 'observacoes', type: 'editor' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_clientes_status ON clientes (status)',
        'CREATE INDEX idx_clientes_created ON clientes (created)',
      ],
    })
    app.save(clientes)

    const clientesCol = app.findCollectionByNameOrId('clientes')

    // 2. Coleção agendamentos
    const agendamentos = new Collection({
      name: 'agendamentos',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        {
          name: 'cliente',
          type: 'relation',
          required: true,
          collectionId: clientesCol.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'titulo', type: 'text', required: true },
        { name: 'data', type: 'date', required: true },
        { name: 'horario', type: 'text', required: true },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['pendente', 'confirmado', 'concluido', 'cancelado'],
          maxSelect: 1,
        },
        { name: 'observacoes', type: 'editor' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_agendamentos_data ON agendamentos (data)',
        'CREATE INDEX idx_agendamentos_cliente ON agendamentos (cliente)',
        'CREATE INDEX idx_agendamentos_status ON agendamentos (status)',
      ],
    })
    app.save(agendamentos)

    // 3. Coleção orcamentos
    const orcamentos = new Collection({
      name: 'orcamentos',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        {
          name: 'cliente',
          type: 'relation',
          required: true,
          collectionId: clientesCol.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'descricao', type: 'text', required: true },
        { name: 'valor', type: 'number', required: true },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['rascunho', 'enviado', 'aprovado', 'rejeitado'],
          maxSelect: 1,
        },
        { name: 'data_criacao', type: 'date', required: true },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_orcamentos_status ON orcamentos (status)',
        'CREATE INDEX idx_orcamentos_cliente ON orcamentos (cliente)',
        'CREATE INDEX idx_orcamentos_data_criacao ON orcamentos (data_criacao)',
      ],
    })
    app.save(orcamentos)

    // 4. Coleção contas_receber
    const contasReceber = new Collection({
      name: 'contas_receber',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        {
          name: 'cliente',
          type: 'relation',
          required: false,
          collectionId: clientesCol.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'descricao', type: 'text', required: true },
        { name: 'valor', type: 'number', required: true },
        { name: 'data_vencimento', type: 'date', required: true },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['pendente', 'pago', 'atrasado'],
          maxSelect: 1,
        },
        { name: 'data_pagamento', type: 'date' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_contas_receber_status ON contas_receber (status)',
        'CREATE INDEX idx_contas_receber_vencimento ON contas_receber (data_vencimento)',
        'CREATE INDEX idx_contas_receber_cliente ON contas_receber (cliente)',
      ],
    })
    app.save(contasReceber)

    // 5. Coleção contas_pagar
    const contasPagar = new Collection({
      name: 'contas_pagar',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'fornecedor', type: 'text', required: true },
        { name: 'descricao', type: 'text', required: true },
        { name: 'valor', type: 'number', required: true },
        { name: 'data_vencimento', type: 'date', required: true },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['pendente', 'pago', 'atrasado'],
          maxSelect: 1,
        },
        { name: 'data_pagamento', type: 'date' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_contas_pagar_status ON contas_pagar (status)',
        'CREATE INDEX idx_contas_pagar_vencimento ON contas_pagar (data_vencimento)',
      ],
    })
    app.save(contasPagar)

    // 6. Coleção atividades
    const atividades = new Collection({
      name: 'atividades',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: null,
      updateRule: null,
      deleteRule: null,
      fields: [
        {
          name: 'tipo',
          type: 'select',
          required: true,
          values: [
            'cliente_criado',
            'orcamento_aprovado',
            'orcamento_criado',
            'agendamento_criado',
            'agendamento_atualizado',
            'conta_paga',
            'conta_criada',
          ],
          maxSelect: 1,
        },
        { name: 'descricao', type: 'text', required: true },
        {
          name: 'cliente',
          type: 'relation',
          required: false,
          collectionId: clientesCol.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_atividades_created ON atividades (created)'],
    })
    app.save(atividades)
  },
  (app) => {
    const collections = [
      'atividades',
      'contas_pagar',
      'contas_receber',
      'orcamentos',
      'agendamentos',
      'clientes',
    ]
    for (let i = 0; i < collections.length; i++) {
      try {
        const col = app.findCollectionByNameOrId(collections[i])
        app.delete(col)
      } catch (_) {}
    }
  },
)
