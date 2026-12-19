import type { RefObject } from 'react'
import { Link } from 'react-router-dom'
import { BagIcon } from './icons'
import './EmptyBag.css'

type Props = {
  text: string // the line under the heading, different on each screen
  headingRef?: RefObject<HTMLHeadingElement | null> // lets the page move focus to the heading
}

// Shown in place of a screen's content when there is nothing in the bag
export function EmptyBag({ text, headingRef }: Props) {
  return (
    <div className="bag-empty">
      <div className="bag-empty__icon">
        <BagIcon size={32} />
      </div>
      {/* tabIndex={-1}: can be focused from code, but isn't a Tab stop */}
      <h1 className="bag-empty__title" ref={headingRef} tabIndex={-1}>
        Your bag is empty
      </h1>
      <p className="bag-empty__text">{text}</p>
      <Link to="/" className="btn btn--dark">
        Start shopping
      </Link>
    </div>
  )
}
