'use client';

import { useState, useMemo } from 'react';
import type * as THREE from 'three';
import type { LightingSuggestion } from '@/types';
import { SidebarProvider, Sidebar, SidebarHeader, SidebarContent, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { Viewer } from '@/components/viewer/viewer';
import { ControlsPanel } from '@/components/viewer/controls-panel';
import { FileConversionPanel } from '@/components/viewer/file-conversion-panel';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

export default function Home() {
    const [modelFile, setModelFile] = useState<File | null>(null);
    const [lightingConfig, setLightingConfig] = useState<LightingSuggestion[] | null>(null);
    const [fileName, setFileName] = useState<string>('');
    const [loadedModel, setLoadedModel] = useState<THREE.Object3D | null>(null);

    const modelUrl = useMemo(() => {
        if (modelFile) {
            return URL.createObjectURL(modelFile);
        }
        return null;
    }, [modelFile]);

    const handleFileChange = (file: File | null) => {
        if (file) {
            setModelFile(file);
            setFileName(file.name);
            setLoadedModel(null); // Reset model on new file upload
        } else {
            setModelFile(null);
            setFileName('');
            setLoadedModel(null);
        }
    };
    
    return (
        <SidebarProvider>
            <Sidebar>
                <SidebarHeader>
                    <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-4">
                        <Button variant="ghost" size="icon" className="shrink-0 rounded-full">
                            <Icons.logo className="size-5 fill-primary" />
                            <span className="sr-only">ModelView</span>
                        </Button>
                        <h1 className="text-lg font-semibold tracking-tight">ModelView</h1>
                    </div>
                </SidebarHeader>
                <SidebarContent>
                    <ControlsPanel 
                        onFileChange={handleFileChange}
                        onLightingChange={setLightingConfig}
                        fileName={fileName}
                        modelFile={modelFile}
                    />
                    <Separator />
                    <FileConversionPanel model={loadedModel} fileName={fileName} />
                </SidebarContent>
            </Sidebar>
            <SidebarInset>
                <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur-sm sm:px-6">
                    <SidebarTrigger className="md:hidden"/>
                    <h1 className="text-xl font-semibold">{fileName || '3D Viewer'}</h1>
                </header>
                <main className="flex-1 overflow-hidden">
                    <Viewer 
                        modelUrl={modelUrl} 
                        fileName={fileName} 
                        lightingConfig={lightingConfig} 
                        key={modelUrl}
                        onModelLoad={setLoadedModel}
                    />
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}
