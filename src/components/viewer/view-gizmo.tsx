'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

interface ViewGizmoProps {
  mainCamera: THREE.Camera;
  controls: OrbitControls;
  renderer: THREE.WebGLRenderer;
}

export function ViewGizmo({ mainCamera, controls, renderer }: ViewGizmoProps) {
  const gizmoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!gizmoRef.current) return;

    const currentGizmoMount = gizmoRef.current;
    
    // Gizmo scene
    const gizmoScene = new THREE.Scene();

    // Gizmo camera
    const gizmoCamera = new THREE.PerspectiveCamera(75, 1, 0.1, 100);
    gizmoCamera.position.z = 2;

    // Gizmo renderer for the gizmo itself
    const gizmoRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    gizmoRenderer.setSize(100, 100);
    gizmoRenderer.setPixelRatio(window.devicePixelRatio);
    gizmoRenderer.domElement.style.position = 'absolute';
    gizmoRenderer.domElement.style.bottom = '0';
    gizmoRenderer.domElement.style.right = '0';
    currentGizmoMount.appendChild(gizmoRenderer.domElement);

    const createAxisLabel = (text: string, color: string, bgColor: string) => {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) return new THREE.CanvasTexture(canvas);
        
        canvas.width = 128;
        canvas.height = 128;
        
        context.fillStyle = bgColor;
        context.fillRect(0, 0, canvas.width, canvas.height);
        
        context.font = 'bold 60px Arial';
        context.fillStyle = color;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(text, canvas.width / 2, canvas.height / 2);
        
        return new THREE.CanvasTexture(canvas);
    }
    
    const materials = [
        new THREE.MeshBasicMaterial({ map: createAxisLabel('+X', '#ffffff', '#ff3d3d') }), // right
        new THREE.MeshBasicMaterial({ map: createAxisLabel('-X', '#ffffff', '#ff3d3d') }), // left
        new THREE.MeshBasicMaterial({ map: createAxisLabel('+Y', '#ffffff', '#3dff3d') }), // top
        new THREE.MeshBasicMaterial({ map: createAxisLabel('-Y', '#ffffff', '#3dff3d') }), // bottom
        new THREE.MeshBasicMaterial({ map: createAxisLabel('+Z', '#ffffff', '#3d3dff') }), // front
        new THREE.MeshBasicMaterial({ map: createAxisLabel('-Z', '#ffffff', '#3d3dff') }), // back
    ];
    
    const gizmoCube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), materials);
    gizmoScene.add(gizmoCube);

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const onClick = (event: MouseEvent) => {
        if (!gizmoRenderer.domElement) return;

        const rect = gizmoRenderer.domElement.getBoundingClientRect();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(mouse, gizmoCamera);
        const intersects = raycaster.intersectObject(gizmoCube);

        if (intersects.length > 0) {
            const face = intersects[0].face;
            if (!face) return;

            const normal = face.normal.clone();
            const distance = mainCamera.position.distanceTo(controls.target);
            
            const newCameraPos = controls.target.clone().add(normal.multiplyScalar(distance));
            
            mainCamera.position.copy(newCameraPos);
            controls.update();
        }
    };
    gizmoRenderer.domElement.addEventListener('click', onClick);

    const originalRender = renderer.render.bind(renderer);
    renderer.render = (scene, camera) => {
      originalRender(scene, camera);
      gizmoCamera.quaternion.copy(camera.quaternion);
      gizmoRenderer.render(gizmoScene, gizmoCamera);
    }

    return () => {
      if (gizmoRenderer.domElement && currentGizmoMount.contains(gizmoRenderer.domElement)) {
        gizmoRenderer.domElement.removeEventListener('click', onClick);
        currentGizmoMount.removeChild(gizmoRenderer.domElement);
      }
      gizmoRenderer.dispose();
      materials.forEach(m => m.map?.dispose());
      materials.forEach(m => m.dispose());
      gizmoCube.geometry.dispose();
      renderer.render = originalRender;
    };
  }, [mainCamera, controls, renderer]);

  return <div ref={gizmoRef} className="absolute bottom-4 right-4 z-20 h-[100px] w-[100px] cursor-pointer" />;
}
