# ModelView: 3D Model Viewer & Converter

ModelView is a web-based 3D model viewer built with Next.js and three.js. It provides an interactive interface to upload, view, and convert 3D models directly in your browser.

## Features

- **Interactive 3D Viewer**: Orbit, pan, and zoom around your 3D models with intuitive controls powered by `three.js`.
- **File Upload**: Supports popular 3D model formats including OBJ, STL, GLTF, and GLB. Simply drag and drop or click to upload.
- **Model Conversion**: Convert your loaded models between different formats (OBJ, STL, GLB) and download them.
- **Auto-Framing**: Automatically adjusts the camera to fit the entire model in the view upon loading.
- **Adaptive Grid**: A dynamic grid in the background helps with orientation and scale, adapting as you zoom and pan.
- **Responsive UI**: A clean, modern interface built with shadcn/ui and Tailwind CSS that works on different screen sizes.

## Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (with App Router)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **3D Rendering**: [Three.js](https://threejs.org/)
- **UI Components**: [shadcn/ui](https://ui.shadcn.com/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)

## How to Use

1.  **Upload a Model**: 
    - In the sidebar, click on the "Model" section.
    - Drag and drop a file onto the upload area, or click it to open a file dialog.
    - Select a compatible file (`.obj`, `.stl`, `.gltf`, `.glb`).
2.  **View the Model**:
    - The model will automatically load in the main viewer.
    - **Orbit**: Click and drag with the left mouse button.
    - **Zoom**: Use the mouse scroll wheel.
    - **Pan**: Click and drag with the right mouse button.
3.  **Convert and Download**:
    - In the sidebar, open the "Convert & Download" section.
    - Select your desired target format from the dropdown menu.
    - Click the "Download" button. The converted file will be saved to your device.

## File Structure

A brief overview of the key files and directories in this project:

- `src/app/page.tsx`: The main entry point and layout for the application.
- `src/components/viewer/`: Contains all components related to the 3D viewer.
  - `viewer.tsx`: The core `three.js` rendering component.
  - `controls-panel.tsx`: The sidebar UI for uploading files.
  - `file-conversion-panel.tsx`: The sidebar UI for converting and downloading models.
- `src/components/ui/`: Auto-generated components from shadcn/ui.
- `public/`: Public assets for the application.
- `next.config.ts`: Configuration file for Next.js.
- `tailwind.config.ts`: Configuration file for Tailwind CSS.
