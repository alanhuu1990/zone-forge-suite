import { createFileRoute } from "@tanstack/react-router";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useSettings } from "@/lib/settings-store";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Infantry Developer Console" },
      { name: "description", content: "Configure backend API base URL and mock-data mode." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { apiBaseUrl, useMock, setApiBaseUrl, setUseMock } = useSettings();

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8">
      <h1 className="text-xl font-semibold">Settings</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Configure how the console talks to the backend.
      </p>

      <div className="mt-6 space-y-6 rounded-md border bg-surface p-5">
        <div className="grid gap-2">
          <Label htmlFor="api">API base URL</Label>
          <Input
            id="api"
            value={apiBaseUrl}
            onChange={(e) => setApiBaseUrl(e.target.value)}
            className="font-mono"
            placeholder="http://127.0.0.1:8000"
          />
          <p className="text-xs text-muted-foreground">
            Used when &quot;Use mock data&quot; is off. The Zone Forge API serves
            <code className="mx-1 rounded bg-surface-elevated px-1 py-0.5 text-[11px]">/api/v1/zones</code>
            and related routes (run it from <code className="rounded bg-surface-elevated px-1 py-0.5 text-[11px]">zone-forge-suite/backend</code>).
          </p>
        </div>

        <div className="flex items-start justify-between gap-4 border-t pt-5">
          <div>
            <Label htmlFor="mock" className="text-sm font-medium">Use mock data</Label>
            <p className="mt-1 text-xs text-muted-foreground">
              When on, all requests are served from in-browser fixtures so the UI is fully
              interactive without a running backend.
            </p>
          </div>
          <Switch id="mock" checked={useMock} onCheckedChange={setUseMock} />
        </div>
      </div>
    </div>
  );
}
