import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addZone, scanZones } from "@/lib/api/endpoints";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FolderSearch, Loader2, Plus } from "lucide-react";

export function ZoneDiscoveryDialog() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);

  // --- Manual add ---
  const [manualPath, setManualPath] = useState("");
  const addMut = useMutation({
    mutationFn: (path: string) => addZone(path),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["zones"] });
      setManualPath("");
    },
  });

  // --- Directory scan ---
  const [scanDir, setScanDir] = useState("");
  const [recursive, setRecursive] = useState(true);
  const scanMut = useMutation({
    mutationFn: ({ dir, rec }: { dir: string; rec: boolean }) => scanZones(dir, rec),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["zones"] });
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" className="h-8 w-8" title="Add zones">
          <FolderSearch className="h-3.5 w-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Add Zones</DialogTitle>
          <DialogDescription>
            Add a single .itm file by path, or scan a directory to discover .itm files.
          </DialogDescription>
        </DialogHeader>

        {/* ---- Manual path ---- */}
        <div className="space-y-2">
          <Label htmlFor="manual-path" className="text-xs font-medium">
            Manual .itm path
          </Label>
          <div className="flex gap-2">
            <Input
              id="manual-path"
              value={manualPath}
              onChange={(e) => setManualPath(e.target.value)}
              placeholder="D:\\path\\to\\zone.itm"
              className="flex-1 font-mono text-xs"
            />
            <Button
              size="sm"
              disabled={!manualPath.trim() || addMut.isPending}
              onClick={() => addMut.mutate(manualPath.trim())}
            >
              {addMut.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              <span className="ml-1">Add</span>
            </Button>
          </div>
          {addMut.isSuccess && (
            <p className="text-xs text-green-500">
              Added: {addMut.data.name} ({addMut.data.path})
            </p>
          )}
          {addMut.isError && (
            <p className="text-xs text-destructive">{(addMut.error as Error).message}</p>
          )}
        </div>

        <div className="border-t" />

        {/* ---- Directory scan ---- */}
        <div className="space-y-2">
          <Label htmlFor="scan-dir" className="text-xs font-medium">
            Scan directory for .itm files
          </Label>
          <div className="flex gap-2">
            <Input
              id="scan-dir"
              value={scanDir}
              onChange={(e) => setScanDir(e.target.value)}
              placeholder="D:\\path\\to\\assets"
              className="flex-1 font-mono text-xs"
            />
            <Button
              size="sm"
              disabled={!scanDir.trim() || scanMut.isPending}
              onClick={() => scanMut.mutate({ dir: scanDir.trim(), rec: recursive })}
            >
              {scanMut.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FolderSearch className="h-3.5 w-3.5" />
              )}
              <span className="ml-1">Scan</span>
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="recursive"
              checked={recursive}
              onCheckedChange={(v) => setRecursive(v === true)}
            />
            <Label htmlFor="recursive" className="text-xs">
              Include subfolders
            </Label>
          </div>
          {scanMut.isSuccess && (
            <p className="text-xs text-green-500">
              Found {scanMut.data.added.length} new zone(s)
              {scanMut.data.skipped > 0 && `, ${scanMut.data.skipped} already known`}.
            </p>
          )}
          {scanMut.isError && (
            <p className="text-xs text-destructive">{(scanMut.error as Error).message}</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
