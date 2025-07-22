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
  const gizmoRendererRef = useRef<THREE.WebGLRenderer | null>(null);

  useEffect(() => {
    if (!gizmoRef.current) return;

    const currentGizmoMount = gizmoRef.current;

    // Gizmo scene setup
    const gizmoScene = new THREE.Scene();
    const gizmoCamera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    gizmoCamera.position.set(0, 0, 10);
    
    const gizmoRenderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    gizmoRenderer.setSize(128, 128);
    gizmoRenderer.setPixelRatio(window.devicePixelRatio);
    gizmoRendererRef.current = gizmoRenderer;
    currentGizmoMount.appendChild(gizmoRenderer.domElement);
    
    const axisGroup = new THREE.Group();
    gizmoScene.add(axisGroup);
    
    const axes: { [key: string]: { dir: THREE.Vector3, color: number } } = {
        'x': { dir: new THREE.Vector3(1, 0, 0), color: 0xff3d3d },
        'y': { dir: new THREE.Vector3(0, 1, 0), color: 0x3dff3d },
        'z': { dir: new THREE.Vector3(0, 0, 1), color: 0x3d3dff }
    };

    const createAxis = (dir: THREE.Vector3, color: number) => {
        const lineMaterial = new THREE.LineBasicMaterial({ color, linewidth: 3 });
        const points = [new THREE.Vector3(0, 0, 0), dir.clone().multiplyScalar(2.5)];
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(geometry, lineMaterial);
        axisGroup.add(line);
    };

    const createHandle = (name: string, position: THREE.Vector3, color: number, labelText?: string) => {
        const material = new THREE.SpriteMaterial({ color });
        const sprite = new THREE.Sprite(material);
        sprite.position.copy(position);
        sprite.scale.set(0.7, 0.7, 0.7);
        sprite.name = name;
        axisGroup.add(sprite);

        if (labelText) {
            const canvas = document.createElement('canvas');
            canvas.width = 64;
            canvas.height = 64;
            const context = canvas.getContext('2d')!;
            context.font = 'bold 48px Arial';
            context.fillStyle = '#FFFFFF';
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            context.fillText(labelText, 32, 32);

            const texture = new THREE.CanvasTexture(canvas);
            const labelMaterial = new THREE.SpriteMaterial({ map: texture, depthTest: false });
            const label = new THREE.Sprite(labelMaterial);
            label.scale.set(1.5, 1.5, 1.5);
            sprite.add(label);
        }
        return sprite;
    };
    
    const handles: THREE.Object3D[] = [];
    Object.keys(axes).forEach(key => {
        const { dir, color } = axes[key];
        createAxis(dir, color);
        handles.push(createHandle(`+${key}`, dir.clone().multiplyScalar(3.2), color, key.toUpperCase()));
        handles.push(createHandle(`-${key}`, dir.clone().multiplyScalar(-3.2), color));
    });

    // Interaction Logic
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let isDragging = false;
    const previousMousePosition = new THREE.Vector2();
    
    const onMouseDown = (event: MouseEvent) => {
        event.preventDefault();
        isDragging = true;
        previousMousePosition.set(event.clientX, event.clientY);
    };

    const onMouseUp = (event: MouseEvent) => {
        if (!isDragging) return;
        isDragging = false;

        const deltaX = Math.abs(event.clientX - previousMousePosition.x);
        const deltaY = Math.abs(event.clientY - previousMousePosition.y);

        if (deltaX < 5 && deltaY < 5) { // It's a click, not a drag
            handleClick(event);
        }
    };
    
    const handleClick = (event: MouseEvent) => {
        const rect = gizmoRenderer.domElement.getBoundingClientRect();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(mouse, gizmoCamera);

        const intersects = raycaster.intersectObjects(handles);
        if (intersects.length > 0) {
            const handleName = intersects[0].object.name;
            const targetNormal = new THREE.Vector3();
            if (handleName.includes('x')) targetNormal.set(handleName.startsWith('+') ? 1 : -1, 0, 0);
            if (handleName.includes('y')) targetNormal.set(0, handleName.startsWith('+') ? 1 : -1, 0);
            if (handleName.includes('z')) targetNormal.set(0, 0, handleName.startsWith('+') ? 1 : -1);

            const distance = mainCamera.position.distanceTo(controls.target);
            const newCameraPos = controls.target.clone().add(targetNormal.multiplyScalar(distance));
            
            // Using a simple animation loop for smooth transition
            const startPos = mainCamera.position.clone();
            const startQuat = mainCamera.quaternion.clone();

            // Look at target to get end quaternion
            const tempCam = mainCamera.clone();
            tempCam.position.copy(newCameraPos);
            tempCam.lookAt(controls.target);
            const endQuat = tempCam.quaternion;

            let t = 0;
            const animateSnap = () => {
                t += 0.05;
                if (t < 1) {
                    mainCamera.position.lerpVectors(startPos, newCameraPos, t);
                    mainCamera.quaternion.slerpQuaternions(startQuat, endQuat, t);
                    controls.update();
                    requestAnimationFrame(animateSnap);
                } else {
                    mainCamera.position.copy(newCameraPos);
                    mainCamera.lookAt(controls.target);
                    controls.update();
                }
            };
            animateSnap();
        }
    }

    const onMouseMove = (event: MouseEvent) => {
        if (!isDragging) return;
        event.preventDefault();

        const deltaX = event.clientX - previousMousePosition.x;
        const deltaY = event.clientY - previousMousePosition.y;

        const rotationSpeed = 0.005;
        const cameraUp = mainCamera.up.clone();
        const cameraRight = new THREE.Vector3().crossVectors(mainCamera.up, mainCamera.position.clone().sub(controls.target).normalize()).normalize();
        
        const deltaRotationQuaternion = new THREE.Quaternion()
            .setFromAxisAngle(cameraUp, deltaX * rotationSpeed)
            .multiply(new THREE.Quaternion().setFromAxisAngle(cameraRight, deltaY * rotationSpeed));

        mainCamera.position.sub(controls.target);
        mainCamera.position.applyQuaternion(deltaRotationQuaternion);
        mainCamera.position.add(controls.target);

        mainCamera.up.applyQuaternion(deltaRotationQuaternion);

        mainCamera.lookAt(controls.target);
        controls.update();

        previousMousePosition.set(event.clientX, event.clientY);
    };

    gizmoRenderer.domElement.addEventListener('mousedown', onMouseDown);
    gizmoRenderer.domElement.addEventListener('mouseup', onMouseUp);
    gizmoRenderer.domElement.addEventListener('mousemove', onMouseMove);
    
    // Integrate into main render loop
    const originalRender = renderer.render.bind(renderer);
    renderer.render = (scene, camera) => {
      originalRender(scene, camera);
      const targetRotation = new THREE.Quaternion();
      camera.getWorldQuaternion(targetRotation);
      
      // We want the gizmo to have the opposite rotation of the camera
      // so it appears fixed in space from the user's perspective.
      // And we also apply an offset rotation to make axes point correctly.
      gizmoCamera.quaternion.copy(camera.quaternion).invert();
      
      gizmoRenderer.render(gizmoScene, gizmoCamera);
    }
    
    // Cleanup
    return () => {
        if (gizmoRenderer.domElement) {
            gizmoRenderer.domElement.removeEventListener('mousedown', onMouseDown);
            gizmoRenderer.domElement.removeEventListener('mouseup', onMouseUp);
            gizmoRenderer.domElement.removeEventListener('mousemove', onMouseMove);
            if (currentGizmoMount.contains(gizmoRenderer.domElement)) {
                currentGizmoMount.removeChild(gizmoRenderer.domElement);
            }
        }
        gizmoRenderer.dispose();
        // Dispose geometries, materials, textures
        gizmoScene.traverse(object => {
            if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.Sprite) {
                if (object.geometry) object.geometry.dispose();
                if (Array.isArray(object.material)) {
                    object.material.forEach(material => {
                        if (material.map) material.map.dispose();
                        material.dispose();
                    });
                } else if (object.material) {
                    if (object.material.map) object.material.map.dispose();
                    object.material.dispose();
                }
            }
        });
      renderer.render = originalRender;
    };
  }, [mainCamera, controls, renderer]);

  return <div ref={gizmoRef} className="absolute bottom-4 right-4 z-20 h-[128px] w-[128px] cursor-grab active:cursor-grabbing" />;
}
