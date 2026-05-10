import { useSettings } from "../settings-store";
import type {
  ItemRow,
  PagedItems,
  ScanResponse,
  ValidationReport,
  ValidationRequestBody,
  Zone,
} from "./types";

/** Thrown when the FastAPI backend returns a non-2xx JSON body with `detail` / `code`. */
export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const { apiBaseUrl } = useSettings.getState();
  const res = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });

  if (!res.ok) {
    let detail = `${res.status} ${res.statusText}`;
    let code: string | undefined;
    try {
      const j = (await res.json()) as { detail?: unknown; code?: string };
      if (j && typeof j === "object") {
        if (typeof j.detail === "string") {
          detail = j.detail;
        } else if (j.detail != null) {
          detail = JSON.stringify(j.detail);
        }
        if (typeof j.code === "string") {
          code = j.code;
        }
      }
    } catch {
      /* ignore non-JSON error bodies */
    }
    const msg = code ? `${code}: ${detail}` : detail;
    throw new ApiRequestError(msg, res.status, code);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  // Surface backend/proxy regressions loudly instead of returning a silent
  // `undefined` that would only blow up later in the call site (e.g. when
  // a query selector tries to read `.items`).
  const ct = res.headers.get("content-type");
  if (!ct?.includes("application/json")) {
    let snippet = "";
    try {
      snippet = (await res.text()).slice(0, 200);
    } catch {
      /* response body already consumed or unreadable */
    }
    throw new ApiRequestError(
      `Unexpected response content-type: ${ct ?? "(missing)"}${
        snippet ? ` — body starts with: ${snippet}` : ""
      }`,
      res.status,
      "INVALID_RESPONSE",
    );
  }

  return res.json() as Promise<T>;
}

export async function listZones(): Promise<Zone[]> {
  return fetchJson<Zone[]>(`/api/v1/zones`);
}

export async function listItems(zoneId: string): Promise<PagedItems> {
  return fetchJson<PagedItems>(`/api/v1/zones/${zoneId}/items`);
}

export async function getItem(zoneId: string, lineNumber: number): Promise<ItemRow> {
  return fetchJson<ItemRow>(`/api/v1/zones/${zoneId}/items/${lineNumber}`);
}

export interface PatchItemInput {
  rawFields?: string[];
  overrides?: Partial<
    Pick<ItemRow, "name" | "category" | "macro" | "description">
  >;
}

export async function patchItem(
  zoneId: string,
  lineNumber: number,
  patch: PatchItemInput,
): Promise<ItemRow> {
  return fetchJson<ItemRow>(`/api/v1/zones/${zoneId}/items/${lineNumber}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

/** Server-side validation scan (live mode only). Mock mode should use client-side rules on loaded items. */
export async function validateZone(
  zoneId: string,
  body?: ValidationRequestBody,
): Promise<ValidationReport> {
  return fetchJson<ValidationReport>(`/api/v1/zones/${zoneId}/validation`, {
    method: "POST",
    body: JSON.stringify(body ?? {}),
  });
}

/** Add a single .itm file by absolute path. */
export async function addZone(path: string): Promise<Zone> {
  return fetchJson<Zone>(`/api/v1/zones/add`, {
    method: "POST",
    body: JSON.stringify({ path }),
  });
}

/** Scan a directory for .itm files and register them as zones. */
export async function scanZones(
  directory: string,
  recursive: boolean,
): Promise<ScanResponse> {
  return fetchJson<ScanResponse>(`/api/v1/zones/scan`, {
    method: "POST",
    body: JSON.stringify({ directory, recursive }),
  });
}
