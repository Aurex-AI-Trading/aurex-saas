import pg from 'pg'
const { Client } = pg

const SVC = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9ib2x6ZWd3b3RqZ3NodXBjbHBnIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3Nzk5NjU0NiwiZXhwIjoyMDkzNTcyNTQ2fQ.VuN9u1hqM6GZa7PguSefI49-UsSB6L_s1nEcid775Jk'

const client = new Client({
  host:     'aws-0-us-east-1.pooler.supabase.com',
  port:     5432,
  database: 'postgres',
  user:     'postgres.obolzegwotjgshupclpg',
  password: SVC,
  ssl:      { rejectUnauthorized: false },
})

try {
  await client.connect()
  const res = await client.query('SELECT current_user, current_database()')
  console.log('CONNECTED:', res.rows[0])
  await client.end()
} catch (e) {
  console.error('CONNECT FAILED:', e.message)
}
