import { useLoader } from '@react-three/fiber';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader';

export default function STLModel({ url, colors }) {
  const geometry = useLoader(STLLoader, url);

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial color={colors[0] || '#cbd5e1'} />
    </mesh>
  );
}
