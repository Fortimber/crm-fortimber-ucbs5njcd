migrate(
  (app) => {
    // 1. Criar usuário inicial vinicius@fortimber.com.br
    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    try {
      app.findAuthRecordByEmail('_pb_users_auth_', 'vinicius@fortimber.com.br')
    } catch (_) {
      const adminUser = new Record(users)
      adminUser.setEmail('vinicius@fortimber.com.br')
      adminUser.setPassword('Skip@Pass')
      adminUser.setVerified(true)
      adminUser.set('name', 'Vinícius Fortimber')
      app.save(adminUser)
    }

    // 2. Criar clientes de exemplo
    const clientesCol = app.findCollectionByNameOrId('clientes')

    const clientesData = [
      {
        nome: 'João Pereira',
        email: 'joao.pereira@silvaeng.com.br',
        telefone: '(11) 98765-4321',
        empresa: 'Silva & Pereira Engenharia',
        status: 'ativo',
        endereco: 'Av. Paulista, 1500 - Bela Vista, São Paulo - SP',
        observacoes:
          '<p>Cliente preferencial para estruturas de eucalipto tratado e pergolados.</p>',
      },
      {
        nome: 'Maria Souza',
        email: 'maria.souza@arquitetura.com.br',
        telefone: '(19) 99123-8877',
        empresa: 'Souza Arquitetura & Design',
        status: 'ativo',
        endereco: 'Rua Coronel Quirino, 450 - Cambuí, Campinas - SP',
        observacoes:
          '<p>Arquiteta parceira em projetos residenciais de timber framing de alto padrão.</p>',
      },
      {
        nome: 'Construtora Horizonte',
        email: 'contato@horizonteconst.com.br',
        telefone: '(11) 97654-3210',
        empresa: 'Construtora Horizonte Ltda',
        status: 'prospecto',
        endereco: 'Rod. Raposo Tavares, Km 22 - Cotia - SP',
        observacoes:
          '<p>Interessados em parceria para condomínio fechado de 18 casas com vigas aparentes.</p>',
      },
      {
        nome: 'Carlos Lima',
        email: 'carlos.lima@antigo.com.br',
        telefone: '(12) 98111-2233',
        empresa: 'Sítio Vista Alegre',
        status: 'inativo',
        endereco: 'Estrada das Palmeiras, 80 - São José dos Campos - SP',
        observacoes:
          '<p>Obra de quiosque e deck finalizada em 2024. Sem projetos em andamento no momento.</p>',
      },
    ]

    const clientesMap = {}
    for (let i = 0; i < clientesData.length; i++) {
      const c = clientesData[i]
      let record
      try {
        record = app.findFirstRecordByData('clientes', 'email', c.email)
      } catch (_) {
        record = new Record(clientesCol)
        record.set('nome', c.nome)
        record.set('email', c.email)
        record.set('telefone', c.telefone)
        record.set('empresa', c.empresa)
        record.set('status', c.status)
        record.set('endereco', c.endereco)
        record.set('observacoes', c.observacoes)
        app.save(record)
      }
      clientesMap[c.nome] = record
    }

    // 3. Criar Orçamentos
    const orcamentosCol = app.findCollectionByNameOrId('orcamentos')
    const orcamentosData = [
      {
        clienteNome: 'João Pereira',
        descricao: 'Estrutura Timber Framing Residência Alphaville - 280m²',
        valor: 85000,
        status: 'aprovado',
        data_criacao: '2025-05-10 10:00:00.000Z',
      },
      {
        clienteNome: 'Maria Souza',
        descricao: 'Pergolado e Cobertura em Madeira Laminada Colada (MLC)',
        valor: 32500,
        status: 'enviado',
        data_criacao: '2025-05-18 14:30:00.000Z',
      },
      {
        clienteNome: 'Construtora Horizonte',
        descricao: 'Vigas e Tesouras Aparelhadas para Pórtico de Entrada',
        valor: 19800,
        status: 'rascunho',
        data_criacao: '2025-05-22 09:00:00.000Z',
      },
    ]

    for (let i = 0; i < orcamentosData.length; i++) {
      const o = orcamentosData[i]
      const clienteRecord = clientesMap[o.clienteNome]
      if (!clienteRecord) continue
      try {
        app.findFirstRecordByData('orcamentos', 'descricao', o.descricao)
      } catch (_) {
        const rec = new Record(orcamentosCol)
        rec.set('cliente', clienteRecord.id)
        rec.set('descricao', o.descricao)
        rec.set('valor', o.valor)
        rec.set('status', o.status)
        rec.set('data_criacao', o.data_criacao)
        app.save(rec)
      }
    }

    // 4. Criar Agendamentos (datas próximas e realistas)
    const agendamentosCol = app.findCollectionByNameOrId('agendamentos')

    // Obter data de hoje em YYYY-MM-DD
    const now = new Date()
    const formatDay = (d) => {
      const year = d.getFullYear()
      const month = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return year + '-' + month + '-' + day + ' 00:00:00.000Z'
    }

    const day0 = new Date(now)
    const day1 = new Date(now)
    day1.setDate(now.getDate() + 1)
    const day2 = new Date(now)
    day2.setDate(now.getDate() + 2)
    const day4 = new Date(now)
    day4.setDate(now.getDate() + 4)
    const day6 = new Date(now)
    day6.setDate(now.getDate() + 6)

    const agendamentosData = [
      {
        clienteNome: 'João Pereira',
        titulo: 'Visita Técnica e Medição no Local (Alphaville)',
        data: formatDay(day0),
        horario: '09:30',
        status: 'confirmado',
        observacoes: '<p>Conferir alinhamento das fundações e pontos de ancoragem metálica.</p>',
      },
      {
        clienteNome: 'Maria Souza',
        titulo: 'Apresentação do Projeto Estrutural de MLC',
        data: formatDay(day1),
        horario: '14:00',
        status: 'confirmado',
        observacoes: '<p>Reunião com os clientes finais no escritório de arquitetura.</p>',
      },
      {
        clienteNome: 'Construtora Horizonte',
        titulo: 'Alinhamento de Especificação e Cronograma de Entrega',
        data: formatDay(day2),
        horario: '11:00',
        status: 'pendente',
        observacoes: '<p>Definir prazos de desdobro e tratamento em autoclave das vigas.</p>',
      },
      {
        clienteNome: 'João Pereira',
        titulo: 'Entrega do Primeiro Lote de Madeira Tratada',
        data: formatDay(day4),
        horario: '08:00',
        status: 'pendente',
        observacoes: '<p>Caminhão guincho para descarregamento das vigas estruturais.</p>',
      },
      {
        clienteNome: 'Maria Souza',
        titulo: 'Vistoria Final da Instalação do Pergolado',
        data: formatDay(day6),
        horario: '16:00',
        status: 'pendente',
        observacoes:
          '<p>Termo de aceite e entrega das orientações de manutenção com stain protetor.</p>',
      },
    ]

    for (let i = 0; i < agendamentosData.length; i++) {
      const a = agendamentosData[i]
      const clienteRecord = clientesMap[a.clienteNome]
      if (!clienteRecord) continue
      try {
        app.findFirstRecordByData('agendamentos', 'titulo', a.titulo)
      } catch (_) {
        const rec = new Record(agendamentosCol)
        rec.set('cliente', clienteRecord.id)
        rec.set('titulo', a.titulo)
        rec.set('data', a.data)
        rec.set('horario', a.horario)
        rec.set('status', a.status)
        rec.set('observacoes', a.observacoes)
        app.save(rec)
      }
    }

    // 5. Criar Contas a Receber (3 contas: 2 pendentes, 1 paga)
    const contasReceberCol = app.findCollectionByNameOrId('contas_receber')
    const vencReceber1 = new Date(now)
    vencReceber1.setDate(now.getDate() + 10)
    const vencReceber2 = new Date(now)
    vencReceber2.setDate(now.getDate() + 25)
    const vencReceber3 = new Date(now)
    vencReceber3.setDate(now.getDate() - 5)

    const contasReceberData = [
      {
        clienteNome: 'João Pereira',
        descricao: 'Parcela 1/3 - Fabricação Estrutura Timber Framing',
        valor: 28333.33,
        data_vencimento: formatDay(vencReceber1),
        status: 'pendente',
        data_pagamento: null,
      },
      {
        clienteNome: 'Maria Souza',
        descricao: 'Entrada 50% - Pergolado em Madeira Laminada',
        valor: 16250.0,
        data_vencimento: formatDay(vencReceber2),
        status: 'pendente',
        data_pagamento: null,
      },
      {
        clienteNome: 'Carlos Lima',
        descricao: 'Manutenção e Aplicação de Verniz Protetor em Deck',
        valor: 4500.0,
        data_vencimento: formatDay(vencReceber3),
        status: 'pago',
        data_pagamento: formatDay(vencReceber3),
      },
    ]

    for (let i = 0; i < contasReceberData.length; i++) {
      const cr = contasReceberData[i]
      const clienteRecord = clientesMap[cr.clienteNome]
      try {
        app.findFirstRecordByData('contas_receber', 'descricao', cr.descricao)
      } catch (_) {
        const rec = new Record(contasReceberCol)
        if (clienteRecord) rec.set('cliente', clienteRecord.id)
        rec.set('descricao', cr.descricao)
        rec.set('valor', cr.valor)
        rec.set('data_vencimento', cr.data_vencimento)
        rec.set('status', cr.status)
        if (cr.data_pagamento) rec.set('data_pagamento', cr.data_pagamento)
        app.save(rec)
      }
    }

    // 6. Criar Contas a Pagar (2 contas: 1 pendente, 1 paga)
    const contasPagarCol = app.findCollectionByNameOrId('contas_pagar')
    const vencPagar1 = new Date(now)
    vencPagar1.setDate(now.getDate() + 7)
    const vencPagar2 = new Date(now)
    vencPagar2.setDate(now.getDate() - 8)

    const contasPagarData = [
      {
        fornecedor: 'Serraria Pinus Nobre Ltda',
        descricao: 'Compra de toras brutas aparelhadas e secas em estufa',
        valor: 14500.0,
        data_vencimento: formatDay(vencPagar1),
        status: 'pendente',
        data_pagamento: null,
      },
      {
        fornecedor: 'Fixadores & Ferragens Fortaço',
        descricao: 'Conectores metálicos e chumbadores para timber frame',
        valor: 5800.0,
        data_vencimento: formatDay(vencPagar2),
        status: 'pago',
        data_pagamento: formatDay(vencPagar2),
      },
    ]

    for (let i = 0; i < contasPagarData.length; i++) {
      const cp = contasPagarData[i]
      try {
        app.findFirstRecordByData('contas_pagar', 'descricao', cp.descricao)
      } catch (_) {
        const rec = new Record(contasPagarCol)
        rec.set('fornecedor', cp.fornecedor)
        rec.set('descricao', cp.descricao)
        rec.set('valor', cp.valor)
        rec.set('data_vencimento', cp.data_vencimento)
        rec.set('status', cp.status)
        if (cp.data_pagamento) rec.set('data_pagamento', cp.data_pagamento)
        app.save(rec)
      }
    }

    // 7. Criar Atividades Iniciais
    const atividadesCol = app.findCollectionByNameOrId('atividades')
    const atividadesData = [
      {
        tipo: 'cliente_criado',
        descricao: 'Novo cliente cadastrado: João Pereira',
        cliente: clientesMap['João Pereira'] ? clientesMap['João Pereira'].id : null,
      },
      {
        tipo: 'orcamento_aprovado',
        descricao: 'Orçamento aprovado: Estrutura Timber Framing Residência Alphaville',
        cliente: clientesMap['João Pereira'] ? clientesMap['João Pereira'].id : null,
      },
      {
        tipo: 'agendamento_criado',
        descricao: 'Agendamento confirmado: Visita Técnica e Medição no Local',
        cliente: clientesMap['João Pereira'] ? clientesMap['João Pereira'].id : null,
      },
      {
        tipo: 'cliente_criado',
        descricao: 'Novo prospecto registrado: Construtora Horizonte',
        cliente: clientesMap['Construtora Horizonte']
          ? clientesMap['Construtora Horizonte'].id
          : null,
      },
      {
        tipo: 'conta_paga',
        descricao: 'Pagamento recebido: Manutenção e Aplicação de Verniz Protetor em Deck',
        cliente: clientesMap['Carlos Lima'] ? clientesMap['Carlos Lima'].id : null,
      },
    ]

    for (let i = 0; i < atividadesData.length; i++) {
      const at = atividadesData[i]
      try {
        app.findFirstRecordByData('atividades', 'descricao', at.descricao)
      } catch (_) {
        const rec = new Record(atividadesCol)
        rec.set('tipo', at.tipo)
        rec.set('descricao', at.descricao)
        if (at.cliente) rec.set('cliente', at.cliente)
        app.save(rec)
      }
    }
  },
  (app) => {
    // down: opcionalmente limpar dados
  },
)
