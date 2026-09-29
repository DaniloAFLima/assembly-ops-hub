migrate(
  (app) => {
    const wiCol = app.findCollectionByNameOrId('work_instructions')
    const stepsCol = app.findCollectionByNameOrId('instruction_steps')
    const modelsCol = app.findCollectionByNameOrId('bike_models')
    const stationsCol = app.findCollectionByNameOrId('workstations')

    const model = app.findFirstRecordByData(
      'bike_models',
      'name',
      'Ambassador 4 Mid Motor Belt Coaster',
    )
    const station = app.findFirstRecordByData('workstations', 'name', 'Station 02 — Frame Assembly')

    // Create test instruction
    const wi = new Record(wiCol)
    wi.set('title', 'Test TWI Belt Tensioning & Alignment SOP')
    wi.set('description', 'Test instruction for verifying Rodada B TWI steps persistence.')
    wi.set('model', model.id)
    wi.set('station', station.id)
    wi.set('duration_seconds', 120)
    wi.set('key_point', 'Supervisão técnica de montagem de correia')
    app.save(wi)

    // Step 1
    const s1 = new Record(stepsCol)
    s1.set('instruction', wi.id)
    s1.set('step_number', 1)
    s1.set('text', 'Position the carbon belt onto the front sprocket')
    s1.set('key_point', 'Não torcer nem dobrar a correia em raio menor que 10 cm')
    s1.set('reason', 'Evita quebra microscópica dos filamentos internos de carbono')
    s1.set('photo_caption', 'Alinhamento dente a dente sem forçar com chave')
    app.save(s1)

    // Step 2
    const s2 = new Record(stepsCol)
    s2.set('instruction', wi.id)
    s2.set('step_number', 2)
    s2.set('text', 'Slide rear wheel and adjust tension screws evenly')
    s2.set('key_point', 'Tensão alvo: 45–60 Hz no frequencímetro sônico Gates')
    s2.set('reason', 'Tensão excessiva desgasta rolamentos; frouxa pula dente na arrancada')
    s2.set('photo_caption', 'Posição do sensor a 1 cm do centro da correia')
    app.save(s2)

    // Step 3
    const s3 = new Record(stepsCol)
    s3.set('instruction', wi.id)
    s3.set('step_number', 3)
    s3.set('text', 'Torque axle nuts to 35 Nm with calibrated torque wrench')
    s3.set('key_point', 'Apertar alternadamente esquerda/direita em 2 etapas')
    s3.set('reason', 'Garante paralelismo exato da roda com a linha de centro do quadro')
    s3.set('photo_caption', 'Trava mecânica de torque conferida')
    app.save(s3)

    // NOW test REORDER: swap Step 1 and Step 2
    s1.set('step_number', 2)
    s2.set('step_number', 1)
    app.save(s1)
    app.save(s2)

    // NOW test EDIT: update Step 3 text and reason
    s3.set('text', 'Torque axle nuts to 35 Nm and apply safety check mark')
    s3.set('reason', 'Evita desalinhamento da roda e facilita inspeção visual de qualidade na QC')
    app.save(s3)

    // NOW test REMOVE: delete Step 2 (the old Step 1 that was moved to 2) and re-number
    app.delete(s1)
    s3.set('step_number', 2)
    app.save(s3)

    // Clean up test instruction and its remaining step so we don't pollute live data
    app.delete(s2)
    app.delete(s3)
    app.delete(wi)
  },
  (app) => {},
)
