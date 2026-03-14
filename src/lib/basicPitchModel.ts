import * as tf from '@tensorflow/tfjs';
import { BasicPitch } from '@spotify/basic-pitch';

// Remove WebGL backend entirely so TF.js never attempts GPU initialization
try { tf.removeBackend('webgl'); } catch { /* already removed */ }

let instance: BasicPitch | null = null;
let loading: Promise<BasicPitch> | null = null;

export async function getBasicPitchModel(): Promise<BasicPitch> {
  if (instance) return instance;
  if (loading) return loading;
  loading = (async () => {
    await tf.setBackend('cpu');
    await tf.ready();
    const bp = new BasicPitch('/models/basic-pitch/model.json');
    instance = bp;
    return bp;
  })();
  return loading;
}
