import { useState, useEffect } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'

const inp = { width: '100%', padding: '12px 16px', border: '1.5px solid #E2E8F0', borderRadius: '10px', fontSize: '16px', color: '#111', background: '#fff', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' }
const lbl = { fontSize: '13px', fontWeight: '600', color: '#111', display: 'block', marginBottom: '6px' }

export default function SetPassword() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const mode = params.get('mode') === 'reset' ? 'reset' : 'create'

  const [ready, setReady] = useState(false)
  const [verifying, setVerifying] = useState(true)
  const [linkError, setLinkError] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    let active = true
    const tokenHash = params.get('token_hash')
    const type = params.get('type') || 'recovery'
    async function init() {
      if (tokenHash) {
        const { error: vErr } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
        if (!active) return
        if (vErr) { setLinkError('This link has expired or was already used. Ask a manager to re-send your invite.'); setVerifying(false); return }
        setReady(true); setVerifying(false); return
      }
      const { data } = await supabase.auth.getSession()
      if (!active) return
      if (data.session) setReady(true)
      setVerifying(false)
    }
    init()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || session) { setReady(true); setVerifying(false) }
    })
    return () => { active = false; subscription.unsubscribe() }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e) => {
    e.preventDefault(); setError('')
    if (password.length < 8) return setError('Use at least 8 characters.')
    if (password !== confirm) return setError('Passwords do not match.')
    setLoading(true)
    const { error: upErr } = await supabase.auth.updateUser({ password })
    setLoading(false)
    if (upErr) return setError(upErr.message)
    setDone(true)
  }

  return (
    <div style={{ minHeight: '100vh', background: '#4C1D95', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem', fontFamily: 'Tahoma, Geneva, sans-serif' }}>
      <div style={{ width: '100%', maxWidth: '420px' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <span style={{ fontFamily: 'Georgia, serif', fontSize: '28px', fontWeight: '700', color: '#fff' }}>Stuumo</span>
          <div style={{ fontSize: '12px', color: '#C4B5FD', letterSpacing: '2px', textTransform: 'uppercase', marginTop: '2px' }}>Admin</div>
        </div>
        <div style={{ background: '#fff', borderRadius: '18px', padding: '2rem', boxShadow: '0 10px 40px rgba(0,0,0,0.3)' }}>
          {done ? (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '40px', marginBottom: '1rem' }}>✅</div>
              <h1 style={{ fontSize: '20px', fontWeight: '700', color: '#111', marginBottom: '0.75rem' }}>Password set</h1>
              <p style={{ fontSize: '14px', color: '#64748B', marginBottom: '1.5rem', lineHeight: 1.6 }}>You’re signed in to the Stuumo admin panel.</p>
              <button onClick={() => navigate('/dashboard')} style={{ width: '100%', padding: '13px', background: '#6D28D9', color: '#fff', border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: '700', cursor: 'pointer', fontFamily: 'inherit' }}>Go to dashboard</button>
            </div>
          ) : verifying ? (
            <div style={{ textAlign: 'center', padding: '1rem 0', color: '#64748B', fontSize: '14px' }}>Verifying your link…</div>
          ) : !ready ? (
            <div style={{ textAlign: 'center' }}>
              <h1 style={{ fontSize: '19px', fontWeight: '700', color: '#111', marginBottom: '0.75rem' }}>Create your password</h1>
              <p style={{ fontSize: '14px', color: '#64748B', lineHeight: 1.6 }}>{linkError || 'Open this page from the invite link we emailed you.'} <Link to="/login" style={{ color: '#6D28D9', fontWeight: '700', textDecoration: 'none' }}>Go to login</Link>.</p>
            </div>
          ) : (
            <>
              <h1 style={{ fontSize: '19px', fontWeight: '700', color: '#111', marginBottom: '0.5rem' }}>Create your password</h1>
              <p style={{ fontSize: '13px', color: '#64748B', marginBottom: '1.25rem' }}>Welcome to the Stuumo admin team — choose a password to sign in.</p>
              {error && <div style={{ background: '#FEE2E2', color: '#991B1B', padding: '10px 14px', borderRadius: '10px', fontSize: '13px', marginBottom: '1rem' }}>{error}</div>}
              <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div><label style={lbl}>Password *</label><input type="password" style={inp} placeholder="At least 8 characters" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} /></div>
                <div><label style={lbl}>Confirm password *</label><input type="password" style={inp} placeholder="Repeat your password" value={confirm} onChange={e => setConfirm(e.target.value)} required /></div>
                <button type="submit" disabled={loading} style={{ width: '100%', padding: '13px', background: loading ? '#E2E8F0' : '#6D28D9', color: loading ? '#9CA3AF' : '#fff', border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: '700', cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>{loading ? 'Saving…' : 'Create password'}</button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
