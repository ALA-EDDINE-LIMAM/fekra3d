import React, { lazy, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stage } from '@react-three/drei';
import { Box } from 'lucide-react';

const STLModel = lazy(() => import('./models/STLModel'));
const OBJModel = lazy(() => import('./models/OBJModel'));
const ThreeMFModel = lazy(() => import('./models/ThreeMFModel'));

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('Erreur de chargement du modèle 3D:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center space-y-4 px-6 text-center">
          <Box size={48} className="text-red-500 opacity-50" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Modèle non supporté ou invalide</h3>
          <p className="max-w-xs text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Le fichier importé n'a pas pu être lu. Assurez-vous d'utiliser un STL, OBJ ou 3MF valide.
          </p>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function RawModelViewer({ url, colors }) {
  const lowerUrl = url?.toLowerCase() || '';
  const isObj = lowerUrl.endsWith('.obj') || lowerUrl.includes('model/obj');
  const is3mf = lowerUrl.endsWith('.3mf') || lowerUrl.includes('model/3mf');
  const Model = isObj ? OBJModel : is3mf ? ThreeMFModel : STLModel;

  return (
    <div className="h-[20rem] w-full bg-slate-100 dark:bg-[#0f172a] sm:h-[24rem]">
      <ErrorBoundary>
        <Canvas shadows camera={{ position: [0, 0, 150], fov: 50 }}>
          <Suspense fallback={null}>
            <Stage environment="city" intensity={0.5}>
              <Model url={url} colors={colors} />
            </Stage>
          </Suspense>
          <OrbitControls autoRotate />
        </Canvas>
      </ErrorBoundary>
    </div>
  );
}
