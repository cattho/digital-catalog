import { LegalLayout, LegalSection } from "~/components/LegalLayout";
import { SITE_NAME } from "~/lib/site";

export function meta() {
  return [
    { title: "Cookies y almacenamiento local — CatalogoYa" },
    {
      name: "description",
      content:
        "Información sobre las cookies de autenticación y el almacenamiento local del carrito en CatalogoYa.",
    },
  ];
}

export default function CookiesPage() {
  return (
    <LegalLayout
      title="Cookies y almacenamiento local"
      intro="Aquí puedes conocer las tecnologías que permiten iniciar sesión y conservar el carrito, sin confundirlas con rastreadores publicitarios."
    >
      <LegalSection title="1. Qué son estas tecnologías">
        <p>
          Una cookie es un pequeño dato que el navegador guarda y envía a un sitio
          web. El almacenamiento local también permite conservar información en el
          dispositivo, pero funciona de otra manera: su contenido no se envía
          automáticamente al servidor con cada petición.
        </p>
      </LegalSection>

      <LegalSection title="2. Qué utiliza actualmente CatalogoYa">
        <div className="legal-definition">
          <h3>Cookies de sesión de Supabase Auth</h3>
          <p>
            Son necesarias para autenticar al comercio, proteger el panel y
            mantener su sesión. Su nombre y duración pueden variar según la
            configuración de Supabase y el estado de la sesión. Se configuran con
            opciones de seguridad compatibles con el entorno HTTPS.
          </p>
        </div>
        <div className="legal-definition">
          <h3>Carrito en almacenamiento local</h3>
          <p>
            La clave <code>catalog_cart_v2:&lt;id-de-tienda&gt;</code> conserva los
            identificadores y cantidades de productos elegidos en cada catálogo.
            Sirve para que el carrito siga disponible al volver a la página. No es
            una cookie ni una cuenta de cliente.
          </p>
        </div>
      </LegalSection>

      <LegalSection title="3. Lo que no utilizamos actualmente">
        <p>
          En el código de la aplicación no hay Google Analytics, Meta Pixel ni
          otros sistemas de analítica o publicidad comportamental. Tampoco se usan
          estas tecnologías para vender datos personales.
        </p>
        <p>
          Por esa razón no se muestra un panel de preferencias para cookies
          opcionales. Los mecanismos actuales son necesarios para las funciones
          descritas. Si posteriormente se incorporan analítica, publicidad u otras
          tecnologías opcionales, esta política y el mecanismo de autorización se
          actualizarán antes de activarlas cuando la normativa lo exija.
        </p>
      </LegalSection>

      <LegalSection title="4. Cloudflare, Supabase y WhatsApp">
        <p>
          Cloudflare y Supabase pueden procesar información técnica necesaria para
          entregar y proteger el servicio. Sus propias políticas explican el uso de
          infraestructura y registros. Al abrir un enlace de WhatsApp, esa
          plataforma puede utilizar sus propias cookies y tecnologías ya fuera del
          control de {SITE_NAME}.
        </p>
      </LegalSection>

      <LegalSection title="5. Cómo controlarlas">
        <p>
          Puedes borrar o bloquear cookies y datos de sitios desde la configuración
          de tu navegador. Si bloqueas las cookies de autenticación, el inicio de
          sesión y el panel podrían dejar de funcionar. Si borras los datos del
          sitio, también puedes perder el contenido guardado del carrito.
        </p>
        <p>
          Vaciar el carrito desde la tienda elimina sus productos del estado actual;
          borrar los datos del sitio en el navegador es otra forma de eliminar la
          información local almacenada.
        </p>
      </LegalSection>

      <LegalSection title="6. Relación con la privacidad">
        <p>
          Para conocer las finalidades, proveedores y canales para ejercer derechos,
          consulta la <a href="/privacidad">política de privacidad</a>. Para
          preguntas específicas sobre estas tecnologías puedes usar el correo de
          contacto que aparece al final de esta página.
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
