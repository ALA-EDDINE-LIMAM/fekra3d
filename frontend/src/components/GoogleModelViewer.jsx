import { useEffect, useRef } from 'react';
import '@google/model-viewer';

const hexToRgbaNormalized = (hex) => {
  if (!hex || typeof hex !== 'string') return [1, 1, 1, 1];
  let color = hex.trim();
  if (color.startsWith('#')) color = color.slice(1);
  if (color.length === 3) {
    color = color.replace(/(.)/g, '$1$1');
  }
  if (color.length !== 6) return [1, 1, 1, 1];

  return [
    Number.parseInt(color.slice(0, 2), 16) / 255,
    Number.parseInt(color.slice(2, 4), 16) / 255,
    Number.parseInt(color.slice(4, 6), 16) / 255,
    1,
  ];
};

export default function GoogleModelViewer({ url, colors }) {
  const modelViewerRef = useRef(null);

  useEffect(() => {
    const modelViewer = modelViewerRef.current;
    if (!modelViewer) return undefined;

    const applyColors = () => {
      modelViewer.model?.materials?.forEach((material, index) => {
        const color = colors[index % colors.length] || colors[0];
        if (color) {
          material.pbrMetallicRoughness.setBaseColorFactor(hexToRgbaNormalized(color));
        }
      });
    };

    modelViewer.addEventListener('load', applyColors);
    applyColors();
    return () => modelViewer.removeEventListener('load', applyColors);
  }, [colors]);

  return (
    <model-viewer
      ref={modelViewerRef}
      src={url || 'https://modelviewer.dev/shared-assets/models/Astronaut.glb'}
      camera-controls
      auto-rotate
      ar
      shadow-intensity="1"
      style={{ width: '100%', height: '24rem', backgroundColor: '#0f172a' }}
    />
  );
}
