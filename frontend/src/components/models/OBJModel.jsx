import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader';
import LoadedObjectModel from './LoadedObjectModel';

export default function OBJModel({ url, colors }) {
  return <LoadedObjectModel Loader={OBJLoader} url={url} colors={colors} />;
}
