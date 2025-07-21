export type LightingSuggestion = {
    lightType: string;
    color: string;
    intensity: number;
    position: [number, number, number];
    shadows: boolean;
    description: string;
};
