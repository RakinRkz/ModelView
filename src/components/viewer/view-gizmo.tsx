'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface ViewGizmoProps {
  mainCamera: THREE.Camera;
}

export function ViewGizmo({ mainCamera }: ViewGizmoProps) {
  const gizmoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!gizmoRef.current) return;

    const currentGizmoMount = gizmoRef.current;
    
    // Gizmo scene
    const gizmoScene = new THREE.Scene();

    // Gizmo camera
    const gizmoCamera = new THREE.PerspectiveCamera(75, 1, 0.1, 100);
    gizmoCamera.position.z = 2;

    // Gizmo renderer
    const gizmoRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    gizmoRenderer.setSize(100, 100);
    gizmoRenderer.setPixelRatio(window.devicePixelRatio);
    currentGizmoMount.appendChild(gizmoRenderer.domElement);

    // Create a cube with axis labels
    const axisColors = {
      x: 0xff0000, // red
      y: 0x00ff00, // green
      z: 0x0000ff, // blue
    };

    const createAxisLabel = (text: string, color: number) => {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) return new THREE.CanvasTexture(canvas);
        
        canvas.width = 128;
        canvas.height = 128;
        
        context.fillStyle = '#444'; // Cube face color
        context.fillRect(0, 0, canvas.width, canvas.height);
        
        context.font = 'bold 60px Arial';
        context.fillStyle = `rgb(${color >> 16 & 255}, ${color >> 8 & 255}, ${color & 255})`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(text, canvas.width / 2, canvas.height / 2);
        
        return new THREE.CanvasTexture(canvas);
    }
    
    const materials = [
        new THREE.MeshBasicMaterial({ map: createAxisLabel('+X', axisColors.x) }), // right
        new THREE.MeshBasicMaterial({ map: createAxisLabel('-X', axisColors.x) }), // left
        new THREE.MeshBasicMaterial({ map: createAxisLabel('+Y', axisColors.y) }), // top
        new THREE.MeshBasicMaterial({ map: createAxisLabel('-Y', axisColors.y) }), // bottom
        new THREE.MeshBasicMaterial({ map: createAxisLabel('+Z', axisColors.z) }), // front
        new THREE.MeshBasicMaterial({ map: createAxisLabel('-Z', axisColors.z) }), // back
    ];
    
    const gizmoCube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), materials);
    gizmoScene.add(gizmoCube);

    // Animation loop for the gizmo
    const animateGizmo = () => {
        requestAnimationFrame(animateGizmo);

        // Sync gizmo camera with main camera
        gizmoCamera.position.copy(mainCamera.position);
        gizmoCamera.position.sub(new THREE.Vector3(0,0,0)); // Assuming controls.target is 0,0,0 for the gizmo
        gizmoCamera.position.setLength(2); // Distance of gizmo camera
        
        gizmoCamera.lookAt(gizmoScene.position);
        
        gizmoRenderer.render(gizmoScene, gizmoCamera);
    };
    animateGizmo();

    // Cleanup
    return () => {
      if (currentGizmoMount) {
        currentGizmoMount.removeChild(gizmoRenderer.domElement);
      }
    };
  }, [mainCamera]);

  return <div ref={gizmoRef} className="absolute bottom-4 right-4 z-20 h-[100px] w-[100px]" />;
}
