import modelsData from "./models.json" with { type: "json" };

const aliasMap = new Map<string, string>();

for (const model of modelsData) {
  aliasMap.set(model.id, model.id);

  for (const alias of model.aliases) {
    aliasMap.set(alias, model.id);
  }
}

export function normalizeModelId(raw: string | undefined): string | null {
  if (!raw) {
    return null;
  }

  const trimmed = raw.trim();

  if (!trimmed) {
    return null;
  }

  // Handle provider prefixes like "anthropic/claude-3-sonnet"
  let id = trimmed;
  if (id.includes("/")) {
    const parts = id.split("/");
    id = parts[parts.length - 1] ?? trimmed;
  }

  // Normalize common variants
  id = id.toLowerCase();
  id = id.replace(/_/g, "-");

  // Look up in alias map
  const normalized = aliasMap.get(id);
  return normalized ?? null;
}

export function getModelInfo(normalizedId: string): (typeof modelsData)[number] | null {
  return modelsData.find((m) => m.id === normalizedId) || null;
}

export function getAllModels(): (typeof modelsData)[number][] {
  return modelsData;
}
