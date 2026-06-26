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

async function checkRpc() {
  const { data, error } = await supabase.rpc('execute_sql', { sql: 'SELECT 1;' })
  console.log('RPC Result:', data)
  console.log('RPC Error:', error)
}

checkRpc()
