export function AuthField({ name, label, type = 'text', autoComplete, error, onChange }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} autoComplete={autoComplete} required
        aria-invalid={Boolean(error)} aria-describedby={error ? `${name}-error` : undefined}
        onChange={onChange} />
      {error && <span id={`${name}-error`} className="error">{error}</span>}
    </div>
  )
}
