import { Link } from 'react-router-dom'
import { selectItemCount, useBagStore } from '../store/bagStore'
import { BagIcon } from './icons'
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
          <BagIcon size={24} />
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
