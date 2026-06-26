import fs from 'fs'

const envContent = fs.readFileSync('.env', 'utf-8')
const env = {}
envContent.split('\n').forEach(line => {
  const parts = line.split('=')
  if (parts.length >= 2) {
    env[parts[0].trim()] = parts.slice(1).join('=').trim()
  }
})

async function getSwagger() {
  const headers = {
    'apikey': env.SUPABASE_SERVICE_ROLE_KEY,
    'Authorization': `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`
  }
  const response = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/`, { headers })
  const text = await response.text()
  console.log('Response status:', response.status)
  console.log('Response excerpt:', text.substring(0, 500))
  fs.writeFileSync('swagger_spec.json', text)
}

getSwagger()
