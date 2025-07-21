'use client';

import { useState, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Upload, Lightbulb, Wand2, Loader2, Info } from 'lucide-react';

import { suggestLighting } from '@/ai/flows/suggest-lighting';
import type { LightingSuggestion } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

interface ControlsPanelProps {
  onFileChange: (file: File | null) => void;
  onLightingChange: (config: LightingSuggestion[]) => void;
  fileName: string;
  modelFile: File | null;
}

const formSchema = z.object({
  modelDescription: z.string().min(10, 'Please provide a more detailed description.').max(500),
  userPreferences: z.string().max(500).optional(),
});

export function ControlsPanel({ onFileChange, onLightingChange, fileName, modelFile }: ControlsPanelProps) {
  const [suggestions, setSuggestions] = useState<LightingSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      modelDescription: '',
      userPreferences: '',
    },
  });

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    onFileChange(file || null);
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!modelFile) {
      toast({
        variant: 'destructive',
        title: 'No Model Loaded',
        description: 'Please upload a 3D model file first.',
      });
      return;
    }
    setIsLoading(true);
    try {
      const result = await suggestLighting({
        modelType: modelFile.name.split('.').pop() || '',
        ...values,
      });
      setSuggestions(result.lightingSuggestions);
      onLightingChange(result.lightingSuggestions);
      toast({
        title: 'Lighting Updated',
        description: 'New lighting suggestions have been applied to the scene.',
      });
    } catch (error) {
      console.error('Error suggesting lighting:', error);
      toast({
        variant: 'destructive',
        title: 'AI Error',
        description: 'Could not generate lighting suggestions. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Accordion type="multiple" defaultValue={['upload', 'ai-lighting']} className="w-full px-4">
      <AccordionItem value="upload">
        <AccordionTrigger className="text-base">
          <div className="flex items-center gap-2">
            <Upload className="h-4 w-4" />
            <span>Model</span>
          </div>
        </AccordionTrigger>
        <AccordionContent className="space-y-4 pt-2">
          <Label htmlFor="file-upload" className="flex h-32 w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border bg-card hover:bg-accent/50">
            <div className="flex flex-col items-center justify-center pt-5 pb-6">
              <Upload className="mb-3 h-8 w-8 text-muted-foreground" />
              <p className="mb-2 text-sm text-muted-foreground">
                <span className="font-semibold">Click to upload</span> or drag and drop
              </p>
              <p className="text-xs text-muted-foreground">OBJ, STL, GLTF, GLB (max. 50MB)</p>
            </div>
            <Input id="file-upload" type="file" className="hidden" onChange={handleFileSelect} accept=".obj,.stl,.gltf,.glb" />
          </Label>
          {fileName && (
            <div className="text-sm text-muted-foreground">
              Current file: <span className="font-medium text-foreground">{fileName}</span>
            </div>
          )}
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="ai-lighting">
        <AccordionTrigger className="text-base">
          <div className="flex items-center gap-2">
            <Wand2 className="h-4 w-4" />
            <span>AI Lighting</span>
          </div>
        </AccordionTrigger>
        <AccordionContent className="space-y-4 pt-2">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="modelDescription"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Model Description</FormLabel>
                    <FormControl>
                      <Textarea placeholder="e.g., A metallic red sports car with chrome details." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="userPreferences"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Lighting Preferences</FormLabel>
                    <FormControl>
                      <Textarea placeholder="e.g., Dramatic studio lighting, warm and soft." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                Generate Lighting
              </Button>
            </form>
          </Form>

          {suggestions.length > 0 && (
            <div className="mt-6 space-y-4">
              <h3 className="font-semibold text-foreground">Suggestions</h3>
              <Accordion type="single" collapsible className="w-full space-y-2">
                {suggestions.map((suggestion, index) => (
                  <Card key={index}>
                    <AccordionItem value={`item-${index}`} className="border-0">
                      <AccordionTrigger className="p-4 hover:no-underline">
                        <div className="flex items-center gap-2 font-medium">
                           <Lightbulb className="h-4 w-4 text-accent" />
                           <span>Lighting Option {index + 1}</span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="px-4 pb-4">
                        <p className="text-sm text-muted-foreground">{suggestion.description}</p>
                      </AccordionContent>
                    </AccordionItem>
                  </Card>
                ))}
              </Accordion>
            </div>
          )}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
