/**
 * Script para criar o usuário admin via Supabase Admin API.
 * Execute UMA VEZ: node scripts/create-admin.mjs
 *
 * Antes de rodar, preencha SERVICE_ROLE_KEY abaixo.
 * Encontre em: Supabase → Project Settings → API → service_role
 */

const SUPABASE_URL = 'https://qzwiamvfzybbnrcsxkeh.supabase.co'
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF6d2lhbXZmenliYm5yY3N4a2VoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4Mzc5NTAyMiwiZXhwIjoyMDk5MzcxMDIyfQ._3eEQm69iPGD5svnQx5a5KBQPPO1_nKFjABS-DnHSEI'

const EMAIL    = 'turbo.agendai@gmail.com'
const PASSWORD = 'senha2026'

async function main() {
  if (SERVICE_ROLE_KEY === 'COLE_SUA_SERVICE_ROLE_KEY_AQUI') {
    console.error('❌ Preencha SERVICE_ROLE_KEY no arquivo antes de rodar.')
    process.exit(1)
  }

  console.log(`Criando usuário admin: ${EMAIL}`)

  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
    },
    body: JSON.stringify({
      email: EMAIL,
      password: PASSWORD,
      email_confirm: true,   // confirma o email automaticamente
      user_metadata: { role: 'admin' },
    }),
  })

  const data = await res.json()

  if (!res.ok) {
    // Se o usuário já existe, tenta apenas confirmar o email
    if (data.msg?.includes('already') || data.code === 'email_exists') {
      console.log('Usuário já existe. Confirmando email...')
      await confirmExisting()
      return
    }
    console.error('❌ Erro ao criar usuário:', JSON.stringify(data, null, 2))
    process.exit(1)
  }

  console.log('✅ Admin criado com sucesso!')
  console.log(`   ID: ${data.id}`)
  console.log(`   Email: ${data.email}`)
  console.log(`   Confirmado: ${!!data.email_confirmed_at}`)
  console.log('\nAcesse: http://localhost:5173/admin/login')
}

async function confirmExisting() {
  // Lista usuários e encontra o ID
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users?email=${encodeURIComponent(EMAIL)}`, {
    headers: {
      'apikey': SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
    },
  })

  const data = await res.json()
  const user = data.users?.[0]

  if (!user) {
    console.error('❌ Usuário não encontrado.')
    process.exit(1)
  }

  // Atualiza para confirmar email e redefinir senha
  const updateRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${user.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
    },
    body: JSON.stringify({
      email_confirm: true,
      password: PASSWORD,
    }),
  })

  const updateData = await updateRes.json()

  if (!updateRes.ok) {
    console.error('❌ Erro ao confirmar:', JSON.stringify(updateData, null, 2))
    process.exit(1)
  }

  console.log('✅ Email confirmado e senha atualizada!')
  console.log('\nAcesse: http://localhost:5173/admin/login')
}

main().catch(console.error)
