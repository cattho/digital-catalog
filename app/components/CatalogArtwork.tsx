const orderItems = [
  { amount: "1×", name: "Hamburguesa clásica", price: "$24.000" },
  { amount: "1×", name: "Papas rústicas", price: "$12.000" },
  { amount: "1×", name: "Limonada natural", price: "$8.000" },
];

export function CatalogArtwork() {
  return (
    <div
      className="catalog-art"
      role="img"
      aria-label="Ejemplo de un catálogo y un pedido recibido por WhatsApp"
    >
      <p className="catalog-art__meta" aria-hidden="true">
        <span>Vitrina digital</span>
        <span>Vol. 01</span>
      </p>
      <p className="catalog-art__word" aria-hidden="true">
        tuyo.
      </p>

      <div className="catalog-sheet">
        <div className="catalog-sheet__header">
          <span>Mi tienda</span>
          <span>Menú / 01</span>
        </div>
        <div className="catalog-sheet__image">
          <img
            src="/images/landing/hamburguesa-clasica.jpg"
            alt=""
            width="1200"
            height="900"
            fetchPriority="high"
          />
          <span>Producto destacado</span>
        </div>
        <div className="catalog-sheet__product">
          <div>
            <p>La clásica de la casa</p>
            <p className="catalog-sheet__name">Hamburguesa</p>
          </div>
          <strong>$24.000</strong>
        </div>
        <div className="catalog-sheet__footer">
          <span>Fotos que antojan</span>
          <span>Precios claros</span>
          <span aria-hidden="true">↗</span>
        </div>
      </div>

      <div className="order-note">
        <div className="order-note__heading">
          <span className="status-dot" aria-hidden="true" />
          <span>Nuevo pedido</span>
          <span>#024</span>
        </div>
        <div className="order-note__items">
          {orderItems.map((item) => (
            <div className="order-note__item" key={item.name}>
              <span>{item.amount}</span>
              <span>{item.name}</span>
              <span>{item.price}</span>
            </div>
          ))}
        </div>
        <div className="order-note__total">
          <span>Total</span>
          <strong>$44.000</strong>
        </div>
        <div className="order-note__status">
          Listo para WhatsApp <span aria-hidden="true">↗</span>
        </div>
      </div>

      <p className="catalog-art__caption">
        Una tienda que se siente tuya.
        <br />
        Un pedido que llega directo.
      </p>
    </div>
  );
}
