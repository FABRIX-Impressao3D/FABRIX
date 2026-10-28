import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { NavLink } from "react-router";
import { getInitials } from "../../lib/format";

export type SideMenuItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
};

type SideMenuProps = {
  name: string;
  caption: string;
  items: SideMenuItem[];
  children: ReactNode;
};

const SideMenu = ({ name, caption, items, children }: SideMenuProps) => {
  return (
    <aside className="flex w-60 shrink-0 flex-col gap-3 rounded-xl border border-line bg-card p-4 [view-transition-name:side-menu]">
      <div className="flex items-center gap-3 border-b border-line pb-4">
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-soft text-sm font-semibold text-action"
        >
          {getInitials(name)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{name}</p>
          <p className="text-[11px] text-ink-muted">{caption}</p>
        </div>
      </div>

      <nav aria-label={caption}>
        <ul className="flex flex-col gap-1">
          {items.map(({ to, label, icon: Icon, end = true }) => (
            <li key={to}>
              <NavLink
                viewTransition
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex h-11 items-center gap-3 rounded-lg px-3 text-[13px] font-semibold ${
                    isActive
                      ? "bg-blue-soft text-action"
                      : "text-ink hover:bg-page"
                  }`
                }
              >
                <Icon size={18} aria-hidden />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex flex-col gap-2 border-t border-line pt-4 text-[13px]">
        {children}
      </div>
    </aside>
  );
};

export default SideMenu;
