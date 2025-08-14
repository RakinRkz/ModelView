'use client';

import { type ChangeEvent } from 'react';
import { Upload } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

interface ControlsPanelProps {
  onFileChange: (file: File | null) => void;
  fileName: string;
}


export function ControlsPanel({ onFileChange, fileName }: ControlsPanelProps) {

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    onFileChange(file || null);
  };


  return (
    <Accordion type="single" defaultValue="upload" collapsible className="w-full px-4">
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
    </Accordion>
  );
}
