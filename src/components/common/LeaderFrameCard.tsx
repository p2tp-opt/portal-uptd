import React from 'react';
import { Award, Calendar, User } from 'lucide-react';
import { LeaderFrameStyle, LeaderHistoryItem } from '../../types/content';

interface LeaderFrameCardProps {
  item: LeaderHistoryItem;
  indexLabel?: string;
  onClick?: () => void;
}

const FRAME_CLASSES: Record<
  LeaderFrameStyle,
  {
    outer: string;
    mat: string;
    plaque: string;
    nameText: string;
    periodBadge: string;
  }
> = {
  'gold-classic': {
    outer:
      'bg-gradient-to-b from-gold-light to-surface-container-lowest border-[3px] border-kaltim-gold shadow-md ring-1 ring-tertiary-fixed-dim/50',
    mat: 'border-2 border-tertiary-fixed-dim bg-surface-container-lowest p-1.5',
    plaque: 'bg-primary text-on-primary border-t-2 border-kaltim-gold',
    nameText: 'text-tertiary-fixed',
    periodBadge: 'bg-kaltim-gold text-on-tertiary-fixed',
  },
  'emerald-formal': {
    outer:
      'bg-surface-container-lowest border-[3px] border-primary shadow-md ring-1 ring-secondary/40',
    mat: 'border-2 border-secondary/50 bg-surface-container-low p-1.5',
    plaque: 'bg-primary-container text-on-primary border-t-2 border-secondary',
    nameText: 'text-on-primary',
    periodBadge: 'bg-secondary text-on-secondary',
  },
  'modern-clean': {
    outer:
      'bg-surface-container-lowest border border-border-subtle shadow-sm border-t-4 border-t-kaltim-gold',
    mat: 'border border-border-subtle bg-surface-container-low p-1',
    plaque: 'bg-surface-container-low text-on-surface border-t border-border-subtle',
    nameText: 'text-primary',
    periodBadge: 'bg-primary text-on-primary',
  },
};

export const LeaderFrameCard: React.FC<LeaderFrameCardProps> = ({
  item,
  indexLabel,
  onClick,
}) => {
  const styleKey: LeaderFrameStyle = item.frameStyle || 'gold-classic';
  const styles = FRAME_CLASSES[styleKey] || FRAME_CLASSES['gold-classic'];

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`group rounded-2xl overflow-hidden flex flex-col text-left transition-all duration-300 ${
        onClick ? 'hover:-translate-y-1 hover:shadow-xl cursor-pointer' : ''
      } ${styles.outer}`}
    >
      {/* Bingkai Foto */}
      <div className="p-3.5 pb-3 flex-1 flex flex-col">
        <div className={`relative rounded-xl overflow-hidden ${styles.mat}`}>
          {/* Ornamen Sudut Halus untuk Bingkai Klasik */}
          {styleKey === 'gold-classic' && (
            <>
              <span className="pointer-events-none absolute top-1 left-1 w-3 h-3 border-t-2 border-l-2 border-kaltim-gold z-10 rounded-tl-sm" />
              <span className="pointer-events-none absolute top-1 right-1 w-3 h-3 border-t-2 border-r-2 border-kaltim-gold z-10 rounded-tr-sm" />
              <span className="pointer-events-none absolute bottom-1 left-1 w-3 h-3 border-b-2 border-l-2 border-kaltim-gold z-10 rounded-bl-sm" />
              <span className="pointer-events-none absolute bottom-1 right-1 w-3 h-3 border-b-2 border-r-2 border-kaltim-gold z-10 rounded-br-sm" />
            </>
          )}

          <div className="aspect-[3/4] w-full overflow-hidden rounded-lg bg-surface-container-high flex items-center justify-center relative">
            {item.photoUrl ? (
              <img
                src={item.photoUrl}
                alt={item.name || 'Kepala UPTD P2TP'}
                loading="lazy"
                className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-outline gap-2 p-4 text-center">
                <User className="w-12 h-12 opacity-60" />
                <span className="text-[11px] font-semibold">Foto Belum Diunggah</span>
              </div>
            )}

            {indexLabel && (
              <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-sm text-white font-heading font-bold text-[10px]">
                {indexLabel}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Plakat Nama & Masa Jabatan */}
      <div className={`px-4 py-3.5 flex flex-col gap-1.5 ${styles.plaque}`}>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-heading font-bold ${styles.periodBadge}`}
          >
            <Calendar className="w-3 h-3" />
            <span>{item.period || 'Periode Jabatan'}</span>
          </span>
          <Award className="w-4 h-4 text-kaltim-gold flex-shrink-0" aria-hidden="true" />
        </div>

        <h3 className={`font-heading font-bold text-sm leading-snug line-clamp-2 ${styles.nameText}`}>
          {item.name || 'Nama Kepala UPTD'}
        </h3>

        {item.summary && (
          <p className="text-[11px] opacity-85 leading-relaxed line-clamp-2">
            {item.summary}
          </p>
        )}
      </div>
    </Wrapper>
  );
};
