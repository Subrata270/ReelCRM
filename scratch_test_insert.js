import { createClient } from '@supabase/supabase-js'
import fs from 'fs'

const envContent = fs.readFileSync('.env', 'utf-8')
const env = {}
envContent.split('\n').forEach(line => {
  const parts = line.split('=')
  if (parts.length >= 2) {
    env[parts[0].trim()] = parts.slice(1).join('=').trim()
  }
})

const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)

async function inspectColumns() {
  const { data: clients } = await supabase.from('clients').select('id').limit(1)
  const clientId = clients[0].id

  const { data, error } = await supabase.from('payments').insert([{ client_id: clientId }]).select()
  console.log('Inserted Row:', data)
  console.log('Error:', error)
}

inspectColumns()
