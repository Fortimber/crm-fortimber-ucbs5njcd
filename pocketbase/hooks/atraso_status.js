// Hook para atualizar status para "atrasado" em contas cuja data de vencimento já passou
onRecordListRequest(
  (e) => {
    try {
      const colName = e.collection.name
      const nowIso = new Date().toISOString()

      // Buscar registros pendentes com vencimento anterior a hoje
      const atrasadas = $app.findRecordsByFilter(
        colName,
        "status = 'pendente' && data_vencimento < '" + nowIso + "'",
        '-data_vencimento',
        50,
        0,
      )

      for (let i = 0; i < atrasadas.length; i++) {
        try {
          const item = atrasadas[i]
          item.set('status', 'atrasado')
          $app.save(item)
        } catch (saveErr) {
          // Ignora erro individual para não travar a listagem
        }
      }
    } catch (err) {
      console.log('Erro na verificação de atraso: ' + err)
    }

    e.next()
  },
  'contas_receber',
  'contas_pagar',
)
