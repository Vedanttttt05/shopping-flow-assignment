import { useEffect } from 'react'
import './Toast.css'

type Props = {
  message: string | null // null = nothing to show
  onDone: () => void // called when the toast should go; pass a stable function
}

const SHOW_FOR_MS = 2500

// A short message just above the footer that hides itself.
// The role="status" box is always in the page, so screen readers
// announce each new message when it appears inside it.
export function Toast({ message, onDone }: Props) {
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(onDone, SHOW_FOR_MS)
    return () => clearTimeout(timer) // a new message restarts the countdown
  }, [message, onDone])

  return (
    <div className="toast-region" role="status">
      {message && <p className="toast">{message}</p>}
    </div>
  )
}
