import { useState } from 'react'
import { usersApi } from '../api/users'

export function ProfileEditor({ profile, onSaved, onCancel }) {
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')

  async function save(event) {
    event.preventDefault()
    if (saving) return
    const form = event.currentTarget
    const data = new FormData(form)
    const displayName = data.get('displayName').trim()
    const bio = data.get('bio').trim() || null
    const avatarUrl = data.get('avatarUrl').trim() || null
    setError('')
    setErrors({})
    if (!displayName) {
      setErrors({ displayname: 'Введи ім’я.' })
      form.elements.namedItem('displayName')?.focus()
      return
    }
    if (avatarUrl && !/^https?:\/\//i.test(avatarUrl)) {
      setErrors({ avatarurl: 'Введи посилання, що починається з https:// або http://.' })
      form.elements.namedItem('avatarUrl')?.focus()
      return
    }
    setSaving(true)
    try { onSaved(await usersApi.updateMe({ displayName, bio, avatarUrl })) }
    catch (error) {
      setErrors(error.fields ?? {})
      setError(error.message)
    } finally { setSaving(false) }
  }

  return (
    <section className="social-panel social-profile-editor" aria-labelledby="profile-edit-title">
      <h2 id="profile-edit-title">Редагувати профіль</h2>
      <form onSubmit={save} aria-busy={saving}>
        <fieldset disabled={saving}>
          <label className="field">
            Ім’я
            <input name="displayName" required maxLength={50} defaultValue={profile.displayName || profile.username} autoFocus
              aria-invalid={Boolean(errors.displayname)} aria-describedby={errors.displayname ? 'profile-name-error' : undefined} />
            {errors.displayname && <span id="profile-name-error" className="error">{errors.displayname}</span>}
          </label>
          <label className="field">
            Про себе
            <textarea name="bio" rows={3} maxLength={500} defaultValue={profile.bio ?? ''}
              aria-invalid={Boolean(errors.bio)} aria-describedby={errors.bio ? 'profile-bio-error' : undefined} />
            {errors.bio && <span id="profile-bio-error" className="error">{errors.bio}</span>}
          </label>
          <label className="field">
            Посилання на аватар
            <input name="avatarUrl" type="url" maxLength={500} defaultValue={profile.avatarUrl ?? ''}
              aria-invalid={Boolean(errors.avatarurl)} aria-describedby={errors.avatarurl ? 'profile-avatar-error' : undefined} />
            {errors.avatarurl && <span id="profile-avatar-error" className="error">{errors.avatarurl}</span>}
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="social-profile-actions">
            <button type="submit" className="social-button social-button--primary">{saving ? 'Зберігаємо…' : 'Зберегти'}</button>
            <button type="button" className="social-button social-button--subtle" onClick={onCancel}>Скасувати</button>
          </div>
        </fieldset>
      </form>
    </section>
  )
}
