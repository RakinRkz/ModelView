'use client';

import { useState } from 'react';
import type * as THREE from 'three';
import { Download, Loader2, GitMerge } from 'lucide-react';
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useToast } from '@/hooks/use-toast';

interface FileConversionPanelProps {
  model: THREE.Object3D | null;
  fileName: string;
}

type ExportFormat = 'obj' | 'stl' | 'glb';

export function FileConversionPanel({ model, fileName }: FileConversionPanelProps) {
  const [targetFormat, setTargetFormat] = useState<ExportFormat>('glb');
  const [isConverting, setIsConverting] = useState(false);
  const { toast } = useToast();

  const handleDownload = async () => {
    if (!model) {
      toast({
        variant: 'destructive',
        title: 'No Model Loaded',
        description: 'Please upload or load a model before converting.',
      });
      return;
    }

    setIsConverting(true);

    try {
      let exporter: OBJExporter | STLExporter | GLTFExporter;
      let result: string | ArrayBuffer;
      let mimeType: string;
      let newExtension: string = targetFormat;

      const getFileBaseName = () => fileName ? fileName.split('.').slice(0, -1).join('.') : 'model';

      switch (targetFormat) {
        case 'obj':
          exporter = new OBJExporter();
          result = exporter.parse(model);
          mimeType = 'text/plain';
          break;
        case 'stl':
          exporter = new STLExporter();
          result = exporter.parse(model, { binary: true });
          mimeType = 'application/vnd.ms-pki.stl';
          break;
        case 'glb':
          exporter = new GLTFExporter();
          // The 'any' cast is a workaround for a known issue with the three.js types for GLTFExporter
          await new Promise<void>((resolve) => {
            (exporter as any).parse(model, (gltf: ArrayBuffer) => {
                result = gltf;
                resolve();
            }, (error: any) => {
                console.error('GLTFExporter error:', error);
                throw new Error('Failed to export to GLB.');
            }, { binary: true });
          });
          mimeType = 'model/gltf-binary';
          break;
        default:
          throw new Error('Unsupported format');
      }

      const blob = new Blob([result!], { type: mimeType! });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${getFileBaseName()}.${newExtension}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: 'Conversion Successful',
        description: `Model downloaded as ${link.download}.`,
      });

    } catch (error) {
      console.error('Conversion error:', error);
      toast({
        variant: 'destructive',
        title: 'Conversion Failed',
        description: 'An error occurred while converting the model. See console for details.',
      });
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <Accordion type="single" collapsible className="w-full px-4">
        <AccordionItem value="convert">
            <AccordionTrigger className="text-base">
                <div className="flex items-center gap-2">
                    <GitMerge className="h-4 w-4" />
                    <span>Convert & Download</span>
                </div>
            </AccordionTrigger>
            <AccordionContent className="space-y-4 pt-2">
                <div className="space-y-2">
                    <Label htmlFor="format-select">Target Format</Label>
                    <Select onValueChange={(value) => setTargetFormat(value as ExportFormat)} defaultValue={targetFormat}>
                        <SelectTrigger id="format-select">
                            <SelectValue placeholder="Select a format" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="glb">GLB (gltf 2.0 binary)</SelectItem>
                            <SelectItem value="obj">OBJ (Wavefront)</SelectItem>
                            <SelectItem value="stl">STL (Stereolithography)</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <Button onClick={handleDownload} disabled={isConverting || !model} className="w-full">
                    {isConverting ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        <Download className="mr-2 h-4 w-4" />
                    )}
                    {isConverting ? 'Converting...' : 'Download'}
                </Button>
            </AccordionContent>
        </AccordionItem>
    </Accordion>
  );
}
