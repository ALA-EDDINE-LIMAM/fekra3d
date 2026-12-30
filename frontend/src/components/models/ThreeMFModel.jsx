import { ThreeMFLoader } from 'three/examples/jsm/loaders/3MFLoader';
import LoadedObjectModel from './LoadedObjectModel';

export default function ThreeMFModel({ url, colors }) {
  return <LoadedObjectModel Loader={ThreeMFLoader} url={url} colors={colors} />;
}
