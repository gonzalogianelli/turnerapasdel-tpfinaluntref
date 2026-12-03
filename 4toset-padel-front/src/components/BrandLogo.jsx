import { Link } from 'react-router-dom';
import logoUrl from '../assets/logo-4to-set-padel.png';

export function BrandLogo({ className = '', alt = '4to set padel' }) {
  return (
    <Link to="/" className="brand-logo-link" aria-label="Ir al inicio">
      <img src={logoUrl} alt={alt} className={`brand-logo ${className}`.trim()} />
    </Link>
  );
}
