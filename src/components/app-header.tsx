import { Link, useRouterState } from "@tanstack/react-router";
import { useSettings } from "@/lib/settings-store";
import { Terminal } from "lucide-react";

const NAV: { to: "/" | "/items" | "/items/validate" | "/settings"; label: string; exact?: boolean }[] = [
  { to: "/", label: "Dashboard", exact: true },
  { to: "/items", label: "Item Editor" },
  { to: "/items/validate", label: "Validate" },
  { to: "/settings", label: "Settings" },
];

export function AppHeader() {
  const useMock = useSettings((s) => s.useMock);
  const apiBaseUrl = useSettings((s) => s.apiBaseUrl);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <header className="sticky top-0 z-30 border-b bg-surface/90 backdrop-blur supports-[backdrop-filter]:bg-surface/70">
      <div className="flex h-12 items-center gap-6 px-4">
        <Link to="/" className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold tracking-tight">
            Infantry Developer Console
          </span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          {NAV.map((item) => {
            const active = item.exact
              ? pathname === item.to
              : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={
                  "rounded-md px-2.5 py-1.5 transition-colors " +
                  (active
                    ? "bg-surface-elevated text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-surface-elevated/60")
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-3 font-mono text-xs">
          <span className="text-muted-foreground hidden md:inline">{apiBaseUrl}</span>
          <span
            className={
              "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 " +
              (useMock
                ? "border-warning/50 text-warning"
                : "border-success/50 text-success")
            }
          >
            <span
              className={
                "h-1.5 w-1.5 rounded-full " +
                (useMock ? "bg-warning" : "bg-success")
              }
            />
            {useMock ? "MOCK" : "LIVE"}
          </span>
        </div>
      </div>
    </header>
  );
}
