import { Zap } from "lucide-react";
import { NAV_GROUPS } from "../../config/navigation";

export function Sidebar({ activeRoute, badges, connection, onNavigate, compact }) {
  const labelClass = compact ? "md:max-lg:sr-only" : "";

  return (
    <div className="flex h-full flex-col bg-navy-900 text-navy-300">
      <div
        className={`flex h-16 items-center gap-3 border-b border-navy-800 px-5 ${
          compact ? "md:max-lg:justify-center md:max-lg:px-0" : ""
        }`}
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-bright/15 text-accent-bright">
          <Zap size={18} aria-hidden="true" />
        </span>
        <span className={`flex flex-col leading-tight ${labelClass}`}>
          <span className="text-sm font-semibold tracking-wide text-surface">
            GridGuard
          </span>
          <span className="font-mono text-[11px] text-navy-400">
            v2.0 · Asset Ops
          </span>
        </span>
      </div>

      <nav aria-label="Primary" className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="flex flex-col gap-1">
            <p
              className={`px-3 pb-1 text-[11px] font-medium uppercase tracking-wider text-navy-400 ${labelClass}`}
            >
              {group.label}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = item.id === activeRoute;
              const badgeValue = item.badge ? badges[item.badge] : 0;

              return (
                <a
                  key={item.id}
                  href={`#/${item.id}`}
                  onClick={onNavigate}
                  aria-current={isActive ? "page" : undefined}
                  title={compact ? item.label : undefined}
                  className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                    compact ? "md:max-lg:justify-center md:max-lg:px-0" : ""
                  } ${
                    isActive
                      ? "bg-navy-800 font-medium text-surface"
                      : "hover:bg-navy-800/60 hover:text-surface"
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-full bg-accent-bright"
                    />
                  )}
                  <Icon
                    size={18}
                    aria-hidden="true"
                    className={isActive ? "text-accent-bright" : ""}
                  />
                  <span className={`flex-1 ${labelClass}`}>{item.label}</span>
                  {badgeValue > 0 && (
                    <span
                      className={`rounded-full bg-crit px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-surface tabular ${
                        compact
                          ? "md:max-lg:absolute md:max-lg:top-0.5 md:max-lg:right-1.5"
                          : ""
                      }`}
                    >
                      {badgeValue}
                      <span className="sr-only"> active</span>
                    </span>
                  )}
                </a>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-navy-800 px-4 py-4">
        <div
          className={`flex items-center gap-2.5 ${
            compact ? "md:max-lg:justify-center" : ""
          }`}
          title={compact ? connection.label : undefined}
        >
          <span
            aria-hidden="true"
            className={`size-2 shrink-0 rounded-full ${connection.dotClass}`}
          />
          <span className={`flex min-w-0 flex-col ${labelClass}`}>
            <span className="text-xs font-medium text-surface">
              {connection.label}
            </span>
            <span className="truncate font-mono text-[11px] text-navy-400">
              {connection.host}
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
