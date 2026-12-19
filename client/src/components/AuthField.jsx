import { useState } from 'react'

export function AuthField({ name, label, type = 'text', autoComplete, error, onChange, hint }) {
  const [visible, setVisible] = useState(false)
  const isPassword = type === 'password'
  const descriptionId = error ? `${name}-error` : hint ? `${name}-hint` : undefined

  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className={isPassword ? 'auth-input auth-input-password' : 'auth-input'}>
        <input id={name} name={name} type={visible ? 'text' : type} autoComplete={autoComplete} required
          aria-invalid={Boolean(error)} aria-describedby={descriptionId} onChange={onChange} />
        {isPassword && (
          <button type="button" className="auth-reveal" aria-controls={name}
            aria-label={`${visible ? 'Приховати' : 'Показати'} поле «${label}»`}
            onClick={() => setVisible(value => !value)}>
            {visible ? 'Приховати' : 'Показати'}
          </button>
        )}
      </div>
      {error && <span id={descriptionId} className="error">{error}</span>}
      {!error && hint && <span id={descriptionId} className="auth-hint">{hint}</span>}
    </div>
  )
}
