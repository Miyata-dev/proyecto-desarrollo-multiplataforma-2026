import { Client } from 'pg'

const client = new Client({
  connectionString: process.env.DATABASE_URL,
})

try {
  await client.connect()
  console.log('CONECTADO')
  const r = await client.query('SELECT current_user, current_database()')
  console.log(r.rows)
  await client.end()
} catch (e) {
  console.error('FALLÓ:', e.message)
  process.exit(1)
}