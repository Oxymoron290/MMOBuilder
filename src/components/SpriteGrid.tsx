import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useProject } from '../context/ProjectContext';

export function SpriteGrid() {
  const { state, dispatch } = useProject();
  const { project, imageDataUrl, selectedFrameIndex } = state;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoveredFrame, setHoveredFrame] = useState<number | null>(null);
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [rows, setRows] = useState(0);

  // Load image element when dataUrl changes
  useEffect(() => {
    if (!imageDataUrl) {
      setImageEl(null);
      return;
    }
    const img = new Image();
    img.onload = () => {
      setImageEl(img);
      const r = Math.ceil(img.height / project.frameHeight);
      setRows(r);
      dispatch({ type: 'SET_TOTAL_FRAMES', totalFrames: r * project.columns });
    };
    img.src = imageDataUrl;
  }, [imageDataUrl, project.frameHeight, project.columns]);

  // Draw grid
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageEl) return;

    const { frameWidth, frameHeight, columns } = project;
    const totalRows = Math.ceil(imageEl.height / frameHeight);
    canvas.width = columns * frameWidth;
    canvas.height = totalRows * frameHeight;

    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(imageEl, 0, 0);

    // Draw grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    for (let c = 0; c <= columns; c++) {
      ctx.beginPath();
      ctx.moveTo(c * frameWidth, 0);
      ctx.lineTo(c * frameWidth, canvas.height);
      ctx.stroke();
    }
    for (let r = 0; r <= totalRows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * frameHeight);
      ctx.lineTo(canvas.width, r * frameHeight);
      ctx.stroke();
    }

    // Highlight items that have data
    project.items.forEach((item) => {
      const col = item.frameIndex % columns;
      const row = Math.floor(item.frameIndex / columns);
      ctx.fillStyle = 'rgba(0, 200, 100, 0.2)';
      ctx.fillRect(col * frameWidth, row * frameHeight, frameWidth, frameHeight);
    });

    // Highlight hovered frame
    if (hoveredFrame !== null) {
      const col = hoveredFrame % columns;
      const row = Math.floor(hoveredFrame / columns);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.fillRect(col * frameWidth, row * frameHeight, frameWidth, frameHeight);

      // Frame index label
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(col * frameWidth, row * frameHeight, 30, 16);
      ctx.fillStyle = '#fff';
      ctx.font = '11px monospace';
      ctx.fillText(String(hoveredFrame), col * frameWidth + 2, row * frameHeight + 12);
    }

    // Highlight selected frame
    if (selectedFrameIndex !== null) {
      const col = selectedFrameIndex % columns;
      const row = Math.floor(selectedFrameIndex / columns);
      ctx.strokeStyle = '#00bfff';
      ctx.lineWidth = 2;
      ctx.strokeRect(col * frameWidth + 1, row * frameHeight + 1, frameWidth - 2, frameHeight - 2);
    }
  }, [imageEl, project, hoveredFrame, selectedFrameIndex]);

  const getFrameIndex = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;
      const col = Math.floor(x / project.frameWidth);
      const row = Math.floor(y / project.frameHeight);
      if (col >= project.columns || col < 0) return null;
      return row * project.columns + col;
    },
    [project.frameWidth, project.frameHeight, project.columns]
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setHoveredFrame(getFrameIndex(e));
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const idx = getFrameIndex(e);
    dispatch({ type: 'SELECT_FRAME', frameIndex: idx });
  };

  if (!imageDataUrl) {
    return (
      <div className="sprite-grid-placeholder">
        <p>Load a sprite map to get started.</p>
      </div>
    );
  }

  return (
    <div className="sprite-grid-container">
      <h3>Sprite Grid {state.totalFrames > 0 && <span className="frame-count">({state.totalFrames} frames)</span>}</h3>
      <div className="sprite-grid-scroll">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoveredFrame(null)}
          onClick={handleClick}
          style={{ cursor: 'pointer', maxWidth: '100%' }}
        />
      </div>
    </div>
  );
}
