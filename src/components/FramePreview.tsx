import React, { useRef, useEffect } from 'react';
import { useProject } from '../context/ProjectContext';

export function FramePreview() {
  const { state } = useProject();
  const { project, imageDataUrl, selectedFrameIndex } = state;
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageDataUrl || selectedFrameIndex === null) return;

    const { frameWidth, frameHeight, columns } = project;
    const previewSize = 128;
    canvas.width = previewSize;
    canvas.height = previewSize;

    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, previewSize, previewSize);
    ctx.imageSmoothingEnabled = false;

    const img = new Image();
    img.onload = () => {
      const srcX = (selectedFrameIndex % columns) * frameWidth;
      const srcY = Math.floor(selectedFrameIndex / columns) * frameHeight;
      ctx.drawImage(img, srcX, srcY, frameWidth, frameHeight, 0, 0, previewSize, previewSize);
    };
    img.src = imageDataUrl;
  }, [imageDataUrl, selectedFrameIndex, project]);

  if (selectedFrameIndex === null) {
    return (
      <div className="frame-preview">
        <h3>Frame Preview</h3>
        <p className="placeholder-text">Select a frame from the grid.</p>
      </div>
    );
  }

  return (
    <div className="frame-preview">
      <h3>Frame #{selectedFrameIndex}</h3>
      <canvas ref={canvasRef} className="preview-canvas" />
    </div>
  );
}
