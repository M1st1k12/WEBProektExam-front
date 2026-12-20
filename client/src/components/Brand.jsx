import { Link } from 'react-router-dom'
import '../styles/brand.css'

export function Brand({ linked = true }) {
  const Element = linked ? Link : 'span'
  const linkProps = linked ? { to: '/', 'aria-label': 'ProjectG — головна' } : {}
  return (
    <Element className="site-brand" {...linkProps}>
      <span className="site-mark" aria-hidden="true"><i /><i /><i /><i /></span>
      <span>Project<span>G</span></span>
    </Element>
  )
}
