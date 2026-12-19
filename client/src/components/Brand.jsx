import { Link } from 'react-router-dom'
import '../styles/brand.css'

export function Brand() {
  return (
    <Link className="site-brand" to="/" aria-label="ProjectG — головна">
      <span className="site-mark" aria-hidden="true"><i /><i /><i /><i /></span>
      <span>Project<span>G</span></span>
    </Link>
  )
}
