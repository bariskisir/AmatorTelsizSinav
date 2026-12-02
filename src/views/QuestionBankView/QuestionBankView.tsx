import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { CategoryId, OptionKey } from '../../types/exam';
import { ALL_QUESTIONS, QUESTIONS_BY_CATEGORY } from '../../data/questions';
import { CATEGORY_ORDER, PDF_BANKS } from '../../domain/examRules';
import { useApp } from '../../context/AppContext';
import { interpolate } from '../../i18n';
import { QuestionCard } from '../../components/QuestionCard/QuestionCard';
import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon, SearchIcon } from '../../components/Icons';
import styles from './QuestionBankView.module.scss';

type StatusFilter = 'all' | 'unsolved' | 'wrong' | 'bookmarked';
type ViewMode = 'list' | 'focus';

const PAGE_SIZE = 15;

export function QuestionBankView() {
  const {
    state,
    t,
    bankInitialCategory,
    selectBankAnswer,
    clearBankAnswer,
    toggleBookmark,
  } = useApp();

  const [category, setCategory] = useState<CategoryId | 'all'>(bankInitialCategory);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [showAllAnswers, setShowAllAnswers] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [page, setPage] = useState(1);
  const [focusIndex, setFocusIndex] = useState(0);
  const [jumpInput, setJumpInput] = useState('');
  const advanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCategory(bankInitialCategory);
    setPage(1);
    setFocusIndex(0);
  }, [bankInitialCategory]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  const pool = useMemo(() => {
    return category === 'all' ? ALL_QUESTIONS : QUESTIONS_BY_CATEGORY[category];
  }, [category]);

  const filteredQuestions = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('tr');
    const numericQuery = query.replace(/^#/, '');
    const isNumeric = /^\d+$/.test(numericQuery);

    return pool.filter((q) => {
      const userAnswer = state.bankProgress.answers[q.id];
      const bookmarked = state.bankProgress.bookmarkedIds.includes(q.id);

      if (statusFilter === 'unsolved' && userAnswer !== undefined) {
        return false;
      }
      if (statusFilter === 'wrong' && (userAnswer === undefined || userAnswer === q.correctOption)) {
        return false;
      }
      if (statusFilter === 'bookmarked' && !bookmarked) {
        return false;
      }

      if (!query) {
        return true;
      }
      if (isNumeric && String(q.number) === numericQuery) {
        return true;
      }
      if (q.prompt.toLocaleLowerCase('tr').includes(query)) {
        return true;
      }
      return q.options.some((opt) => opt.text.toLocaleLowerCase('tr').includes(query));
    });
  }, [pool, search, statusFilter, state.bankProgress.answers, state.bankProgress.bookmarkedIds]);

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const safeFocusIndex = Math.min(focusIndex, Math.max(0, filteredQuestions.length - 1));

  const visibleListQuestions = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredQuestions.slice(start, start + PAGE_SIZE);
  }, [filteredQuestions, safePage]);

  const currentFocusQuestion = filteredQuestions[safeFocusIndex] ?? null;

  const cancelPendingAdvance = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  const handleFocusAnswer = (questionId: string, option: OptionKey) => {
    cancelPendingAdvance();
    selectBankAnswer(questionId, option);
    if (state.settings.autoAdvance && safeFocusIndex < filteredQuestions.length - 1) {
      const delay = state.settings.showAnswerAfterSelect ? 1050 : 280;
      advanceTimerRef.current = window.setTimeout(() => {
        setFocusIndex((prev) => Math.min(filteredQuestions.length - 1, prev + 1));
        advanceTimerRef.current = null;
      }, delay);
    }
  };

  useEffect(() => {
    if (viewMode !== 'focus' || !currentFocusQuestion) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (document.querySelector('dialog[open]')) {
        return;
      }
      const key = event.key.toLowerCase();
      if (key === 'arrowleft') {
        cancelPendingAdvance();
        setFocusIndex((prev) => Math.max(0, prev - 1));
      } else if (key === 'arrowright') {
        cancelPendingAdvance();
        setFocusIndex((prev) => Math.min(filteredQuestions.length - 1, prev + 1));
      } else if (key === 'a' || key === '1') {
        handleFocusAnswer(currentFocusQuestion.id, 'a');
      } else if (key === 'b' || key === '2') {
        handleFocusAnswer(currentFocusQuestion.id, 'b');
      } else if (key === 'c' || key === '3') {
        handleFocusAnswer(currentFocusQuestion.id, 'c');
      } else if (key === 'd' || key === '4') {
        handleFocusAnswer(currentFocusQuestion.id, 'd');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode, currentFocusQuestion, filteredQuestions.length, safeFocusIndex, state.settings.autoAdvance, state.settings.showAnswerAfterSelect]);

  const handleJump = (event: FormEvent) => {
    event.preventDefault();
    const targetNum = Number.parseInt(jumpInput.trim(), 10);
    if (!Number.isFinite(targetNum) || targetNum < 1) {
      return;
    }
    const foundIndex = filteredQuestions.findIndex((q) => q.number === targetNum);
    const resolvedIndex =
      foundIndex >= 0
        ? foundIndex
        : Math.max(0, Math.min(filteredQuestions.length - 1, targetNum - 1));

    if (viewMode === 'focus') {
      setFocusIndex(resolvedIndex);
    } else {
      setPage(Math.floor(resolvedIndex / PAGE_SIZE) + 1);
    }
    setJumpInput('');
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setPage(1);
    setFocusIndex(0);
  };

  const toggleSingleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className={styles.page}>
      <div className={styles.headerRow}>
        <div className={styles.titleBlock}>
          <h1 className={styles.title}>{t.bank.title}</h1>
          {state.settings.language === 'en' && (
            <p className={styles.languageNote}>{t.questionCard.turkishContentNote}</p>
          )}
        </div>

        <div className={styles.headerControls}>
          <label className={styles.toggleLabel}>
            <input
              type="checkbox"
              checked={showAllAnswers}
              onChange={(event) => setShowAllAnswers(event.target.checked)}
              className={styles.checkbox}
            />
            <span>{t.bank.showAllAnswers}</span>
          </label>

          <div className={styles.modeSwitch}>
            <button
              type="button"
              className={`${styles.modeButton} ${viewMode === 'list' ? styles.modeButtonActive : ''}`}
              onClick={() => setViewMode('list')}
            >
              {t.bank.viewList}
            </button>
            <button
              type="button"
              className={`${styles.modeButton} ${viewMode === 'focus' ? styles.modeButtonActive : ''}`}
              onClick={() => setViewMode('focus')}
            >
              {t.bank.viewFocus}
            </button>
          </div>
        </div>
      </div>

      <div className={styles.categoryTabs} role="tablist" aria-label={t.bank.title}>
        <button
          type="button"
          role="tab"
          aria-selected={category === 'all'}
          className={`${styles.tab} ${category === 'all' ? styles.tabActive : ''}`}
          onClick={() => {
            setCategory('all');
            setPage(1);
            setFocusIndex(0);
          }}
        >
          <span>{t.bank.allCategories}</span>
          <span className={styles.tabCount}>{ALL_QUESTIONS.length}</span>
        </button>

        {CATEGORY_ORDER.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={category === cat}
            className={`${styles.tab} ${category === cat ? styles.tabActive : ''}`}
            onClick={() => {
              setCategory(cat);
              setPage(1);
              setFocusIndex(0);
            }}
          >
            <span>{t.categories[cat].short}</span>
            <span className={styles.tabCount}>{QUESTIONS_BY_CATEGORY[cat].length}</span>
          </button>
        ))}
      </div>

      <div className={styles.toolbar}>
        <div className={styles.searchBox}>
          <SearchIcon size={16} className={styles.searchIcon} />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
              setFocusIndex(0);
            }}
            placeholder={t.bank.searchPlaceholder}
            className={styles.searchInput}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value as StatusFilter);
            setPage(1);
            setFocusIndex(0);
          }}
          className={styles.select}
          aria-label={t.bank.statusAll}
        >
          <option value="all">{t.bank.statusAll}</option>
          <option value="unsolved">{t.bank.statusUnsolved}</option>
          <option value="wrong">{t.bank.statusWrong}</option>
          <option value="bookmarked">{t.bank.statusBookmarked}</option>
        </select>

        <form onSubmit={handleJump} className={styles.jumpForm}>
          <input
            type="number"
            min={1}
            max={pool.length}
            value={jumpInput}
            onChange={(event) => setJumpInput(event.target.value)}
            placeholder={t.bank.jumpPlaceholder}
            className={styles.jumpInput}
          />
          <button type="submit" className={styles.jumpButton}>
            {t.bank.jumpButton}
          </button>
        </form>
      </div>

      <div className={styles.resultMeta}>
        <span>
          {interpolate(t.bank.showingCount, {
            shown: filteredQuestions.length,
            total: pool.length,
          })}
        </span>
        {category !== 'all' && (
          <a
            href={PDF_BANKS[category].href}
            download={PDF_BANKS[category].filename}
            className={styles.pdfLink}
          >
            <DownloadIcon size={14} />
            <span>{t.bank.downloadPdf}</span>
          </a>
        )}
      </div>

      {filteredQuestions.length === 0 ? (
        <div className={styles.emptyState}>
          <h2 className={styles.emptyTitle}>{t.bank.emptyTitle}</h2>
          <p className={styles.emptyBody}>{t.bank.emptyBody}</p>
          <button type="button" className={styles.clearButton} onClick={resetFilters}>
            {t.bank.clearFilters}
          </button>
        </div>
      ) : viewMode === 'focus' && currentFocusQuestion ? (
        <div className={styles.focusContainer}>
          <QuestionCard
            question={currentFocusQuestion}
            selectedOption={state.bankProgress.answers[currentFocusQuestion.id]}
            revealAnswer={
              showAllAnswers ||
              Boolean(revealedIds[currentFocusQuestion.id]) ||
              (state.settings.showAnswerAfterSelect &&
                state.bankProgress.answers[currentFocusQuestion.id] !== undefined)
            }
            onSelectOption={(option) => handleFocusAnswer(currentFocusQuestion.id, option)}
            showRevealToggle={!showAllAnswers}
            onToggleReveal={() => toggleSingleReveal(currentFocusQuestion.id)}
            onClearSelection={() => clearBankAnswer(currentFocusQuestion.id)}
            marked={state.bankProgress.bookmarkedIds.includes(currentFocusQuestion.id)}
            markVariant="bookmark"
            onToggleMark={() => toggleBookmark(currentFocusQuestion.id)}
          />

          <div className={styles.focusNav}>
            <button
              type="button"
              className={styles.pageButton}
              disabled={safeFocusIndex === 0}
              onClick={() => {
                cancelPendingAdvance();
                setFocusIndex((prev) => Math.max(0, prev - 1));
              }}
            >
              <ChevronLeftIcon size={16} />
              <span>{t.bank.prevQuestion}</span>
            </button>

            <span className={styles.pageIndicator}>
              {safeFocusIndex + 1} / {filteredQuestions.length}
            </span>

            <button
              type="button"
              className={styles.pageButton}
              disabled={safeFocusIndex >= filteredQuestions.length - 1}
              onClick={() => {
                cancelPendingAdvance();
                setFocusIndex((prev) => Math.min(filteredQuestions.length - 1, prev + 1));
              }}
            >
              <span>{t.bank.nextQuestion}</span>
              <ChevronRightIcon size={16} />
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className={styles.list}>
            {visibleListQuestions.map((question) => {
              const selected = state.bankProgress.answers[question.id];
              const reveal =
                showAllAnswers ||
                Boolean(revealedIds[question.id]) ||
                selected !== undefined;

              return (
                <QuestionCard
                  key={question.id}
                  question={question}
                  selectedOption={selected}
                  revealAnswer={reveal}
                  onSelectOption={(option) => selectBankAnswer(question.id, option)}
                  showRevealToggle={!showAllAnswers}
                  onToggleReveal={() => toggleSingleReveal(question.id)}
                  onClearSelection={() => clearBankAnswer(question.id)}
                  marked={state.bankProgress.bookmarkedIds.includes(question.id)}
                  markVariant="bookmark"
                  onToggleMark={() => toggleBookmark(question.id)}
                />
              );
            })}
          </div>

          {totalPages > 1 && (
            <nav className={styles.pagination} aria-label="Pagination">
              <button
                type="button"
                className={styles.pageButton}
                disabled={safePage <= 1}
                onClick={() => {
                  setPage((prev) => Math.max(1, prev - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <ChevronLeftIcon size={16} />
                <span>{t.bank.prevPage}</span>
              </button>

              <span className={styles.pageIndicator}>
                {interpolate(t.bank.pageLabel, { current: safePage, total: totalPages })}
              </span>

              <button
                type="button"
                className={styles.pageButton}
                disabled={safePage >= totalPages}
                onClick={() => {
                  setPage((prev) => Math.min(totalPages, prev + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <span>{t.bank.nextPage}</span>
                <ChevronRightIcon size={16} />
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
