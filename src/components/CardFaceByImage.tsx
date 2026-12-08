import CardArtwork from './CardArtwork.js';
import DigitalCardFace from './DigitalCardFace.js';
import '../digital-cards-compact.css';
import { getDisplayCardForImage } from '../utils/cardCatalog.js';
import type { DisplayCard } from '../utils/digitalCards.js';

export default function CardFaceByImage({ src, alt, card: liveCard, className = '' }: { src: string; alt: string; card?: DisplayCard; className?: string }) {
  const card = liveCard ?? getDisplayCardForImage(src);
  // The face is absolutely positioned inside an aspect-ratio box so it always has a
  // definite size. DigitalCardFace's root is height:100%, which only resolves when the
  // parent has a real height; without this, the 1fr art row collapses in unsized containers.
  return <span className={`relative block aspect-[921/1217] ${className}`}>
    {card
      ? <span className="absolute inset-0 block"><DigitalCardFace card={card} /></span>
      : <CardArtwork src={src} alt={alt} className="absolute inset-0 h-full w-full object-contain" />}
  </span>;
}
