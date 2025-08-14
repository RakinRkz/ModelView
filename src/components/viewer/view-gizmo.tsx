
'use client';

import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

interface ViewGizmoProps {
  renderer: THREE.WebGLRenderer;
  mainCamera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  container: HTMLDivElement;
}

export interface ViewGizmoRef {
  renderGizmo: () => void;
}

// Constants
const GIZMO_SIZE = 128;
const CUBE_SIZE = 40;
const AXIS_COLORS = {
  x: '#ff3636',
  y: '#36ff36',
  z: '#3636ff',
};

// Helper function to create a texture with text
const createLabelTexture = (text: string, color: string, textColor = '#ffffff') => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    
    if (!context) {
        throw new Error("Failed to get 2D context");
    }

    // Background
    context.fillStyle = color;
    context.fillRect(0, 0, size, size);

    // Text
    context.fillStyle = textColor;
    context.font = `bold ${size / 2}px Arial`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, size / 2, size / 2);

    return new THREE.CanvasTexture(canvas);
};


export const ViewGizmo = forwardRef<ViewGizmoRef, ViewGizmoProps>(
  ({ renderer, mainCamera, controls, container }, ref) => {
    const gizmoRef = useRef<{
      scene: THREE.Scene;
      camera: THREE.OrthographicCamera;
      cube: THREE.Mesh;
      raycaster: THREE.Raycaster;
      isDragging: boolean;
      previousMousePosition: { x: number; y: number; };
    } | null>(null);

    useImperativeHandle(ref, () => ({
        renderGizmo: () => {
            if (!gizmoRef.current) return;
            const { scene: gizmoScene, camera: gizmoCamera } = gizmoRef.current;
    
            // Sync gizmo rotation with main camera
            gizmoScene.quaternion.copy(mainCamera.quaternion).invert();
    
            const { width, height } = renderer.getSize(new THREE.Vector2());
    
            // Render gizmo on top right
            renderer.autoClear = false;
            renderer.clearDepth();
            renderer.setScissorTest(true);
            
            const gizmoX = width - GIZMO_SIZE;
            const gizmoY = height - GIZMO_SIZE;
            
            renderer.setScissor(gizmoX, gizmoY, GIZMO_SIZE, GIZMO_SIZE);
            renderer.setViewport(gizmoX, gizmoY, GIZMO_SIZE, GIZMO_SIZE);
            
            renderer.render(gizmoScene, gizmoCamera);
            
            renderer.setScissorTest(false);
            renderer.setViewport(0, 0, width, height); 
            renderer.autoClear = true; 
        }
    }));

    useEffect(() => {
      if (!container) return;

      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-CUBE_SIZE, CUBE_SIZE, CUBE_SIZE, -CUBE_SIZE, 1, 100);
      camera.position.set(0, 0, 50);
      
      const faceMaterials = [
        new THREE.MeshBasicMaterial({ map: createLabelTexture('X', AXIS_COLORS.x) }),   // +X
        new THREE.MeshBasicMaterial({ map: createLabelTexture('-X', AXIS_COLORS.x) }),  // -X
        new THREE.MeshBasicMaterial({ map: createLabelTexture('Y', AXIS_COLORS.y) }),   // +Y
        new THREE.MeshBasicMaterial({ map: createLabelTexture('-Y', AXIS_COLORS.y) }),  // -Y
        new THREE.MeshBasicMaterial({ map: createLabelTexture('Z', AXIS_COLORS.z) }),   // +Z
        new THREE.MeshBasicMaterial({ map: createLabelTexture('-Z', AXIS_COLORS.z) }),  // -Z
      ];

      const geometry = new THREE.BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE);
      const cube = new THREE.Mesh(geometry, faceMaterials);

      // The order of faces in a BoxGeometry is: +X, -X, +Y, -Y, +Z, -Z
      (geometry.groups[0] as any).faceNormal = new THREE.Vector3(1, 0, 0);  // +X
      (geometry.groups[1] as any).faceNormal = new THREE.Vector3(-1, 0, 0); // -X
      (geometry.groups[2] as any).faceNormal = new THREE.Vector3(0, 1, 0);  // +Y
      (geometry.groups[3] as any).faceNormal = new THREE.Vector3(0, -1, 0); // -Y
      (geometry.groups[4] as any).faceNormal = new THREE.Vector3(0, 0, 1);  // +Z
      (geometry.groups[5] as any).faceNormal = new THREE.Vector3(0, 0, -1); // -Z

      scene.add(cube);
      
      gizmoRef.current = {
          scene,
          camera,
          cube,
          raycaster: new THREE.Raycaster(),
          isDragging: false,
          previousMousePosition: { x: 0, y: 0 },
      };

      const onMouseDown = (event: MouseEvent) => {
          if (!gizmoRef.current) return;
          const { right, top } = renderer.domElement.getBoundingClientRect();

          const isWithinGizmo = 
              event.clientX >= right - GIZMO_SIZE &&
              event.clientX <= right &&
              event.clientY >= top &&
              event.clientY <= top + GIZMO_SIZE;

          if (isWithinGizmo) {
              event.stopPropagation();
              gizmoRef.current.isDragging = true;
              gizmoRef.current.previousMousePosition = { x: event.clientX, y: event.clientY };
          }
      };
      
      const onMouseUp = (event: MouseEvent) => {
          if (!gizmoRef.current || !gizmoRef.current.isDragging) return;
          
          const wasSimpleClick = 
              Math.abs(event.clientX - gizmoRef.current.previousMousePosition.x) < 5 &&
              Math.abs(event.clientY - gizmoRef.current.previousMousePosition.y) < 5;

          if (wasSimpleClick) {
              handleClick(event);
          }
          
          gizmoRef.current.isDragging = false;
      };
      
      const onMouseMove = (event: MouseEvent) => {
          if (!gizmoRef.current || !gizmoRef.current.isDragging) return;

          const deltaX = event.clientX - gizmoRef.current.previousMousePosition.x;
          const deltaY = event.clientY - gizmoRef.current.previousMousePosition.y;

          const rotationSpeed = 0.005;
          
          const camPos = mainCamera.position.clone().sub(controls.target);
          
          const upVector = mainCamera.up.clone();
          const rightVector = new THREE.Vector3().crossVectors(upVector, camPos.clone().normalize());

          camPos.applyAxisAngle(upVector, deltaX * rotationSpeed);
          camPos.applyAxisAngle(rightVector, deltaY * rotationSpeed);

          mainCamera.position.copy(controls.target.clone().add(camPos));
          
          mainCamera.lookAt(controls.target);
          controls.update();

          gizmoRef.current.previousMousePosition = { x: event.clientX, y: event.clientY };
      };

      const handleClick = (event: MouseEvent) => {
          if (!gizmoRef.current) return;
          const { raycaster, camera, cube } = gizmoRef.current;
          const { right, top } = renderer.domElement.getBoundingClientRect();

          const mouse = new THREE.Vector2();
          mouse.x = ((event.clientX - (right - GIZMO_SIZE)) / GIZMO_SIZE) * 2 - 1;
          mouse.y = -((event.clientY - top) / GIZMO_SIZE) * 2 + 1;

          raycaster.setFromCamera(mouse, camera);
          const intersects = raycaster.intersectObject(cube);

          if (intersects.length > 0) {
              const intersection = intersects[0];
              if (intersection.face) {
                  const faceIndex = intersection.face.materialIndex;
                  const targetNormal = (geometry.groups[faceIndex] as any).faceNormal;

                  const distance = mainCamera.position.distanceTo(controls.target);
                  const newCamPos = controls.target.clone().add(targetNormal.clone().multiplyScalar(distance));
                  
                  mainCamera.position.copy(newCamPos);
                  mainCamera.lookAt(controls.target);
                  controls.update();
              }
          }
      };
      
      container.addEventListener('mousedown', onMouseDown, true);
      window.addEventListener('mouseup', onMouseUp);
      window.addEventListener('mousemove', onMouseMove);

      return () => {
          container.removeEventListener('mousedown', onMouseDown, true);
          window.removeEventListener('mouseup', onMouseUp);
          window.removeEventListener('mousemove', onMouseMove);
          scene.traverse(object => {
              if (object instanceof THREE.Mesh) {
                  object.geometry.dispose();
                  if (Array.isArray(object.material)) {
                      object.material.forEach(m => {
                          m.map?.dispose();
                          m.dispose();
                      });
                  } else {
                      object.material.map?.dispose();
                      object.material.dispose();
                  }
              }
          });
      };

    }, [renderer, mainCamera, controls, container]);
    
    return null;
  }
)
ViewGizmo.displayName = "ViewGizmo";
