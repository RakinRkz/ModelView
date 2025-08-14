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
  x: 0xff0000, // Red
  y: 0x00ff00, // Green
  z: 0x0000ff, // Blue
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
            const { scene: gizmoScene, camera: gizmoCamera, cube } = gizmoRef.current;
    
            // Sync gizmo rotation with main camera
            cube.quaternion.copy(mainCamera.quaternion).invert();
    
            const { width, height } = renderer.getSize(new THREE.Vector2());
    
            // Render gizmo on top right
            renderer.autoClear = false;
            renderer.clearDepth(); // Clear depth buffer
            renderer.setScissorTest(true);
            renderer.setScissor(width - GIZMO_SIZE, height - (container.clientHeight - GIZMO_SIZE), GIZMO_SIZE, GIZMO_SIZE);
            renderer.setViewport(width - GIZMO_SIZE, height - (container.clientHeight - GIZMO_SIZE), GIZMO_SIZE, GIZMO_SIZE);
            
            renderer.render(gizmoScene, gizmoCamera);
            
            renderer.setScissorTest(false);
            renderer.setViewport(0, 0, width, height); // Restore full viewport
            renderer.autoClear = true; // Restore original state
        }
    }));

    useEffect(() => {
      if (!container) return;

      // --- Initialize Gizmo ---
      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-CUBE_SIZE, CUBE_SIZE, CUBE_SIZE, -CUBE_SIZE, 1, 100);
      camera.position.set(0, 0, 50);
      
      // --- Create Cube Faces (6 planes) ---
      const faceMaterials = [
        new THREE.MeshBasicMaterial({ color: AXIS_COLORS.x }), // Right (+X)
        new THREE.MeshBasicMaterial({ color: AXIS_COLORS.x }), // Left (-X)
        new THREE.MeshBasicMaterial({ color: AXIS_COLORS.y }), // Top (+Y)
        new THREE.MeshBasicMaterial({ color: AXIS_COLORS.y }), // Bottom (-Y)
        new THREE.MeshBasicMaterial({ color: AXIS_COLORS.z }), // Front (+Z)
        new THREE.MeshBasicMaterial({ color: AXIS_COLORS.z }), // Back (-Z)
      ];

      // --- Add edges for better visibility ---
      const geometry = new THREE.BoxGeometry(CUBE_SIZE, CUBE_SIZE, CUBE_SIZE);
      const cube = new THREE.Mesh(geometry, faceMaterials);
      const edges = new THREE.EdgesGeometry(geometry);
      const lineMaterial = new THREE.LineBasicMaterial({ color: 0x000000, linewidth: 2 });
      const edgeLines = new THREE.LineSegments(edges, lineMaterial);
      cube.add(edgeLines);

      // --- UserData for face identification ---
      // Normals corresponding to camera directions
      (cube.geometry.groups[0] as any).faceNormal = new THREE.Vector3(1, 0, 0);  // +X
      (cube.geometry.groups[1] as any).faceNormal = new THREE.Vector3(-1, 0, 0); // -X
      (cube.geometry.groups[2] as any).faceNormal = new THREE.Vector3(0, 1, 0);  // +Y
      (cube.geometry.groups[3] as any).faceNormal = new THREE.Vector3(0, -1, 0); // -Y
      (cube.geometry.groups[4] as any).faceNormal = new THREE.Vector3(0, 0, 1);  // +Z
      (cube.geometry.groups[5] as any).faceNormal = new THREE.Vector3(0, 0, -1); // -Z

      scene.add(cube);
      
      gizmoRef.current = {
          scene,
          camera,
          cube,
          raycaster: new THREE.Raycaster(),
          isDragging: false,
          previousMousePosition: { x: 0, y: 0 },
      };

      // --- Event Handling ---
      const onMouseDown = (event: MouseEvent) => {
          if (!gizmoRef.current) return;
          const { right } = renderer.domElement.getBoundingClientRect();

          const isWithinGizmo = 
              event.clientX >= right - GIZMO_SIZE &&
              event.clientX <= right &&
              event.clientY >= 0 &&
              event.clientY <= GIZMO_SIZE;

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
          const axis = new THREE.Vector3(deltaY, deltaX, 0).normalize();
          const angle = Math.sqrt(deltaX*deltaX + deltaY*deltaY) * rotationSpeed;
          
          // We apply rotation to the camera position vector around the target
          const camPos = mainCamera.position.clone().sub(controls.target);
          camPos.applyAxisAngle(axis, angle);
          mainCamera.position.copy(controls.target.clone().add(camPos));
          
          mainCamera.lookAt(controls.target);
          controls.update();

          gizmoRef.current.previousMousePosition = { x: event.clientX, y: event.clientY };
      };

      const handleClick = (event: MouseEvent) => {
          if (!gizmoRef.current) return;
          const { raycaster, camera, cube } = gizmoRef.current;
          const { right } = renderer.domElement.getBoundingClientRect();

          const mouse = new THREE.Vector2();
          // Adjust mouse coords to be relative to the gizmo viewport
          mouse.x = ((event.clientX - (right - GIZMO_SIZE)) / GIZMO_SIZE) * 2 - 1;
          mouse.y = -((event.clientY - 0) / GIZMO_SIZE) * 2 + 1;

          raycaster.setFromCamera(mouse, camera);
          const intersects = raycaster.intersectObject(cube);

          if (intersects.length > 0) {
              const intersection = intersects[0];
              if (intersection.face) {
                  const faceIndex = intersection.face.materialIndex;
                  const targetNormal = (cube.geometry.groups[faceIndex] as any).faceNormal;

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
          // Clean up geometries and materials
          scene.traverse(object => {
              if (object instanceof THREE.Mesh) {
                  object.geometry.dispose();
                  if (Array.isArray(object.material)) {
                      object.material.forEach(m => m.dispose());
                  } else {
                      object.material.dispose();
                  }
              }
          });
      };

    }, [renderer, mainCamera, controls, container]);
    
    return null; // This component does not render any DOM element itself
  }
)
ViewGizmo.displayName = "ViewGizmo";
