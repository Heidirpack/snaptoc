// Supabase Edge Function: redeem-invite
//
// This is the ONLY way a brand-new person can create a snaptoc account.
// The regular login page calls `signInWithOtp({ shouldCreateUser: false })`,
// which fails for anyone who isn't already a user — so account creation is
// only possible by knowing a valid, unused invite code.
//
// Deploy with: supabase functions deploy redeem-invite --no-verify-jwt
import { createClient } from 'jsr:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { code, email } = await req.json()

    if (typeof code !== 'string' || typeof email !== 'string' || !email.includes('@')) {
      return json({ error: 'A valid invite code and email are required.' }, 400)
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const admin = createClient(supabaseUrl, serviceRoleKey)

    const { data: invite, error: inviteError } = await admin
      .from('invites')
      .select('id, used_by, expires_at')
      .eq('code', code)
      .maybeSingle()

    if (inviteError) throw inviteError
    if (!invite) return json({ error: 'That invite link is not valid.' }, 400)
    if (invite.used_by) return json({ error: 'That invite has already been used.' }, 400)
    if (new Date(invite.expires_at).getTime() < Date.now()) {
      return json({ error: 'That invite link has expired.' }, 400)
    }

    const redirectTo = Deno.env.get('SITE_URL') ?? undefined
    const { data: inviteResult, error: sendError } = await admin.auth.admin.inviteUserByEmail(
      email,
      redirectTo ? { redirectTo } : undefined,
    )

    if (sendError) {
      // Supabase returns an error if the email already belongs to a user.
      return json({ error: sendError.message }, 400)
    }

    const { error: updateError } = await admin
      .from('invites')
      .update({
        used_by: inviteResult.user.id,
        used_at: new Date().toISOString(),
        invited_email: email,
      })
      .eq('id', invite.id)

    if (updateError) throw updateError

    return json({ ok: true })
  } catch (err) {
    console.error(err)
    return json({ error: 'Something went wrong. Please try again.' }, 500)
  }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}
