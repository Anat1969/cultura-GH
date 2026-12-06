import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Article, Frame, MediaKind, frameLabels } from '@/types/article';
import { uploadMedia, isVideo } from '@/lib/media';
import FitImage, { usableImage } from '@/components/FitImage';

/** Copies the prompt, and says so on the button itself rather than in a toast. */
export const CopyPrompt: React.FC<{ text: string; label?: string }> = ({
  text,
  label = 'העתק פרומפט',
}) => {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        title: 'ההעתקה נחסמה',
        description: 'סמני את הטקסט והעתיקי ידנית.',
        variant: 'destructive',
      });
    }
  };

  return (
    <Button size="sm" variant={copied ? 'default' : 'outline'} onClick={copy}>
      {copied ? 'הועתק' : label}
    </Button>
  );
};

const firstClause = (t: string) => (t || '').split(/[.;\n]/)[0].trim();

/**
 * The Hebrew essence of an English image prompt, in one sentence, so Anat
 * reads what the picture is about before the prompt that makes it.
 * Built from the article's own fields, not invented.
 */
export function framePromptEssence(article: Article, frame: Frame): string {
  const d = article.dimensions;
  const o = d.origin;
  if (frame === 'exterior') {
    const place = o.place || o.culture;
    const where = firstClause(d.practice.where);
    return `${article.concept} במקום שבו נולד${place ? `, ${place}` : ''}${where ? `: ${where}` : ''}.`;
  }
  const space = d.spaceName ? `${d.spaceName}: ` : '';
  return `${space}מרחב בית בישראל שמגלם את ${article.concept}${o.literal ? `, ${o.literal}` : ''}.`;
}

/** A prompt always comes after its Hebrew essence: first the idea, then the instruction. */
export const PromptWithEssence: React.FC<{ essence: string; prompt: string; ltr?: boolean }> = ({ essence, prompt, ltr }) => (
  <div className="space-y-2">
    <p className="border-r-2 border-foreground pr-3 text-sm font-bold leading-relaxed">
      <span className="ml-1 font-normal text-muted-foreground">המהות:</span>
      {essence}
    </p>
    <p
      dir={ltr ? 'ltr' : 'auto'}
      className={`max-h-48 select-all overflow-auto whitespace-pre-wrap bg-muted/60 p-3 leading-relaxed ${ltr ? 'font-mono text-xs' : 'text-sm'}`}
    >
      {prompt}
    </p>
  </div>
);

interface SlotProps {
  url: string | null;
  kind: MediaKind;
  onPick: (file: File) => Promise<void>;
  busy: boolean;
}

/** One frame: shows what is in it, or an invitation to fill it. */
const Slot: React.FC<SlotProps> = ({ url, kind, onPick, busy }) => {
  const input = useRef<HTMLInputElement>(null);
  const title = kind === 'video' ? 'סרטון' : 'תמונה';
  const shown = kind === 'video' ? url : usableImage(url);

  return (
    <div className="space-y-2">
      <div className={`relative overflow-hidden rounded-lg border border-border bg-muted ${shown ? '' : 'aspect-square'}`}>
        {shown ? (
          kind === 'video' || isVideo(shown) ? (
            <video src={shown} controls loop muted playsInline className="block h-auto w-full" />
          ) : (
            // The frame takes the image's own proportions: nothing is cropped.
            <FitImage src={shown} alt={title} mode="natural" />
          )
        ) : (
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={busy}
            className="flex h-full w-full flex-col items-center justify-center gap-1 text-sm text-muted-foreground transition-colors hover:bg-muted/60 hover:text-accent disabled:opacity-60"
          >
            <span className="text-2xl leading-none">+</span>
            <span>{busy ? 'מעלה…' : `העלה ${title}`}</span>
          </button>
        )}
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{title}</span>
        <div className="flex gap-1">
          {shown && (
            <Button size="sm" variant="ghost" asChild>
              <a href={shown} target="_blank" rel="noopener noreferrer">
                פתח
              </a>
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={() => input.current?.click()} disabled={busy}>
            {busy ? 'מעלה…' : shown ? 'החלף' : 'העלה'}
          </Button>
        </div>
      </div>

      <input
        ref={input}
        type="file"
        accept={kind === 'video' ? 'video/*' : 'image/*'}
        className="hidden"
        onChange={e => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void onPick(file);
        }}
      />
    </div>
  );
};

interface PromptStudioProps {
  article: Article;
  frame: Frame;
  onChange: (next: Article) => void;
}

/**
 * One prompt with its two frames. The prompt is there to be taken elsewhere and
 * rendered, so it carries a copy button; what comes back is uploaded into the
 * frames and kept for good, rather than living on a link that expires.
 */
const PromptStudio: React.FC<PromptStudioProps> = ({ article, frame, onChange }) => {
  const [busy, setBusy] = useState<MediaKind | null>(null);
  const { toast } = useToast();

  const prompt = article.dimensions.imagePrompts[frame];

  const pick = async (kind: MediaKind, file: File) => {
    setBusy(kind);
    try {
      const url = await uploadMedia(file, article.id, frame, kind);
      const key = kind === 'video' ? 'videos' : 'images';
      onChange({ ...article, [key]: { ...article[key], [frame]: url } });
      toast({ title: kind === 'video' ? 'הסרטון נשמר' : 'התמונה נשמרה' });
    } catch (error) {
      toast({
        title: 'ההעלאה נכשלה',
        description: error instanceof Error ? error.message : 'שגיאה לא ידועה',
        variant: 'destructive',
      });
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="rounded-lg border border-border bg-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading font-bold text-accent">{frameLabels[frame]}</h3>
        <CopyPrompt text={prompt} />
      </div>

      <div className="mb-4">
        <PromptWithEssence essence={framePromptEssence(article, frame)} prompt={prompt} ltr />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Slot
          url={article.images[frame]}
          kind="image"
          busy={busy === 'image'}
          onPick={file => pick('image', file)}
        />
        <Slot
          url={article.videos[frame]}
          kind="video"
          busy={busy === 'video'}
          onPick={file => pick('video', file)}
        />
      </div>
    </section>
  );
};

export default PromptStudio;
