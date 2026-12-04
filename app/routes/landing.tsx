import { Link } from "react-router";
import type { Route } from "./+types/landing";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "CatalogoYa - Vende por WhatsApp" },
    {
      name: "description",
      content: "Crea tu catálogo digital gratis y recibe pedidos en WhatsApp.",
    },
  ];
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans">
      {/* Navbar */}
      <nav className="absolute inset-x-0 top-0 z-50 border-b border-white/10 bg-white/[0.03] backdrop-blur-xl">
        <div className="container mx-auto flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[var(--text-primary)] sm:text-xl">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-base font-black text-emerald-950 shadow-lg shadow-emerald-950/20 sm:h-9 sm:w-9 sm:text-lg">
              C
            </div>
            CatalogoYa
          </div>

          <div className="hidden items-center gap-8 text-sm font-medium text-[var(--text-secondary)] md:flex">
            <a
              href="#features"
              className="transition hover:text-[var(--text-primary)]"
            >
              Funciones
            </a>
            <a
              href="#how-it-works"
              className="transition hover:text-[var(--text-primary)]"
            >
              Cómo funciona
            </a>
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/login"
              className="hidden text-sm font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] sm:block"
            >
              Ingresar
            </Link>
            <Link
              to="/login"
              className="rounded-full bg-[var(--accent-primary)] px-4 py-2 text-center text-xs font-bold text-emerald-950 shadow-lg shadow-emerald-950/20 transition hover:bg-green-400 sm:px-5 sm:py-2.5 sm:text-sm"
            >
              Crear Tienda<span className="hidden sm:inline"> Gratis</span>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="relative isolate overflow-hidden bg-[var(--bg-dark)] pb-24 pt-32 sm:pb-32 sm:pt-40">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[860px] bg-[linear-gradient(180deg,var(--bg-gradient-start)_0%,var(--bg-gradient-end)_72%,var(--bg-dark)_100%)] sm:h-[800px]"
        />
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-0 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-emerald-400/10 blur-[120px]"
        />

        <div className="container relative z-10 mx-auto px-6 text-center">
          <div className="mx-auto max-w-4xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide text-emerald-200 shadow-sm backdrop-blur-md">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent-primary)]"></span>
              </span>
              Nuevo: Panel Administrativo
            </div>

            <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-[-0.04em] text-[var(--text-primary)] sm:text-6xl lg:text-7xl">
              Vende por{" "}
              <span className="bg-gradient-to-r from-green-300 to-[var(--accent-primary)] bg-clip-text text-transparent">
                WhatsApp
              </span>{" "}
              <br className="hidden sm:block" />
              sin complicaciones
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-xl">
              Crea tu catálogo digital en segundos. Tus clientes eligen, el
              pedido te llega al WhatsApp listo para enviar. Sin comisiones
              ocultas.
            </p>

            <div className="mt-8 flex justify-center">
              <Link
                to="/login"
                className="flex items-center justify-center gap-2 rounded-full bg-[var(--accent-primary)] px-8 py-4 text-base font-bold text-emerald-950 shadow-[0_16px_50px_-12px_rgba(34,197,94,0.65)] transition hover:-translate-y-0.5 hover:bg-green-400 active:scale-95 sm:text-lg"
              >
                Comenzar Gratis
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M17 8l4 4m0 0l-4 4m4-4H3"
                  ></path>
                </svg>
              </Link>
            </div>

            <p className="mt-4 flex items-center justify-center gap-2 text-xs font-medium text-emerald-100/70 sm:text-sm">
              <svg
                className="h-4 w-4 text-[var(--accent-primary)]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M5 13l4 4L19 7"
                />
              </svg>
              Sin tarjeta · Listo en segundos
            </p>
          </div>
        </div>

        <div className="relative mt-16 sm:mt-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-16 bottom-0"
          >
            <svg
              className="h-36 w-full"
              viewBox="0 0 1440 160"
              preserveAspectRatio="none"
            >
              <path
                fill="var(--bg-dark)"
                d="M0 104C360 8 1080 8 1440 104V160H0Z"
              />
            </svg>
            <div className="absolute inset-x-0 bottom-0 top-32 bg-[var(--bg-dark)]" />
          </div>

          <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6">
            <div
              aria-hidden="true"
              className="absolute inset-x-16 -top-8 h-40 rounded-full bg-green-500/20 blur-[90px]"
            />

            <div className="absolute -left-4 -top-6 z-20 hidden items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 shadow-2xl shadow-black/30 backdrop-blur-2xl md:flex lg:-left-20">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-emerald-950 shadow-lg shadow-green-950/30">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  />
                </svg>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-green-300">
                  Nuevo pedido
                </p>
                <p className="mt-0.5 text-sm font-bold text-white">
                  2x Combo — $45.000
                </p>
                <p className="mt-1 text-[11px] text-white/60">
                  Ahora · Recibido por WhatsApp
                </p>
              </div>
            </div>

            <div className="absolute -right-4 -bottom-6 z-20 hidden items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 shadow-2xl shadow-black/30 backdrop-blur-2xl md:flex lg:-right-16">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-green-300/20 bg-green-400/10 text-green-300">
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <div>
                <p className="text-lg font-black tracking-tight text-white">
                  0% Comisiones
                </p>
                <p className="text-[11px] text-white/60">
                  Tus ventas son tuyas
                </p>
              </div>
            </div>

            {/* Store UI Preview */}
            <div className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#0d141f] shadow-[0_35px_120px_-25px_rgba(0,0,0,0.85)] ring-1 ring-white/5">
              <div className="flex h-12 items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 sm:px-5">
                <div className="flex gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15"></span>
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15"></span>
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15"></span>
                </div>
                <div className="hidden rounded-full border border-white/10 bg-black/20 px-4 py-1 text-[10px] font-medium text-white/45 sm:block">
                  Vista previa · /mi-tienda
                </div>
                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)]"></span>
                  En línea
                </div>
              </div>

              <div className="p-4 sm:p-6">
                <div className="mb-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-green-400 to-emerald-600 text-emerald-950 shadow-lg shadow-green-950/30">
                      <svg
                        className="h-5 w-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                        />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white sm:text-base">
                        Mi Tienda
                      </p>
                      <p className="text-[11px] text-white/45">
                        Catálogo digital · Productos destacados
                      </p>
                    </div>
                  </div>
                  <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[10px] font-semibold text-white/60 sm:flex">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)]"></span>
                    Pedidos abiertos
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                  {[
                    {
                      name: "Combo personal",
                      price: "$22.500",
                      image:
                        "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=500&q=80",
                    },
                    {
                      name: "Hamburguesa clásica",
                      price: "$24.000",
                      image:
                        "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=500&q=80",
                    },
                    {
                      name: "Papas rústicas",
                      price: "$12.000",
                      image:
                        "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=500&q=80",
                    },
                    {
                      name: "Limonada natural",
                      price: "$8.000",
                      image:
                        "https://images.unsplash.com/photo-1621263764928-df1444c5e859?auto=format&fit=crop&w=500&q=80",
                    },
                  ].map((product) => (
                    <div
                      key={product.name}
                      className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.045] p-2.5 shadow-lg shadow-black/10 sm:p-3"
                    >
                      <div className="h-24 overflow-hidden rounded-xl bg-white/5 sm:h-32">
                        <img
                          src={product.image}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      </div>
                      <p className="mt-3 truncate text-xs font-semibold text-white/85 sm:text-sm">
                        {product.name}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-white sm:text-base">
                          {product.price}
                        </span>
                        <span
                          aria-hidden="true"
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-emerald-950 shadow-md shadow-green-950/20"
                        >
                          <svg
                            className="h-3.5 w-3.5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2.5"
                              d="M12 5v14M5 12h14"
                            />
                          </svg>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/20 p-3">
                  <div className="flex items-center gap-2 text-[10px] text-white/45 sm:text-xs">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)]"></span>
                    Tu catálogo, listo para recibir pedidos
                  </div>
                  <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-[10px] font-bold text-white sm:text-xs">
                    <svg
                      className="h-3.5 w-3.5 text-green-300"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2 5h12"
                      />
                    </svg>
                    Carrito · 2
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Stats Section */}
      <section className="py-12 bg-gray-50 border-y border-gray-100">
        <div className="container mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { label: "Negocios activos", value: "2,500+" },
            { label: "Pedidos procesados", value: "50K+" },
            { label: "Clientes satisfechos", value: "98%" },
            { label: "Para crear tu tienda", value: "< 30s" },
          ].map((stat, i) => (
            <div key={i}>
              <div className="text-3xl sm:text-4xl font-extrabold text-green-600 mb-1 tracking-tight">
                {stat.value}
              </div>
              <div className="text-sm font-medium text-gray-500">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 relative bg-white">
        <div className="container mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <h2 className="text-3xl sm:text-5xl font-bold text-gray-900 tracking-tight">
              Todo lo que necesitas para vender más
            </h2>
            <p className="text-gray-500 text-lg">
              Herramientas poderosas y fáciles de usar para hacer crecer tu
              negocio.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                title: "Catálogo optimizado",
                desc: "Tu catálogo se ve perfecto en cualquier dispositivo. Carga rápida y navegación intuitiva.",
                icon: (
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
                    ></path>
                  </svg>
                ),
              },
              {
                title: "Pedidos por WhatsApp",
                desc: "Recibe los pedidos directamente en tu WhatsApp con todos los detalles listos.",
                icon: (
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                    ></path>
                  </svg>
                ),
              },
              {
                title: "Panel Administrativo",
                desc: "Gestiona tus productos y configuración visual de la tienda muy fácilmente.",
                icon: (
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
                    ></path>
                  </svg>
                ),
              },
            ].map((feature, i) => (
              <div
                key={i}
                className="bg-gray-50 border border-gray-100 p-8 rounded-3xl hover:shadow-xl hover:shadow-gray-200/50 transition group duration-300"
              >
                <div className="w-12 h-12 bg-white border border-gray-100 rounded-xl flex items-center justify-center text-green-600 shadow-sm group-hover:bg-green-600 group-hover:text-white transition mb-6">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold mb-3 text-gray-900">
                  {feature.title}
                </h3>
                <p className="text-gray-500 leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Steps Section */}
      <section id="how-it-works" className="py-24 bg-gray-900 text-white">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-5xl font-bold mb-4">
              Empieza a vender en 4 simples pasos
            </h2>
            <p className="text-gray-400 text-lg">
              No necesitas experiencia técnica.
            </p>
          </div>

          <div className="grid md:grid-cols-4 gap-8">
            {[
              {
                num: "01",
                title: "Crea tu cuenta",
                desc: "Regístrate gratis en menos de 1 minuto.",
              },
              {
                num: "02",
                title: "Agrega productos",
                desc: "Sube fotos, precios y descripciones.",
              },
              {
                num: "03",
                title: "Comparte enlace",
                desc: "Envía tu catálogo por redes sociales.",
              },
              {
                num: "04",
                title: "Recibe pedidos",
                desc: "Los pedidos llegan directo a tu WhatsApp.",
              },
            ].map((step, i) => (
              <div key={i} className="relative group">
                <div className="text-6xl font-black text-white/10 mb-4 transition group-hover:text-green-500/20">
                  {step.num}
                </div>
                <h3 className="text-xl font-bold mb-2 text-white">
                  {step.title}
                </h3>
                <p className="text-sm text-gray-400 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="py-12 border-t border-gray-100 bg-white text-center text-gray-500">
        <p>
          © {new Date().getFullYear()} CatalogoYa. Todos los derechos
          reservados.
        </p>
      </footer>
    </div>
  );
}
