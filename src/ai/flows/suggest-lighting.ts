'use server';

/**
 * @fileOverview Lighting suggestion AI agent.
 *
 * - suggestLighting - A function that suggests lighting configurations for a 3D model.
 * - SuggestLightingInput - The input type for the suggestLighting function.
 * - SuggestLightingOutput - The return type for the suggestLighting function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestLightingInputSchema = z.object({
  modelType: z.string().describe('The type of the 3D model (e.g., .obj, .stl, .gltf).'),
  modelDescription: z.string().describe('A description of the 3D model, including its materials, colors, and purpose.'),
  userPreferences: z.string().optional().describe('Optional user preferences for the lighting, such as warm or cool lighting, specific colors, or desired mood.'),
});
export type SuggestLightingInput = z.infer<typeof SuggestLightingInputSchema>;

const SuggestLightingOutputSchema = z.object({
  lightingSuggestions: z.array(
    z.object({
      lightType: z.string().describe('The type of light (e.g., ambient, directional, point).'),
      color: z.string().describe('The color of the light in hex format (e.g., #FFFFFF).'),
      intensity: z.number().describe('The intensity of the light (e.g., 0.5, 1.0, 2.0).'),
      position: z.array(z.number()).length(3).describe('The position of the light in 3D space (e.g., [1, 2, 3]).'),
      shadows: z.boolean().describe('Whether the light should cast shadows.'),
      description: z.string().describe('A description of the lighting configuration and its intended effect.'),
    })
  ).describe('An array of suggested lighting configurations.'),
});
export type SuggestLightingOutput = z.infer<typeof SuggestLightingOutputSchema>;

export async function suggestLighting(input: SuggestLightingInput): Promise<SuggestLightingOutput> {
  // return suggestLightingFlow(input);
  // MOCK IMPLEMENTATION
  console.log('Using mock lighting suggestions for input:', input);
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        lightingSuggestions: [
          {
            lightType: 'ambient',
            color: '#FFFFFF',
            intensity: 0.5,
            position: [0, 0, 0],
            shadows: false,
            description: 'A soft ambient light to provide basic illumination.',
          },
          {
            lightType: 'directional',
            color: '#FFFFFF',
            intensity: 1,
            position: [5, 5, 5],
            shadows: true,
            description: 'A bright key light to create strong highlights and shadows, mimicking sunlight.',
          },
          {
            lightType: 'point',
            color: '#ffddaa',
            intensity: 0.8,
            position: [-5, 3, 2],
            shadows: false,
            description: 'A warm fill light to soften shadows and add a pleasant color tone.',
          },
        ],
      });
    }, 1000); // Simulate network delay
  });
}

const prompt = ai.definePrompt({
  name: 'suggestLightingPrompt',
  input: {schema: SuggestLightingInputSchema},
  output: {schema: SuggestLightingOutputSchema},
  prompt: `You are an expert in 3D model lighting.

You will receive a description of a 3D model, its type, and optional user preferences.
Based on this information, you will suggest several lighting configurations to enhance the model's visual appeal.
Each configuration should include the light type, color, intensity, position, shadow settings, and a description of the intended effect.

Model Type: {{{modelType}}}
Model Description: {{{modelDescription}}}
User Preferences: {{{userPreferences}}}

Please provide at least three distinct lighting suggestions, each optimized for different visual effects or purposes.
`,
});

const suggestLightingFlow = ai.defineFlow(
  {
    name: 'suggestLightingFlow',
    inputSchema: SuggestLightingInputSchema,
    outputSchema: SuggestLightingOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
