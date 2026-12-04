import Image from 'next/image';
import { cn } from '@/lib/cn';

export type EditorialImageProps = {
  /**
   * Self-hosted photo, e.g. "/images/hero-developer.jpg". When it's not set,
   * a navy gradient + dot-grid placeholder fills the same box, so adding the
   * real file is a one-line change in the caller's config.
   */
  src?: string;
  /** Describe the photo. Required whenever src is set. */
  alt: string;
  /** next/image sizes hint for the rendered width. */
  sizes: string;
  priority?: boolean;
  /** object-position, e.g. "50% 30%" to keep a face in frame on narrow screens. */
  position?: string;
  className?: string;
};

/**
 * Full-bleed navy-graded photo. Fills its positioned parent (absolute inset-0).
 * next/image serves AVIF/WebP at the widths `sizes` asks for.
 */
export function EditorialImage({
  src,
  alt,
  sizes,
  priority,
  position = '50% 50%',
  className,
}: EditorialImageProps) {
  return (
    <div
      className={cn('absolute inset-0 overflow-hidden bg-navy-900', className)}
    >
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
          style={{ objectPosition: position }}
        />
      ) : (
        <div aria-hidden className="absolute inset-0">
          <div className="absolute inset-0 bg-linear-to-br from-navy-900 via-navy-800 to-navy-600" />
          <div className="absolute inset-0 dot-grid opacity-60 [mask-image:radial-gradient(ellipse_at_70%_30%,black_10%,transparent_75%)]" />
        </div>
      )}
    </div>
  );
}
