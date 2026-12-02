import { useState } from 'react';
import type { OptionKey, Question } from '../../types/exam';
import { useApp } from '../../context/AppContext';
import {
  BookmarkIcon,
  CheckIcon,
  CloseIcon,
  EyeIcon,
  FlagIcon,
  ZoomInIcon,
} from '../Icons';
import { ImageModal } from '../ImageModal/ImageModal';
import styles from './QuestionCard.module.scss';

interface QuestionCardProps {
  question: Question;
  displayIndex?: number;
  selectedOption?: OptionKey;
  revealAnswer: boolean;
  locked?: boolean;
  onSelectOption?: (option: OptionKey) => void;
  onToggleReveal?: () => void;
  showRevealToggle?: boolean;
  onClearSelection?: () => void;
  marked?: boolean;
  markVariant?: 'bookmark' | 'flag';
  onToggleMark?: () => void;
  showUnansweredTag?: boolean;
}

export function QuestionCard({
  question,
  displayIndex,
  selectedOption,
  revealAnswer,
  locked = false,
  onSelectOption,
  onToggleReveal,
  showRevealToggle = false,
  onClearSelection,
  marked = false,
  markVariant = 'bookmark',
  onToggleMark,
  showUnansweredTag = false,
}: QuestionCardProps) {
  const { t } = useApp();
  const [zoomedSrc, setZoomedSrc] = useState<string | null>(null);

  const hasImageOptions = question.options.some((option) => Boolean(option.image));
  const categoryInfo = t.categories[question.category];
  const hasRevealAction = Boolean(showRevealToggle && onToggleReveal);
  const hasClearAction = Boolean(onClearSelection && selectedOption);

  const markLabel =
    markVariant === 'flag'
      ? marked
        ? t.questionCard.flagRemove
        : t.questionCard.flagAdd
      : marked
        ? t.questionCard.bookmarkRemove
        : t.questionCard.bookmarkAdd;

  return (
    <article className={styles.card}>
      <div className={styles.metaRow}>
        <div className={styles.metaLeft}>
          <span className={styles.categoryCode}>{categoryInfo.code}</span>
          <span className={styles.categoryName}>{categoryInfo.short}</span>
          <span className={styles.questionNumber}>
            {displayIndex !== undefined ? `#${displayIndex}` : `#${question.number}`}
          </span>
          {displayIndex !== undefined && (
            <span className={styles.bankRef}>
              ({t.questionCard.questionPrefix} {question.number})
            </span>
          )}
          {showUnansweredTag && !selectedOption && (
            <span className={styles.unansweredTag}>{t.result.unansweredTag}</span>
          )}
        </div>

        {onToggleMark && (
          <button
            type="button"
            className={`${styles.markButton} ${marked ? styles.markButtonActive : ''}`}
            onClick={onToggleMark}
            aria-label={markLabel}
            title={markLabel}
            aria-pressed={marked}
          >
            {markVariant === 'flag' ? (
              <FlagIcon size={16} filled={marked} />
            ) : (
              <BookmarkIcon size={16} filled={marked} />
            )}
          </button>
        )}
      </div>

      <p className={styles.prompt}>{question.prompt}</p>

      {question.image && (
        <div className={styles.diagramWrapper}>
          <button
            type="button"
            className={styles.diagramButton}
            onClick={() => setZoomedSrc(question.image ?? null)}
            aria-label={t.questionCard.zoomDiagram}
          >
            <img
              src={question.image}
              alt={`${t.questionCard.diagramAlt} #${question.number}`}
              className={styles.diagramImage}
              loading="lazy"
            />
            <span className={styles.zoomHint}>
              <ZoomInIcon size={14} />
              <span>{t.questionCard.zoomDiagram}</span>
            </span>
          </button>
        </div>
      )}

      <div
        className={`${styles.options} ${hasImageOptions ? styles.optionsGrid : ''}`}
        role="radiogroup"
        aria-label={`${t.questionCard.questionPrefix} ${question.number}`}
      >
        {question.options.map((option) => {
          const isSelected = selectedOption === option.key;
          const isCorrect = option.key === question.correctOption;

          let stateClass = '';
          if (revealAnswer) {
            if (isCorrect) {
              stateClass = styles.optionCorrect;
            } else if (isSelected) {
              stateClass = styles.optionWrong;
            }
          } else if (isSelected) {
            stateClass = styles.optionSelected;
          }

          const interactive = Boolean(onSelectOption) && !locked;

          return (
            <button
              key={option.key}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={!interactive}
              className={`${styles.option} ${hasImageOptions ? styles.optionWithImage : ''} ${stateClass}`}
              onClick={() => {
                if (interactive && onSelectOption) {
                  onSelectOption(option.key);
                }
              }}
            >
              <span className={styles.optionKey}>{option.key.toUpperCase()}</span>
              {option.image ? (
                <span className={styles.optionDiagramPlate}>
                  <img
                    src={option.image}
                    alt={`${t.questionCard.optionDiagramAlt} ${option.key.toUpperCase()}`}
                    className={styles.optionDiagramImage}
                    loading="lazy"
                  />
                </span>
              ) : (
                <span className={styles.optionText}>{option.text}</span>
              )}
              {revealAnswer && isCorrect && (
                <span className={styles.optionIndicatorCorrect} aria-hidden="true">
                  <CheckIcon size={16} />
                </span>
              )}
              {revealAnswer && isSelected && !isCorrect && (
                <span className={styles.optionIndicatorWrong} aria-hidden="true">
                  <CloseIcon size={16} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {(hasRevealAction || hasClearAction) && (
        <div className={styles.footer}>
          <div className={styles.footerLeft}>
            {hasRevealAction && (
              <button
                type="button"
                className={styles.textAction}
                onClick={onToggleReveal}
              >
                <EyeIcon size={15} />
                <span>
                  {revealAnswer ? t.questionCard.hideAnswer : t.questionCard.showAnswer}
                </span>
              </button>
            )}

            {hasClearAction && (
              <button
                type="button"
                className={styles.textActionMuted}
                onClick={onClearSelection}
              >
                {t.bank.clearBankAnswer}
              </button>
            )}
          </div>
        </div>
      )}

      <ImageModal
        src={zoomedSrc}
        alt={`${t.questionCard.diagramAlt} #${question.number}`}
        closeLabel={t.questionCard.closeZoom}
        onClose={() => setZoomedSrc(null)}
      />
    </article>
  );
}
