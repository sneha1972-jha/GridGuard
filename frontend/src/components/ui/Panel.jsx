export function Panel({ title, description, action, children, className = "" }) {
  return (
    <section
      className={`flex flex-col rounded-card border border-line bg-surface ${className}`}
    >
      {(title || action) && (
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="flex min-w-0 flex-col gap-0.5">
            {title && (
              <h2 className="text-sm font-semibold text-ink text-balance">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-xs text-ink-muted text-pretty">{description}</p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className="flex flex-1 flex-col">{children}</div>
    </section>
  );
}

export function PanelLink({ href, children }) {
  return (
    <a
      href={href}
      className="text-xs font-medium text-accent hover:text-accent-strong"
    >
      {children}
    </a>
  );
}
