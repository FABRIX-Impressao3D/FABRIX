import { Link, NavLink, Outlet } from "react-router";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `font-semibold ${isActive ? "text-action" : "text-ink hover:text-action"}`;

const MainLayout = () => {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link to="/" className="text-xl font-bold text-navy">
            FABRIX
          </Link>
          <nav className="flex gap-6 text-sm">
            <NavLink to="/" end className={navLinkClass}>
              Início
            </NavLink>
            <NavLink to="/catalogo" className={navLinkClass}>
              Catálogo
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-navy">
        <div className="mx-auto max-w-7xl px-6 py-8 text-sm text-ink-on-dark">
          &copy; FABRIX — Marketplace de modelo 3D imprimíveis.
        </div>
      </footer>
    </div>
  );
};

export default MainLayout;
