import { useRef, useState, type FormEvent } from 'react'
import './CouponCodeForm.css'

type Props = {
  // Tries the code; returns an error message to show, or null if it was applied
  onApply: (code: string) => string | null
}

// Typing a code by hand. A <form> means the Enter key submits it for free.
export function CouponCodeForm({ onApply }: Props) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault() // stop the browser reloading the page
    const message = onApply(code) // the store checks it: empty, unknown, expired, minimum order
    if (message) {
      setError(message)
      inputRef.current?.focus() // back to the input, ready to fix the code
    }
  }

  return (
    // noValidate: our own messages replace the browser's built-in ones
    <form className="code-form" onSubmit={handleSubmit} noValidate>
      <label htmlFor="coupon-code" className="field__label">
        Coupon code
      </label>
      <div className="code-form__row">
        <input
          ref={inputRef}
          id="coupon-code"
          className="input code-form__input"
          value={code}
          onChange={(event) => {
            setCode(event.target.value)
            setError(null) // the old message no longer applies once the code changes
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby="coupon-code-error"
        />
        <button type="submit" className="btn btn--dark">
          Apply
        </button>
      </div>
      {/* Always present, so screen readers announce a message when it appears */}
      <p id="coupon-code-error" className="field__error" aria-live="polite">
        {error}
      </p>
    </form>
  )
}
