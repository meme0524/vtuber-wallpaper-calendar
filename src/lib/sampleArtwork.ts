import defaultAvatarUrl from '../assets/default-avatar.png';
import { loadImageFromUrl } from './storage';

export function createSampleArtworkImage(): Promise<HTMLImageElement> {
  return loadImageFromUrl(defaultAvatarUrl);
}
