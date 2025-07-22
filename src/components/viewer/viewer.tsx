'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Loader2, Box } from 'lucide-react';
import type { LightingSuggestion } from '@/types';
import { ViewGizmo } from './view-gizmo';

interface ViewerProps {
  modelUrl: string | null;
  fileName: string;
  lightingConfig: LightingSuggestion[] | null;
  onModelLoad: (model: THREE.Object3D) => void;
}

const lightMap: Record<string, typeof THREE.Light> = {
  ambient: THREE.AmbientLight,
  directional: THREE.DirectionalLight,
  point: THREE.PointLight,
  spot: THREE.SpotLight,
  hemisphere: THREE.HemisphereLight,
};

export function Viewer({ modelUrl, fileName, lightingConfig, onModelLoad }: ViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [camera, setCamera] = useState<THREE.PerspectiveCamera | null>(null);
  const [controls, setControls] = useState<OrbitControls | null>(null);
  const [renderer, setRenderer] = useState<THREE.WebGLRenderer | null>(null);

  useEffect(() => {
    if (!mountRef.current) return;

    const currentMount = mountRef.current;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0f2f5); // Match CSS background

    // Camera
    const newCamera = new THREE.PerspectiveCamera(75, currentMount.clientWidth / currentMount.clientHeight, 0.1, 1000);
    newCamera.position.z = 5;
    newCamera.position.y = 2;
    setCamera(newCamera);


    // Renderer
    const newRenderer = new THREE.WebGLRenderer({ antialias: true });
    newRenderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    newRenderer.setPixelRatio(window.devicePixelRatio);
    newRenderer.shadowMap.enabled = true;
    currentMount.appendChild(newRenderer.domElement);
    setRenderer(newRenderer);

    // Controls
    const newControls = new OrbitControls(newCamera, newRenderer.domElement);
    newControls.enableDamping = true;
    setControls(newControls);

    // Lighting Group
    const lightGroup = new THREE.Group();
    scene.add(lightGroup);

    // Default lighting
    if (!lightingConfig) {
      const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
      lightGroup.add(ambientLight);
      const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
      directionalLight.position.set(5, 5, 5);
      directionalLight.castShadow = true;
      lightGroup.add(directionalLight);
    }
    
    // Model Group
    const modelGroup = new THREE.Group();
    scene.add(modelGroup);

    // Animation loop
    const animate = () => {
      requestAnimationFrame(animate);
      newControls.update();
      newRenderer.render(scene, newCamera);
    };
    animate();

    // Resize handler
    const handleResize = () => {
      if (!currentMount) return;
      newCamera.aspect = currentMount.clientWidth / currentMount.clientHeight;
      newCamera.updateProjectionMatrix();
      newRenderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    // Load model
    if (modelUrl && fileName) {
      setLoading(true);
      setError(null);
      const extension = fileName.split('.').pop()?.toLowerCase() || '';
      
      let loader: OBJLoader | STLLoader | GLTFLoader;

      if (extension === 'obj') loader = new OBJLoader();
      else if (extension === 'stl') loader = new STLLoader();
      else if (['gltf', 'glb'].includes(extension)) loader = new GLTFLoader();
      else {
          setError(`Unsupported file type: .${extension}`);
          setLoading(false);
          return;
      }

      loader.load(modelUrl, (geometryOrObject) => {
        let model: THREE.Object3D;
        if (geometryOrObject instanceof THREE.BufferGeometry) { // STL Loader
            const material = new THREE.MeshPhongMaterial({ color: 0xaaaaaa, specular: 0x111111, shininess: 200 });
            model = new THREE.Mesh(geometryOrObject, material);
        } else if ('scene' in geometryOrObject) { // GLTF Loader
            model = geometryOrObject.scene;
        } else { // OBJ Loader
            model = geometryOrObject;
        }

        // Clean up previous model
        while (modelGroup.children.length > 0) {
            const child = modelGroup.children[0];
            modelGroup.remove(child);
            // Proper disposal
            if (child instanceof THREE.Mesh) {
                child.geometry.dispose();
                if(Array.isArray(child.material)) {
                    child.material.forEach(m => m.dispose());
                } else {
                    child.material.dispose();
                }
            }
        }

        // Configure shadows
        model.traverse(function (child) {
            if (child instanceof THREE.Mesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });
        
        modelGroup.add(model);
        onModelLoad(model);
        
        // Center and frame model
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        
        model.position.x += (model.position.x - center.x);
        model.position.y += (model.position.y - center.y);
        model.position.z += (model.position.z - center.z);
        
        const maxDim = Math.max(size.x, size.y, size.z);
        const fov = newCamera.fov * (Math.PI / 180);
        let cameraZ = Math.abs(maxDim / 1.4 / Math.tan(fov / 2));
        
        newCamera.position.z = center.z + cameraZ;
        newCamera.updateProjectionMatrix();

        newControls.target.copy(center);
        newControls.update();

        setLoading(false);
      }, undefined, (err) => {
          console.error('An error happened during loading:', err);
          setError('Failed to load model.');
          setLoading(false);
      });
    } else {
        // Create a default cube if no model is loaded
        const geometry = new THREE.BoxGeometry(2, 2, 2);
        const material = new THREE.MeshStandardMaterial({ color: 0x4A90E2, roughness: 0.5, metalness: 0.5 });
        const cube = new THREE.Mesh(geometry, material);
        cube.castShadow = true;
        cube.receiveShadow = true;
        cube.position.y = 1;
        modelGroup.add(cube);
        onModelLoad(cube);
        newCamera.position.z = 5;
        newCamera.position.y = 2;
        newControls.target.set(0,1,0);
        newControls.update();
    }

    // Update lighting
    if (lightingConfig) {
      while (lightGroup.children.length) {
        const light = lightGroup.children[0];
        lightGroup.remove(light);
        if(light instanceof THREE.Light) light.dispose();
      }
      lightingConfig.forEach(config => {
        const LightClass = lightMap[config.lightType.toLowerCase()];
        if (LightClass) {
          const light = new LightClass(new THREE.Color(config.color), config.intensity);
          light.position.set(...config.position);
          if (config.shadows && 'castShadow' in light) {
            (light as THREE.DirectionalLight).castShadow = true;
          }
          lightGroup.add(light);
        }
      });
    }

    // Reference Grid
    const gridHelper = new THREE.GridHelper(100, 100);
    scene.add(gridHelper);

    // Invisible plane to receive shadows
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(100, 100),
        new THREE.ShadowMaterial({ opacity: 0.3 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);


    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      if (currentMount && newRenderer.domElement && currentMount.contains(newRenderer.domElement)) {
        currentMount.removeChild(newRenderer.domElement);
      }
      // Dispose of geometries, materials, textures
      scene.traverse(object => {
        if (object instanceof THREE.Mesh) {
            object.geometry.dispose();
            if (Array.isArray(object.material)) {
              object.material.forEach(material => material.dispose());
            } else if (object.material) {
              object.material.dispose();
            }
        }
      });
      newRenderer.dispose();
    };
  }, [modelUrl, fileName, lightingConfig, onModelLoad]);

  return (
    <div className="relative h-full w-full bg-slate-100 dark:bg-slate-900">
      {loading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/50 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-2 rounded-lg bg-card p-6 shadow-lg">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-muted-foreground">Loading model...</p>
          </div>
        </div>
      )}
      {error && (
         <div className="absolute inset-0 z-10 flex items-center justify-center bg-destructive/10">
          <div className="text-center text-destructive">
            <h3 className="text-lg font-semibold">Error</h3>
            <p>{error}</p>
          </div>
        </div>
      )}
      <div ref={mountRef} className="h-full w-full" />
      {camera && controls && renderer && <ViewGizmo mainCamera={camera} controls={controls} renderer={renderer} />}
    </div>
  );
}
