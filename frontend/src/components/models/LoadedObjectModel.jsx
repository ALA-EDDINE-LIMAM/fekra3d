import { useEffect } from 'react';
import { useLoader } from '@react-three/fiber';

export default function LoadedObjectModel({ Loader, url, colors }) {
  const object = useLoader(Loader, url);

  useEffect(() => {
    let meshIndex = 0;
    object.traverse((child) => {
      if (!child.isMesh) return;

      const color = colors[meshIndex % colors.length] || colors[0];
      if (color && child.material.clone) {
        if (!child.material.userData.fekra3dColorMaterial) {
          child.material = child.material.clone();
          child.material.userData.fekra3dColorMaterial = true;
        }
        child.material.color.set(color);
      }
      meshIndex++;
    });
  }, [object, colors]);

  return <primitive object={object} />;
}
