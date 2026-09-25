/// <reference types="vite/client" />
import { pb } from './src/lib/pocketbase/client'

async function testWorkInstructionsFlow() {
  console.log('Testing work instructions flow with live database...')

  // 1. Fetch live models and workstations
  const models = await pb.collection('bike_models').getFullList()
  const stations = await pb.collection('workstations').getFullList()
  console.log(`Fetched ${models.length} models and ${stations.length} workstations`)

  if (models.length === 0 || stations.length === 0) {
    throw new Error('Database lacks models or workstations')
  }

  // 2. Create test record
  const testTitle = `Test SOP Automation ${Date.now()}`
  const created = await pb.collection('work_instructions').create({
    title: testTitle,
    description: 'Automated test SOP verifying real database persistence',
    model: models[0].id,
    station: stations[0].id,
    duration_seconds: 45,
  })
  console.log('Successfully created record:', created.id, created.title)

  // 3. Verify record in query with expand
  const verified = await pb.collection('work_instructions').getOne(created.id, {
    expand: 'model,station',
  })
  console.log('Verified record in DB with expand:', verified.id, verified.title)

  // 4. Clean up test record
  await pb.collection('work_instructions').delete(created.id)
  console.log('Successfully deleted test record:', created.id)
}

testWorkInstructionsFlow().catch((err) => {
  console.error('Test flow error:', err)
  process.exit(1)
})
