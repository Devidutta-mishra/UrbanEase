import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'
import { updateMyProfile } from '../lib/data'
import { ROLE_LABEL } from '../lib/types'
import { Avatar, PageHead, useAction } from '../components/ui'
import Icon from '../components/Icon'

export default function Account() {
  const { user, profile, resetPassword } = useAuth()
  const { busy, run } = useAction()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [file, setFile] = useState<File>()
  const preview = file ? URL.createObjectURL(file) : profile?.avatarUrl

  useEffect(() => { setName(profile?.displayName ?? ''); setPhone(profile?.phoneNumber ?? '') }, [profile?.displayName, profile?.phoneNumber])

  const save = (e: FormEvent) => {
    e.preventDefault()
    if (name.trim().length < 2) return
    run('save', async () => { await updateMyProfile(user!.uid, name, phone, file); setFile(undefined) }, 'Your profile has been updated.')
  }

  return (
    <div className="page narrow">
      <PageHead title="Your profile" text={`${ROLE_LABEL[profile?.role ?? ''] ?? ''} account`} />
      <form className="panel form" onSubmit={save}>
        <div className="avatar-row">
          <Avatar name={name} url={preview} size={84} />
          <label className="btn secondary small">
            <Icon name="upload" size={16} /> {preview ? 'Change photo' : 'Upload photo'}
            <input type="file" accept="image/*" hidden onChange={(e) => setFile(e.target.files?.[0])} />
          </label>
        </div>
        <label className="input"><span>Full name</span><input required minLength={2} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="input"><span>Phone number</span><input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
        <label className="input"><span>Email</span><input value={user?.email ?? ''} disabled /></label>
        <button className="btn" disabled={busy === 'save'}>{busy === 'save' ? 'Saving…' : 'Save changes'}</button>
      </form>
      <div className="panel row-between">
        <div><h3>Password</h3><p className="muted">We will email you a secure link to set a new password.</p></div>
        <button className="btn secondary" disabled={busy === 'pw'} onClick={() => run('pw', () => resetPassword(user!.email!), 'A password reset link has been sent to your email.')}>Send reset link</button>
      </div>
    </div>
  )
}
