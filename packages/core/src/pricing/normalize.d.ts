import modelsData from "./models.json";
export declare function normalizeModelId(raw: string | undefined): string | null;
export declare function getModelInfo(normalizedId: string): (typeof modelsData)[number] | null;
export declare function getAllModels(): (typeof modelsData)[number][];
//# sourceMappingURL=normalize.d.ts.map