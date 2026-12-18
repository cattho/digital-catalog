import { Link } from "react-router";
import {
  SITE_CREATOR_HANDLE,
  SUPPORT_EMAIL_URL,
} from "~/lib/site";

type SiteIdentityProps = {
  className?: string;
};

export function CreatorCredit({ className = "" }: SiteIdentityProps) {
  return (
    <p className={`creator-credit ${className}`.trim()}>
      Un proyecto de <strong>{SITE_CREATOR_HANDLE}</strong>
    </p>
  );
}

export function LegalLinks({ className = "" }: SiteIdentityProps) {
  return (
    <nav
      className={`legal-links ${className}`.trim()}
      aria-label="Información legal y contacto"
    >
      <Link to="/privacidad">Privacidad</Link>
      <Link to="/terminos">Términos</Link>
      <Link to="/cookies">Cookies</Link>
      <a href={SUPPORT_EMAIL_URL}>Contacto</a>
    </nav>
  );
}
