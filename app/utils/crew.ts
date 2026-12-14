export interface CrewMember {
  name: string;
  avatar?: string;
}

export interface CrewGroup {
  groupName: { zh: string; en: string };
  members: CrewMember[];
}

const crewOrigin = "https://crew.twbronycon.org";
const maxRosterBytes = 64 * 1024;
const maxGroups = 32;
const maxCredits = 512;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    Object.getPrototypeOf(value) === Object.prototype
  );
}

function isLabel(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value === value.trim() &&
    /^.{1,120}$/su.test(value)
  );
}

function isPortraitUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return (
      url.origin === crewOrigin &&
      /^\/avatars\/[a-f0-9]{64}\.webp$/.test(url.pathname) &&
      value === `${crewOrigin}${url.pathname}`
    );
  } catch {
    return false;
  }
}

function isCrewMember(value: unknown): value is CrewMember {
  if (
    !isPlainRecord(value) ||
    !Object.hasOwn(value, "name") ||
    !isLabel(value.name)
  ) {
    return false;
  }
  const keys = Object.keys(value).length;
  return Object.hasOwn(value, "avatar")
    ? keys === 2 && isPortraitUrl(value.avatar)
    : keys === 1;
}

function isCrewRoster(value: unknown): value is CrewGroup[] {
  if (!Array.isArray(value) || !value.length || value.length > maxGroups) {
    return false;
  }
  let credits = 0;
  for (const group of value) {
    if (
      !isPlainRecord(group) ||
      Object.keys(group).length !== 2 ||
      !Object.hasOwn(group, "groupName") ||
      !Object.hasOwn(group, "members") ||
      !isPlainRecord(group.groupName) ||
      Object.keys(group.groupName).length !== 2 ||
      !Object.hasOwn(group.groupName, "zh") ||
      !Object.hasOwn(group.groupName, "en") ||
      !isLabel(group.groupName.zh) ||
      !isLabel(group.groupName.en) ||
      !Array.isArray(group.members)
    ) {
      return false;
    }
    credits += group.members.length;
    if (credits > maxCredits || !group.members.every(isCrewMember))
      return false;
  }
  return credits > 0;
}

async function readRosterJson(
  body: ReadableStream<Uint8Array>,
): Promise<unknown> {
  const reader = body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let json = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxRosterBytes) {
        await reader.cancel();
        return;
      }
      json += decoder.decode(value, { stream: true });
    }
    return JSON.parse(json + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

export async function fetchCrewRoster(
  signal: AbortSignal,
): Promise<CrewGroup[] | undefined> {
  let value: unknown;
  try {
    const response = await fetch(`${crewOrigin}/rosters/2026.json`, {
      credentials: "omit",
      redirect: "error",
      priority: "low",
      signal,
    });
    const contentType = response.headers.get("content-type");
    if (
      !response.ok ||
      !response.body ||
      !/^application\/json(?:\s*;|$)/i.test(contentType ?? "")
    ) {
      return;
    }
    value = await readRosterJson(response.body);
  } catch {
    return;
  }
  return !signal.aborted && isCrewRoster(value) ? value : undefined;
}
