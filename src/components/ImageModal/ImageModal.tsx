import { useEffect, useRef } from 'react';
import { CloseIcon } from '../Icons';
import styles from './ImageModal.module.scss';

interface ImageModalProps {
  src: string | null;
  alt: string;
  closeLabel: string;
  onClose: () => void;
}

export function ImageModal({ src, alt, closeLabel, onClose }: ImageModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (src && !dialog.open) {
      dialog.showModal();
    } else if (!src && dialog.open) {
      dialog.close();
    }
  }, [src]);

  if (!src) {
    return null;
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          onClose();
        }
      }}
    >
      <div className={styles.frame}>
        <div className={styles.topBar}>
          <span className={styles.caption}>{alt}</span>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label={closeLabel}
          >
            <CloseIcon size={18} />
          </button>
        </div>
        <div className={styles.plate}>
          <img src={src} alt={alt} className={styles.image} />
        </div>
      </div>
    </dialog>
  );
}
