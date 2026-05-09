import { useSettings } from "../settings-store";
import { MOCK_ZONES, getMockItems, patchMockItem } from "./mock-data";
import type { ItemRow, PagedItems, Zone } from "./types";

const delay = (ms = 120) => new Promise((r) => setTimeout(r, ms));

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const { apiBaseUrl } = useSettings.getState();
  const res = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

export async function listZones(): Promise<Zone[]> {
  if (useSettings.getState().useMock) {
    await delay(50);
    return MOCK_ZONES;
  }
  return fetchJson<Zone[]>(`/api/v1/zones`);
}

export async function listItems(zoneId: string): Promise<PagedItems> {
  if (useSettings.getState().useMock) {
    await delay();
    const items = getMockItems(zoneId);
    return { items, total: items.length, page: 1, pageSize: items.length };
  }
  return fetchJson<PagedItems>(`/api/v1/zones/${zoneId}/items`);
}

export async function getItem(zoneId: string, lineNumber: number): Promise<ItemRow> {
  if (useSettings.getState().useMock) {
    await delay(40);
    const items = getMockItems(zoneId);
    const item = items.find((r) => r.lineNumber === lineNumber);
    if (!item) throw new Error("Not found");
    return item;
  }
  return fetchJson<ItemRow>(`/api/v1/zones/${zoneId}/items/${lineNumber}`);
}

export interface PatchItemInput {
  rawFields?: string[];
  overrides?: Partial<ItemRow>;
}

export async function patchItem(
  zoneId: string,
  lineNumber: number,
  patch: PatchItemInput,
): Promise<ItemRow> {
  if (useSettings.getState().useMock) {
    await delay(180);
    return patchMockItem(zoneId, lineNumber, {
      ...(patch.overrides ?? {}),
      ...(patch.rawFields ? { rawFields: patch.rawFields } : {}),
    });
  }
  return fetchJson<ItemRow>(`/api/v1/zones/${zoneId}/items/${lineNumber}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}
