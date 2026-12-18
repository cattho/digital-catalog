import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import { Brand } from "~/components/Brand";
import { CatalogArtwork } from "~/components/CatalogArtwork";
import { CreatorCredit, LegalLinks } from "~/components/SiteIdentity";
import type { Route } from "./+types/landing";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "CatalogoYa — Tu catálogo, tus clientes, sin vueltas" },
    {
      name: "description",
      content:
        "Crea un catálogo digital con identidad propia y recibe pedidos organizados directamente en tu WhatsApp.",
    },
  ];
}

const features = [
  {
    number: "01",
    title: "Una vitrina con tu sello",
    description:
      "Fotos, precios y descripciones en un catálogo limpio que se ve bien en cualquier pantalla y habla el idioma de tu negocio.",
  },
  {
    number: "02",
    title: "Del antojo al pedido",
    description:
      "Tus clientes eligen sus productos y tú recibes el detalle completo en WhatsApp, listo para confirmar sin reconstruir el pedido.",
  },
  {
    number: "03",
    title: "Control sin complicaciones",
    description:
      "Actualiza productos, disponibilidad y la identidad de tu tienda desde un panel directo. Sin conocimientos técnicos.",
  },
  {
    number: "04",
    title: "Un solo enlace para compartir",
    description:
      "Lleva tu catálogo a Instagram, estados de WhatsApp o a una conversación. Tu tienda siempre está a un clic de distancia.",
  },
];

const steps = [
  {
    number: "01",
    title: "Crea tu espacio",
    description: "Regístrate, elige la URL de tu tienda y hazla tuya.",
  },
  {
    number: "02",
    title: "Muestra lo que haces",
    description: "Sube tus productos con fotos, precios y descripciones.",
  },
  {
    number: "03",
    title: "Comparte y recibe",
    description: "Difunde tu enlace y atiende cada pedido por WhatsApp.",
  },
];

export default function Landing() {
  return (
    <div className="editorial-site">
      <header className="site-header">
        <div className="site-container site-header__inner">
          <Brand />
          <nav className="site-nav" aria-label="Navegación principal">
            <div className="site-nav__links">
              <a href="#funciones">Funciones</a>
              <a href="#como-funciona">Cómo funciona</a>
            </div>
            <Link className="site-nav__login" to="/login">
              Ingresar
            </Link>
            <Link className="site-button site-button--small" to="/login?modo=registro">
              Crear catálogo
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="site-container hero" aria-labelledby="hero-title">
          <div className="hero__visual">
            <CatalogArtwork />
          </div>

          <div className="hero__copy">
            <div>
              <p className="eyebrow">
                <span className="status-dot" aria-hidden="true" />
                Comercio directo, sin complicaciones
              </p>
              <h1 id="hero-title">
                Tu catálogo.
                <br />
                Tus clientes.
                <br />
                <em>Sin vueltas.</em>
              </h1>
              <p className="hero__intro">
                Una vitrina digital con identidad propia y pedidos que llegan
                organizados a tu WhatsApp. Tú te ocupas de vender.
              </p>
              <div className="hero__actions">
                <Link className="site-button" to="/login?modo=registro">
                  Crear mi catálogo
                  <ArrowUpRight aria-hidden="true" />
                </Link>
                <a className="text-link" href="#como-funciona">
                  Ver cómo funciona
                  <ArrowDown aria-hidden="true" />
                </a>
              </div>
              <CreatorCredit className="hero__creator" />
            </div>

            <div className="hero__notes">
              <div>
                <span>01 / Tu vitrina</span>
                <p>Productos bien presentados, en una URL que puedes hacer tuya.</p>
              </div>
              <div>
                <span>02 / Tu conversación</span>
                <p>Sin intermediarios ni comisiones entre tu cliente y tu negocio.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="value-line" aria-label="Beneficios principales">
          <div className="site-container value-line__inner">
            <p>Hecho para vender, no para configurar.</p>
            <ul>
              <li>0% de comisiones</li>
              <li>Sin tarjeta</li>
              <li>Tu propia URL</li>
            </ul>
          </div>
        </section>

        <section className="site-container features" id="funciones" aria-labelledby="features-title">
          <div className="features__intro">
            <p className="eyebrow">Lo esencial, bien resuelto</p>
            <h2 id="features-title">
              Menos plataforma.
              <br />
              <em>Más negocio.</em>
            </h2>
            <p>
              Las herramientas justas para convertir visitas en conversaciones
              y conversaciones en pedidos.
            </p>
          </div>

          <div className="feature-list">
            {features.map((feature) => (
              <article className="feature-row" key={feature.number}>
                <span className="feature-row__number">{feature.number}</span>
                <div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </div>
                <ArrowRight className="feature-row__arrow" aria-hidden="true" />
              </article>
            ))}
          </div>
        </section>

        <section className="process" id="como-funciona" aria-labelledby="process-title">
          <div className="site-container">
            <div className="process__header">
              <div>
                <p className="eyebrow eyebrow--light">De cero a tu primer pedido</p>
                <h2 id="process-title">
                  Publica hoy.
                  <br />
                  <em>Vende a tu manera.</em>
                </h2>
              </div>
              <p>
                No necesitas experiencia técnica ni semanas de preparación.
                Solo lo que ya conoces mejor que nadie: tu negocio.
              </p>
            </div>

            <ol className="process__steps">
              {steps.map((step) => (
                <li key={step.number}>
                  <span>{step.number}</span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="site-container final-cta" aria-labelledby="cta-title">
          <div>
            <p className="eyebrow">Tu negocio ya tiene mucho que mostrar</p>
            <h2 id="cta-title">
              Tu próximo pedido puede empezar con <em>un enlace.</em>
            </h2>
          </div>
          <div className="final-cta__action">
            <Link className="site-button" to="/login?modo=registro">
              Crear mi catálogo gratis
              <ArrowUpRight aria-hidden="true" />
            </Link>
            <p>Sin tarjeta. Sin comisiones por venta.</p>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="site-container site-footer__inner">
          <div className="site-footer__identity">
            <Brand />
            <CreatorCredit />
          </div>
          <LegalLinks />
          <p className="site-footer__copy">
            © {new Date().getFullYear()} CatalogoYa
          </p>
        </div>
      </footer>
    </div>
  );
}
