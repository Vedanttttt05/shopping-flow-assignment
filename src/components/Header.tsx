import { Link } from 'react-router-dom'
import { selectItemCount, useBagStore } from '../store/bagStore'
import './Header.css'

export function Header() {
  // Re-renders only when the count changes
  const itemCount = useBagStore(selectItemCount)
  const itemLabel = itemCount === 1 ? 'item' : 'items'

  return (
    <header className="header">
      <div className="container header__inner">
        <Link to="/" className="header__logo">
          SOLEDROP
        </Link>

        {/* The icon is decorative, so the link gets a text label for screen readers */}
        <Link to="/bag" className="header__bag" aria-label={`Bag, ${itemCount} ${itemLabel}`}>
          <BagIcon />
          {/* The key changes with the count, so React re-creates the badge
              and its short "pop" animation plays on every add */}
          {itemCount > 0 && (
            <span key={itemCount} className="header__count" aria-hidden="true">
              {itemCount}
            </span>
          )}
        </Link>
      </div>
    </header>
  )
}

function BagIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 7h12l1 13H5L6 7Z" />
      <path d="M9 7V6a3 3 0 0 1 6 0v1" />
    </svg>
  )
}
