/*
  Small form kit for the coach application: labelled fields with inline
  errors, square toggle chips, and a local rate limit.
*/

export const inputCls = (error) =>
  `w-full rounded-[2px] border px-4 text-ivory outline-none transition-colors duration-300 placeholder:text-stone/70 ${
    error ? 'border-[#c0392b] bg-[#c0392b]/[0.04]' : 'border-line bg-onyx hover:border-ivory/30 focus:border-ivory'
  }`

export function Field({ id, label, hint, error, children, className = '' }) {
  return (
    <div className={`grid content-start gap-2 ${className}`}>
      <label htmlFor={id} className="t-label text-stone">
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-[0.82rem] text-stone">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-[0.82rem] text-[#c0392b]" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

/** Ids for aria-describedby: the error when there is one, otherwise the hint. */
export const describe = (id, error, hint) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined)

/*
  Square toggle chips for a multiple choice, as a group of pressed buttons.
  Arrow keys are not needed: each chip is its own tab stop and toggles with
  Space or Enter, like a checkbox.
*/
export function Chips({ id, legend, hint, error, options, value, onChange }) {
  const toggle = (o) => onChange(value.includes(o) ? value.filter((v) => v !== o) : [...value, o])
  return (
    <fieldset className="grid gap-3" aria-describedby={describe(id, error, hint)}>
      <legend className="t-label mb-1 text-stone">{legend}</legend>
      <div className="flex flex-wrap gap-2" id={id}>
        {options.map((o) => {
          const on = value.includes(o)
          return (
            <button
              key={o}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(o)}
              className={`h-10 rounded-[2px] border px-4 text-[0.9rem] transition-colors duration-300 ${
                on ? 'border-ivory bg-ivory text-onyx' : error ? 'border-[#c0392b] hover:border-ivory' : 'border-line hover:border-ivory/40'
              }`}
            >
              {o}
            </button>
          )
        })}
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className="text-[0.82rem] text-stone">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-[0.82rem] text-[#c0392b]" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  )
}

/* A few tries per minute, so a stuck button or a script cannot flood the inbox. */
const attempts = []
export function applyAllowed(max = 3, windowMs = 60000) {
  const now = Date.now()
  while (attempts.length && now - attempts[0] > windowMs) attempts.shift()
  if (attempts.length >= max) return false
  attempts.push(now)
  return true
}
