import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useProject, createDefaultItem } from '../context/ProjectContext';
import { ItemDefinition } from '../types';

export function SpriteGrid() {
  const { state, dispatch } = useProject();
  const { project, imageDataUrl, selectedFrameIndex, drafts } = state;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoveredFrame, setHoveredFrame] = useState<number | null>(null);
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [rows, setRows] = useState(0);
  const [copiedItem, setCopiedItem] = useState<ItemDefinition | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; frameIndex: number } | null>(null);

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

    // Build set of frame indices that have item definitions
    const definedFrames = new Set(project.items.map((i) => i.frameIndex));
    const totalFrameCount = totalRows * columns;

    // Draw disabled overlay on frames without definitions
    for (let i = 0; i < totalFrameCount; i++) {
      if (definedFrames.has(i)) continue;
      const col = i % columns;
      const row = Math.floor(i / columns);
      const x = col * frameWidth;
      const y = row * frameHeight;

      // Grey semi-transparent overlay
      ctx.fillStyle = 'rgba(30, 30, 40, 0.55)';
      ctx.fillRect(x, y, frameWidth, frameHeight);

      // Diagonal lines
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, frameWidth, frameHeight);
      ctx.clip();
      ctx.strokeStyle = 'rgba(100, 100, 120, 0.4)';
      ctx.lineWidth = 1;
      const step = 10;
      for (let d = -frameHeight; d < frameWidth + frameHeight; d += step) {
        ctx.beginPath();
        ctx.moveTo(x + d, y);
        ctx.lineTo(x + d - frameHeight, y + frameHeight);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Highlight items that have data
    project.items.forEach((item) => {
      const col = item.frameIndex % columns;
      const row = Math.floor(item.frameIndex / columns);
      ctx.fillStyle = 'rgba(0, 200, 100, 0.2)';
      ctx.fillRect(col * frameWidth, row * frameHeight, frameWidth, frameHeight);
    });

    // Show asterisk on frames with unsaved drafts
    for (const frameIdxStr of Object.keys(drafts)) {
      const fi = Number(frameIdxStr);
      const col = fi % columns;
      const row = Math.floor(fi / columns);
      const x = col * frameWidth + frameWidth - 1;
      const y = row * frameHeight + frameHeight - 1;
      ctx.fillStyle = '#ffcc00';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('*', x, y);
      ctx.textAlign = 'left';
    }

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
  }, [imageEl, project, hoveredFrame, selectedFrameIndex, drafts]);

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
    setContextMenu(null);
  };

  const handleContextMenu = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const idx = getFrameIndex(e);
    if (idx === null) return;
    dispatch({ type: 'SELECT_FRAME', frameIndex: idx });
    setContextMenu({ x: e.clientX, y: e.clientY, frameIndex: idx });
  };

  const handleCopy = () => {
    if (contextMenu === null) return;
    const idx = contextMenu.frameIndex;
    const draft = drafts[idx];
    const saved = project.items.find((i) => i.frameIndex === idx);
    const base = createDefaultItem(project.id, idx);
    const source = draft || saved;
    if (source) {
      setCopiedItem({ ...base, ...source });
    }
    setContextMenu(null);
  };

  const handlePaste = () => {
    if (contextMenu === null || !copiedItem) return;
    const targetFrame = contextMenu.frameIndex;
    const base = createDefaultItem(project.id, targetFrame);
    const pastedItem = { ...base, ...copiedItem, frameIndex: targetFrame, atlas: project.id };
    // Save the pasted item (also clears any existing draft for this frame)
    dispatch({ type: 'UPDATE_ITEM', item: pastedItem });
    // Clear draft again in case the frame-switch effect re-creates one
    dispatch({ type: 'CLEAR_DRAFT', frameIndex: targetFrame });
    // Force ItemEditor to reload by deselecting then reselecting after a tick
    dispatch({ type: 'SELECT_FRAME', frameIndex: -1 });
    setTimeout(() => {
      dispatch({ type: 'CLEAR_DRAFT', frameIndex: targetFrame });
      dispatch({ type: 'SELECT_FRAME', frameIndex: targetFrame });
    }, 0);
    setContextMenu(null);
  };

  const handleDelete = () => {
    if (contextMenu === null) return;
    const idx = contextMenu.frameIndex;
    dispatch({ type: 'REMOVE_ITEM', frameIndex: idx });
    dispatch({ type: 'CLEAR_DRAFT', frameIndex: idx });
    // Force ItemEditor to reload if this frame is selected
    if (selectedFrameIndex === idx) {
      dispatch({ type: 'SELECT_FRAME', frameIndex: -1 });
      setTimeout(() => dispatch({ type: 'SELECT_FRAME', frameIndex: idx }), 0);
    }
    setContextMenu(null);
  };

  // Close context menu on click outside
  useEffect(() => {
    const close = () => setContextMenu(null);
    if (contextMenu) {
      window.addEventListener('click', close);
      return () => window.removeEventListener('click', close);
    }
  }, [contextMenu]);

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
          onContextMenu={handleContextMenu}
          style={{ cursor: 'pointer', maxWidth: '100%' }}
        />
      </div>
      {contextMenu && (
        <div
          className="context-menu"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={handleCopy}
            disabled={
              !project.items.some((i) => i.frameIndex === contextMenu.frameIndex) &&
              !(contextMenu.frameIndex in drafts)
            }
          >
            Copy Frame #{contextMenu.frameIndex}
          </button>
          <button
            onClick={handlePaste}
            disabled={!copiedItem}
          >
            Paste{copiedItem ? ` (from #${copiedItem.frameIndex})` : ''}
          </button>
          <button
            onClick={handleDelete}
            disabled={
              !project.items.some((i) => i.frameIndex === contextMenu.frameIndex) &&
              !(contextMenu.frameIndex in drafts)
            }
            className="btn-danger"
          >
            Delete Frame #{contextMenu.frameIndex}
          </button>
        </div>
      )}
    </div>
  );
}
