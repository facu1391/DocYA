// One navigation, memory only. Never put health content in URLs or browser storage.
let draft: { owner: string; type: string; expires: number; text: string } | undefined;

export function prepareDraft(type: string, text: string) {
  draft = undefined;
  if (!text) return;
  try {
    const owner = String(JSON.parse(localStorage.getItem("pedir_user") || "{}").id || "");
    if (owner) draft = { owner, type, text, expires: Date.now() + 600000 };
  } catch { /* A blocked storage read must not interrupt the request. */ }
}

export function takeDraft(owner: string, type: string) {
  const candidate = draft;
  draft = undefined;
  return candidate && candidate.owner === owner && candidate.type === type && candidate.expires > Date.now()
    ? candidate.text : "";
}
