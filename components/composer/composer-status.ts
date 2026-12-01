import { Strings } from '@/constants/strings';
import type { SaveStatus } from '@/hooks/use-composer-draft';
import { photosIn, textPiecesIn, type ComposerBlock } from '@/lib/composer-blocks';

export type ComposerStatus = { text: string; tone: 'quiet' | 'error' };

// The bar's one status line — reassurance, not a quota. The bar is pinned in
// both keyboard states and never scrolls away, so this line is the only save
// status the screen needs. Most important first: a failed save, a photo that
// didn't upload, a tap on the full photo button, photos waiting on words,
// uploads, a save in flight, then "Saved". No "· in Sunday's edition": the
// masthead already says when the story runs (UI_PASS 2026-11-08).
export const composerStatus = ({
  blocks,
  saveStatus,
  note,
}: {
  blocks: ComposerBlock[];
  saveStatus: SaveStatus;
  // A passing note from the bar itself (the photo limit), shown until it lapses.
  note: string | null;
}): ComposerStatus => {
  const quiet = (text: string): ComposerStatus => ({ text, tone: 'quiet' });
  const photos = photosIn(blocks);
  const uploading = photos.filter((p) => p.upload === 'uploading').length;
  const wordless = textPiecesIn(blocks).every((p) => p.text.trim() === '');

  if (saveStatus === 'error') return { text: Strings.compose.autosaveError, tone: 'error' };
  if (photos.some((p) => p.upload === 'failed')) {
    return { text: Strings.compose.photoFailedStatus, tone: 'error' };
  }
  if (note) return quiet(note);
  if (wordless && photos.some((p) => p.upload === 'waiting')) return quiet(Strings.compose.photosWaitForWords);
  if (uploading > 0) return quiet(Strings.compose.uploadingPhotos(uploading));
  if (saveStatus === 'saving') return quiet(Strings.compose.saving);
  if (saveStatus === 'saved') return quiet(Strings.compose.saved);
  return quiet('');
};
