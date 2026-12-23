import { LegalLayout, LegalSection } from "~/components/LegalLayout";
import {
  SITE_CREATOR_HANDLE,
  SITE_CREATOR_LEGAL_NAME,
  SITE_NAME,
  SITE_OPERATOR_LOCATION,
  SUPPORT_EMAIL,
  SUPPORT_EMAIL_URL,
} from "~/lib/site";

export function meta() {
  return [
    { title: "Política de privacidad — CatalogoYa" },
    {
      name: "description",
      content:
        "Conoce qué datos trata CatalogoYa, con qué finalidades y cómo ejercer tus derechos en Colombia.",
    },
  ];
}

export default function PrivacyPage() {
  return (
    <LegalLayout
      title="Política de privacidad"
      intro="Esta política explica, en lenguaje claro, qué información se trata en CatalogoYa y qué control tienes sobre ella."
    >
      <LegalSection title="1. Responsable del tratamiento">
        <p>
          {SITE_NAME} es un proyecto operado por {SITE_CREATOR_LEGAL_NAME}
          {` (“${SITE_CREATOR_HANDLE}”)`}, persona natural ubicada en {SITE_OPERATOR_LOCATION}. El canal para consultas, solicitudes y ejercicio de derechos es{` `}
          <a href={SUPPORT_EMAIL_URL}>{SUPPORT_EMAIL}</a>.
        </p>
        <p>
          Esta política se aplica a quienes crean una tienda, administran
          productos o visitan los catálogos publicados en la plataforma.
        </p>
      </LegalSection>

      <LegalSection title="2. Información que se trata">
        <p>Según la forma en que uses el servicio, se pueden tratar estos datos:</p>
        <ul>
          <li>
            <strong>Cuenta:</strong> correo electrónico, contraseña procesada por
            Supabase Auth e identificadores técnicos de autenticación. La
            aplicación no almacena una copia legible de tu contraseña. Si eliges
            entrar con Google, se reciben tu nombre, correo e imagen de perfil
            básicos para autenticar tu cuenta.
          </li>
          <li>
            <strong>Tienda:</strong> nombre, URL o slug, número de WhatsApp y
            moneda configurada.
          </li>
          <li>
            <strong>Catálogo:</strong> nombres, precios, descripciones e imágenes
            de los productos que el comercio decida publicar.
          </li>
          <li>
            <strong>Funcionamiento técnico:</strong> cookies necesarias para la
            sesión y almacenamiento local del carrito. Los proveedores de
            infraestructura también pueden procesar registros técnicos, dirección
            IP y datos del navegador para seguridad y operación.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Finalidades">
        <p>Los datos se usan para:</p>
        <ul>
          <li>Crear y autenticar la cuenta del comercio.</li>
          <li>Publicar y administrar el catálogo y sus imágenes.</li>
          <li>Generar enlaces de contacto y pedidos hacia WhatsApp.</li>
          <li>Prestar soporte y atender solicitudes sobre datos personales.</li>
          <li>Mantener la seguridad, prevenir abusos y resolver errores.</li>
          <li>Cumplir obligaciones legales aplicables.</li>
        </ul>
        <p>
          No se venden los datos personales ni se utilizan para publicidad de
          terceros dentro de la aplicación.
        </p>
      </LegalSection>

      <LegalSection title="4. Información pública y datos de clientes">
        <p>
          El nombre de la tienda, su URL, los productos, precios, descripciones,
          imágenes y el número de WhatsApp configurado pueden ser visibles para
          cualquier persona que visite el catálogo. Cada comercio debe publicar
          únicamente información que tenga autorización para compartir.
        </p>
        <p>
          Actualmente {SITE_NAME} no guarda los pedidos en su base de datos. Al
          finalizar desde el carrito se abre WhatsApp con un resumen preparado.
          Los datos de contacto, entrega o pago que el comprador escriba se
          comparten en esa conversación con la tienda y quedan también sujetos a
          las condiciones y políticas de WhatsApp.
        </p>
        <p>
          La tienda es responsable de los datos de sus clientes que reciba y
          administre por WhatsApp u otros medios.
        </p>
      </LegalSection>

      <LegalSection title="5. Proveedores y tratamiento internacional">
        <p>Para operar el servicio se utilizan proveedores tecnológicos:</p>
        <ul>
          <li>
            <strong>Supabase:</strong> autenticación, base de datos, almacenamiento
            de imágenes y envío de correos de autenticación.
          </li>
          <li>
            <strong>Google:</strong> inicio de sesión con cuenta de Google cuando
            el comercio elige esa opción.
          </li>
          <li>
            <strong>Cloudflare:</strong> alojamiento, ejecución de la aplicación,
            entrega de archivos y seguridad de la infraestructura.
          </li>
          <li>
            <strong>WhatsApp / Meta:</strong> comunicación entre compradores y
            comercios cuando la persona decide abrir un enlace de WhatsApp.
          </li>
        </ul>
        <p>
          Estos proveedores pueden tratar información en otros países. Esa
          operación puede implicar transferencias o transmisiones internacionales
          de datos, realizadas dentro de la relación necesaria para prestar el
          servicio y sujetas a las condiciones de cada proveedor y a la normativa
          aplicable.
        </p>
      </LegalSection>

      <LegalSection title="6. Cookies y carrito local">
        <p>
          Las cookies de autenticación permiten mantener la sesión del
          administrador. El carrito utiliza almacenamiento local del navegador y
          no constituye una cuenta de cliente. En el código actual no se instalan
          analítica ni cookies publicitarias de terceros.
        </p>
        <p>
          Consulta el detalle en la <a href="/cookies">política de cookies</a>.
        </p>
      </LegalSection>

      <LegalSection title="7. Conservación y eliminación">
        <p>
          La información de la cuenta y del catálogo se conserva mientras la
          tienda esté activa y durante los periodos adicionales que sean
          necesarios para atender obligaciones legales, resolver disputas,
          mantener copias de seguridad o proteger el servicio.
        </p>
        <p>
          El comercio puede editar o eliminar productos desde su panel. Para
          solicitar la eliminación de la cuenta, del perfil o de otros datos,
          escribe al correo de contacto. Algunas copias de seguridad pueden tardar
          un tiempo razonable en depurarse.
        </p>
      </LegalSection>

      <LegalSection title="8. Tus derechos y cómo ejercerlos">
        <p>
          En los términos de la legislación colombiana de protección de datos,
          puedes conocer, acceder, actualizar y rectificar tus datos; solicitar
          prueba de la autorización; obtener información sobre su uso; y, cuando
          sea procedente, revocar la autorización o solicitar la supresión.
          También puedes presentar consultas, reclamos y quejas ante la
          Superintendencia de Industria y Comercio.
        </p>
        <p>
          Para ejercerlos, envía un correo a {` `}
          <a href={SUPPORT_EMAIL_URL}>{SUPPORT_EMAIL}</a> con el asunto
          <strong> “Protección de datos”</strong>, tu nombre, el correo asociado a
          la cuenta y una descripción clara de tu solicitud. Se podrán pedir datos
          razonables para verificar tu identidad y evitar cambios no autorizados.
          Las solicitudes se atenderán dentro de los plazos legales aplicables.
        </p>
      </LegalSection>

      <LegalSection title="9. Seguridad y menores de edad">
        <p>
          Se aplican medidas técnicas como autenticación, políticas de acceso por
          propietario, conexiones HTTPS y restricciones de archivos. Ningún
          sistema es infalible, por lo que no se puede garantizar seguridad
          absoluta.
        </p>
        <p>
          El registro y la administración de tiendas están dirigidos a personas
          mayores de edad. No se busca recopilar deliberadamente datos de menores
          para crear cuentas.
        </p>
      </LegalSection>

      <LegalSection title="10. Cambios en esta política">
        <p>
          La política puede actualizarse cuando cambien el servicio, sus
          proveedores o las obligaciones aplicables. La versión y la fecha de
          actualización aparecerán al inicio del documento. Cuando un cambio
          requiera una nueva autorización, se informará por un canal razonable y,
          si corresponde, se solicitará nuevamente.
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
