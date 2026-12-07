import { Link } from "react-router";

type BrandProps = {
  inverse?: boolean;
  className?: string;
};

export function Brand({ inverse = false, className = "" }: BrandProps) {
  return (
    <Link
      to="/"
      className={`brand ${inverse ? "brand--inverse" : ""} ${className}`.trim()}
      aria-label="CatalogoYa, ir al inicio"
    >
      <span className="brand__mark" aria-hidden="true">
        C
      </span>
      <span className="brand__wordmark">
        Catalogo<span>Ya</span>
      </span>
    </Link>
  );
}
