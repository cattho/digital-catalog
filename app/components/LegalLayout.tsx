import type { ReactNode } from "react";
import { ArrowLeft, Mail } from "lucide-react";
import { Link } from "react-router";
import { Brand } from "~/components/Brand";
import { CreatorCredit, LegalLinks } from "~/components/SiteIdentity";
import {
  LEGAL_LAST_UPDATED,
  LEGAL_VERSION,
  SITE_NAME,
  SUPPORT_EMAIL,
  SUPPORT_EMAIL_URL,
} from "~/lib/site";

type LegalLayoutProps = {
  title: string;
  intro: string;
  children: ReactNode;
};

export function LegalLayout({ title, intro, children }: LegalLayoutProps) {
  return (
    <div className="editorial-site legal-site">
      <header className="site-header">
        <div className="site-container site-header__inner">
          <Brand />
          <Link className="auth-back" to="/">
            <ArrowLeft aria-hidden="true" />
            Volver al inicio
          </Link>
        </div>
      </header>

      <main className="site-container legal-main">
        <header className="legal-heading">
          <p className="eyebrow">Información legal · {SITE_NAME}</p>
          <h1>{title}</h1>
          <p className="legal-heading__intro">{intro}</p>
          <p className="legal-heading__meta">
            Versión {LEGAL_VERSION} · Última actualización: {LEGAL_LAST_UPDATED}
          </p>
        </header>

        <div className="legal-content">{children}</div>

        <aside className="legal-contact" id="contacto">
          <Mail aria-hidden="true" />
          <div>
            <h2>¿Tienes una pregunta?</h2>
            <p>
              Puedes escribir para soporte, privacidad o ejercer tus derechos
              sobre tus datos personales.
            </p>
            <a href={SUPPORT_EMAIL_URL}>{SUPPORT_EMAIL}</a>
          </div>
        </aside>
      </main>

      <footer className="site-footer">
        <div className="site-container site-footer__inner">
          <div className="site-footer__identity">
            <Brand />
            <CreatorCredit />
          </div>
          <LegalLinks />
          <p className="site-footer__copy">
            © {new Date().getFullYear()} {SITE_NAME}
          </p>
        </div>
      </footer>
    </div>
  );
}

type LegalSectionProps = {
  title: string;
  children: ReactNode;
};

export function LegalSection({ title, children }: LegalSectionProps) {
  return (
    <section className="legal-section">
      <h2>{title}</h2>
      <div className="legal-section__body">{children}</div>
    </section>
  );
}
