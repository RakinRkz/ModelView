'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

interface ViewGizmoProps {
  mainCamera: THREE.Camera;
  controls: OrbitControls;
}

export function ViewGizmo({ mainCamera, controls }: ViewGizmoProps) {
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

    const createAxisLabel = (text: string, color: number) => {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) return new THREE.CanvasTexture(canvas);
        
        canvas.width = 128;
        canvas.height = 128;
        
        context.fillStyle = '#444';
        context.fillRect(0, 0, canvas.width, canvas.height);
        
        context.font = 'bold 60px Arial';
        context.fillStyle = `rgb(${color >> 16 & 255}, ${color >> 8 & 255}, ${color & 255})`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(text, canvas.width / 2, canvas.height / 2);
        
        return new THREE.CanvasTexture(canvas);
    }
    
    const materials = [
        new THREE.MeshBasicMaterial({ map: createAxisLabel('+X', 0xff0000) }), // right
        new THREE.MeshBasicMaterial({ map: createAxisLabel('-X', 0xff0000) }), // left
        new THREE.MeshBasicMaterial({ map: createAxisLabel('+Y', 0x00ff00) }), // top
        new THREE.MeshBasicMaterial({ map: createAxisLabel('-Y', 0x00ff00) }), // bottom
        new THREE.MeshBasicMaterial({ map: createAxisLabel('+Z', 0x0000ff) }), // front
        new THREE.MeshBasicMaterial({ map: createAxisLabel('-Z', 0x0000ff) }), // back
    ];
    
    const gizmoCube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), materials);
    gizmoScene.add(gizmoCube);

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const onClick = (event: MouseEvent) => {
        if (!gizmoRef.current) return;

        const rect = gizmoRef.current.getBoundingClientRect();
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
            
            // Set new position and update controls
            mainCamera.position.copy(newCameraPos);
            controls.update();
        }
    };
    currentGizmoMount.addEventListener('click', onClick);

    let animationFrameId: number;
    const animateGizmo = () => {
        animationFrameId = requestAnimationFrame(animateGizmo);
        
        const mainCameraQuaternion = new THREE.Quaternion();
        mainCamera.getWorldQuaternion(mainCameraQuaternion);
        gizmoCamera.quaternion.copy(mainCameraQuaternion);
        
        gizmoRenderer.render(gizmoScene, gizmoCamera);
    };
    animateGizmo();

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (currentGizmoMount) {
        currentGizmoMount.removeEventListener('click', onClick);
        currentGizmoMount.removeChild(gizmoRenderer.domElement);
      }
      gizmoRenderer.dispose();
      materials.forEach(m => m.dispose());
      gizmoCube.geometry.dispose();
    };
  }, [mainCamera, controls]);

  return <div ref={gizmoRef} className="absolute bottom-4 right-4 z-20 h-[100px] w-[100px] cursor-pointer" />;
}
