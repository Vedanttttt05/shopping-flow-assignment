import type { HTMLAttributes, ReactNode, Ref } from 'react'

type Props = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  // The page passes an error only once the field has been touched,
  // so nothing turns red while the shopper is still typing the first character
  error?: string
  hint?: string // help text shown when there's no error
  type?: 'text' | 'tel' | 'password'
  inputMode?: HTMLAttributes<HTMLInputElement>['inputMode'] // which phone keyboard to show
  autoComplete?: string // lets the browser fill saved details
  maxLength?: number
  placeholder?: string
  autoFocus?: boolean
  inputRef?: Ref<HTMLInputElement>
  suffix?: ReactNode // shown inside the right end of the input, e.g. the card network
}

// A labelled input with its hint or error underneath
export function TextField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  hint,
  type = 'text',
  inputMode,
  autoComplete,
  maxLength,
  placeholder,
  autoFocus,
  inputRef,
  suffix,
}: Props) {
  // Screen readers read the error (or hint) along with the label when the field is focused
  let describedBy: string | undefined
  if (error) describedBy = `${id}-error`
  else if (hint) describedBy = `${id}-hint`

  return (
    <div className="field">
      <label htmlFor={id} className="field__label">
        {label}
      </label>
      <div className={suffix ? 'field__control field__control--suffix' : 'field__control'}>
        <input
          ref={inputRef}
          id={id}
          className="input"
          type={type}
          inputMode={inputMode}
          autoComplete={autoComplete}
          maxLength={maxLength}
          placeholder={placeholder}
          autoFocus={autoFocus}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
        />
        {/* Visual only: anything a screen reader needs from it goes in the hint */}
        {suffix && (
          <span className="field__suffix" aria-hidden="true">
            {suffix}
          </span>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className="field__error">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="field__hint">
            {hint}
          </p>
        )
      )}
    </div>
  )
}
