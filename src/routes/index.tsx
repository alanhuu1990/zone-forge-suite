import { createFileRoute, Link } from "@tanstack/react-router";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useSettings } from "@/lib/settings-store";
import { Boxes, FileBox, Layers, PackageSearch, Wrench } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Infantry Developer Console" },
      { name: "description", content: "Tool suite for editing Infantry .itm data files on private servers." },
    ],
  }),
  component: Dashboard,
});

const TOOLS = [
  {
    to: "/items" as const,
    title: "Item Editor",
    desc: "Browse, search, and edit rows in .itm tables — weapons, ammo, armor, vehicles.",
    icon: PackageSearch,
    status: "Active",
    available: true,
  },
  {
    title: "Zone Assets",
    desc: "Inventory of zone-bound assets, sprites, and sound references.",
    icon: Layers,
    status: "Coming soon",
    available: false,
  },
  {
    title: "Blob Browser",
    desc: "Inspect and extract files from packed .blob archives.",
    icon: FileBox,
    status: "Coming soon",
    available: false,
  },
  {
    title: "Level Tools",
    desc: "Map (.lvl) inspection, region overlays, and metadata diffing.",
    icon: Boxes,
    status: "Coming soon",
    available: false,
  },
];

function Dashboard() {
  const { useMock, apiBaseUrl } = useSettings();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Developer Console</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Authoring tools for private Infantry Online zone development.
          </p>
        </div>
        <div className="rounded-md border bg-surface px-3 py-2 font-mono text-xs">
          <div className="text-muted-foreground">Backend</div>
          <div className="mt-0.5 flex items-center gap-2">
            <span>{apiBaseUrl}</span>
            <Badge variant={useMock ? "secondary" : "default"} className="font-mono">
              {useMock ? "MOCK" : "LIVE"}
            </Badge>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const card = (
            <Card
              className={
                "h-full bg-surface transition-colors " +
                (tool.available
                  ? "hover:border-primary/60 hover:bg-surface-elevated"
                  : "opacity-70")
              }
            >
              <CardHeader className="space-y-2">
                <div className="flex items-center justify-between">
                  <Icon className="h-5 w-5 text-primary" />
                  <Badge variant={tool.available ? "default" : "outline"} className="text-xs">
                    {tool.status}
                  </Badge>
                </div>
                <CardTitle className="text-base">{tool.title}</CardTitle>
                <CardDescription>{tool.desc}</CardDescription>
              </CardHeader>
            </Card>
          );
          return tool.available && tool.to ? (
            <Link key={tool.title} to={tool.to} className="block">
              {card}
            </Link>
          ) : (
            <div key={tool.title}>{card}</div>
          );
        })}
      </div>

      <div className="mt-10 rounded-md border bg-surface p-4 text-sm">
        <div className="flex items-center gap-2 font-medium">
          <Wrench className="h-4 w-4 text-primary" /> Private-server development
        </div>
        <p className="mt-1.5 text-muted-foreground">
          This console is intended for authors running their own Infantry zone servers.
          It is not affiliated with any commercial Infantry service.
        </p>
      </div>
    </div>
  );
}
