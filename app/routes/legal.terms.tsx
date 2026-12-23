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
    { title: "Términos y condiciones — CatalogoYa" },
    {
      name: "description",
      content:
        "Condiciones para crear y administrar una tienda, publicar productos y recibir contactos por WhatsApp con CatalogoYa.",
    },
  ];
}

export default function TermsPage() {
  return (
    <LegalLayout
      title="Términos y condiciones"
      intro="Estas condiciones definen qué ofrece CatalogoYa y qué responsabilidades conserva cada persona al utilizarlo."
    >
      <LegalSection title="1. Quién ofrece el servicio">
        <p>
          {SITE_NAME} es operado por {SITE_CREATOR_LEGAL_NAME}
          {` (“${SITE_CREATOR_HANDLE}”)`}, persona natural en {SITE_OPERATOR_LOCATION}. Para cualquier consulta sobre estas condiciones puedes escribir a{` `}
          <a href={SUPPORT_EMAIL_URL}>{SUPPORT_EMAIL}</a>.
        </p>
        <p>
          Al crear una cuenta o utilizar el panel de administración aceptas estas
          condiciones y la <a href="/privacidad">política de privacidad</a>. Si no
          estás de acuerdo, no debes crear ni administrar una tienda.
        </p>
      </LegalSection>

      <LegalSection title="2. Qué hace CatalogoYa">
        <p>
          La plataforma permite crear una página pública de productos, administrar
          su contenido y generar mensajes de contacto o pedidos que se abren en
          WhatsApp. Actualmente el servicio se ofrece sin cobrar comisiones por
          las ventas realizadas entre comercios y sus clientes.
        </p>
        <p>
          {SITE_NAME} no es la tienda que vende los productos, no procesa pagos,
          no interviene en la negociación y no se encarga de la entrega. La
          relación de compra, si se concreta, existe exclusivamente entre el
          comercio y su cliente.
        </p>
      </LegalSection>

      <LegalSection title="3. Cuenta y seguridad">
        <p>Quien crea una cuenta se compromete a:</p>
        <ul>
          <li>Ser mayor de edad y proporcionar información veraz.</li>
          <li>
            Conservar de forma segura su contraseña y el acceso al correo o a la
            cuenta de Google con la que inicia sesión.
          </li>
          <li>No compartir credenciales ni intentar acceder a cuentas ajenas.</li>
          <li>Avisar por el canal de contacto si detecta un uso no autorizado.</li>
        </ul>
        <p>
          Las acciones realizadas desde una cuenta son responsabilidad de su
          titular, sin perjuicio de las medidas de seguridad que corresponda
          aplicar ante un incidente.
        </p>
      </LegalSection>

      <LegalSection title="4. Responsabilidades de cada comercio">
        <p>Cada comercio es responsable de:</p>
        <ul>
          <li>
            La veracidad de nombres, precios, descripciones, disponibilidad e
            imágenes publicadas.
          </li>
          <li>
            Contar con los derechos y autorizaciones necesarios sobre su contenido
            y sobre cualquier dato personal que publique.
          </li>
          <li>
            Atender pedidos, pagos, entregas, garantías, devoluciones, reclamos y
            obligaciones de facturación o consumo que le correspondan.
          </li>
          <li>
            Tratar lícitamente los datos de sus clientes recibidos por WhatsApp u
            otros canales.
          </li>
          <li>Cumplir las normas aplicables a su actividad comercial.</li>
        </ul>
      </LegalSection>

      <LegalSection title="5. WhatsApp y servicios de terceros">
        <p>
          Los enlaces de pedidos y contacto abren WhatsApp, un servicio independiente
          de {SITE_NAME}. Su disponibilidad y el tratamiento de la información
          dentro de esa plataforma dependen de WhatsApp / Meta y de sus propias
          condiciones. La infraestructura de {SITE_NAME} también depende de
          Supabase y Cloudflare.
        </p>
      </LegalSection>

      <LegalSection title="6. Contenido y usos no permitidos">
        <p>No está permitido usar el servicio para:</p>
        <ul>
          <li>Publicar contenido ilegal, engañoso, ofensivo o que infrinja derechos de terceros.</li>
          <li>Ofrecer productos prohibidos o actividades fraudulentas.</li>
          <li>Publicar datos personales de otras personas sin autorización.</li>
          <li>Distribuir malware, intentar vulnerar la seguridad o sobrecargar el servicio.</li>
          <li>Suplantar a otras personas, comercios o marcas.</li>
        </ul>
        <p>
          Se podrán limitar o retirar contenidos y cuentas que incumplan estas
          condiciones, ataquen la seguridad o puedan generar responsabilidad para
          terceros, con las comunicaciones que resulten procedentes.
        </p>
      </LegalSection>

      <LegalSection title="7. Contenido y propiedad intelectual">
        <p>
          Cada comercio conserva los derechos que tenga sobre el contenido que
          sube y autoriza su alojamiento, reproducción y visualización pública
          únicamente en la medida necesaria para operar y compartir el catálogo.
        </p>
        <p>
          El nombre {SITE_NAME}, su diseño, código y elementos distintivos no se
          ceden al crear una tienda. No se permite hacerse pasar por el proyecto ni
          utilizar su identidad para inducir a error.
        </p>
      </LegalSection>

      <LegalSection title="8. Disponibilidad y cambios del servicio">
        <p>
          Se busca mantener un servicio estable, pero pueden ocurrir mantenimientos,
          fallos de proveedores o interrupciones. No se garantiza disponibilidad
          ininterrumpida ni que el servicio se ajuste a todas las necesidades de
          cada negocio.
        </p>
        <p>
          Las funciones pueden mejorar, cambiar o retirarse. Si en el futuro se
          introducen cobros o cambios relevantes, se informarán antes de que se
          apliquen a los usuarios afectados.
        </p>
      </LegalSection>

      <LegalSection title="9. Responsabilidad y derechos irrenunciables">
        <p>
          Dentro de los límites permitidos por la ley, {SITE_NAME} no responde por
          acuerdos comerciales entre tiendas y clientes, ni por el contenido que
          los comercios publiquen o los mensajes que mantengan en servicios de
          terceros. Nada en estas condiciones excluye derechos o responsabilidades
          que legalmente no puedan renunciarse o limitarse.
        </p>
      </LegalSection>

      <LegalSection title="10. Cancelación, cambios y legislación">
        <p>
          Puedes dejar de usar el servicio y solicitar la eliminación de tu cuenta
          mediante el correo de contacto. La eliminación estará sujeta a la
          verificación de identidad y a las obligaciones de conservación descritas
          en la política de privacidad.
        </p>
        <p>
          Estas condiciones se rigen por las leyes de Colombia. Su versión y fecha
          de actualización aparecen al inicio. Los cambios posteriores se
          comunicarán por medios razonables y, cuando sea necesario, se solicitará
          una nueva aceptación.
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
