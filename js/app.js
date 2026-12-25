/**
 * Main Application Controller — Canadian Citizenship Test Prep (2026 Edition)
 * Zero external JS dependencies. Works cleanly on GitHub Pages subpaths.
 */

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatDuration(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatShortDate(iso) {
    try {
        return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
        return iso;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const app = {
        currentPage: 'home',
        currentGuideTab: 'leaders',
        study: {
            category: 'all',
            difficulty: 'all',
            filter: 'all',
            search: '',
            mode: 'flashcard', // 'flashcard' | 'quiz'
            deck: [],
            index: 0,
            isFlipped: false,
            shuffledOptions: [],
            quizAnswered: false,
            quizSelectedOption: null
        },
        test: {
            isActive: false,
            modeLabel: 'Official IRCC Simulation',
            questions: [],
            optionsByQuestion: [], // shuffled options frozen per test session
            answers: [],           // selected option string or null
            flagged: new Set(),    // Set of indices
            currentIndex: 0,
            timeLimitSeconds: 45 * 60,
            remainingSeconds: 45 * 60,
            startedAt: 0,
            timerInterval: null,
            warned5Min: false,
            lastResult: null,
            reviewFilter: 'all'
        },
        modalResolver: null,

        async init() {
            const yearEl = document.getElementById('current-year');
            if (yearEl) yearEl.textContent = new Date().getFullYear();

            this.applyTheme(storage.state.theme);
            this.bindGlobalEvents();
            this.bindStudyEvents();
            this.bindTestEvents();
            this.bindGuideEvents();
            this.bindSettingsEvents();
            this.bindKeyboardShortcuts();

            const result = await questionLoader.loadQuestions();
            if (result.fallback) {
                this.showBanner(
                    'Offline / file:// mode detected — showing built-in 2026 sample questions. Use a local server or GitHub Pages for all 350 questions.'
                );
            }

            this.populateCategorySelects();
            this.populateProvinceSelects();
            this.renderDashboard();
            this.refreshStudyDeck();
            this.renderGuideTab(this.currentGuideTab);
            this.renderResources();
            this.updateMissedDrillMeta();
            this.renderRecentHistory();
        },

        /* ==================== THEME & UI HELPERS ==================== */
        applyTheme(theme) {
            const resolved = theme === 'dark' ? 'dark' : 'light';
            document.documentElement.setAttribute('data-theme', resolved);
            storage.setTheme(resolved);
            document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
                const icon = btn.querySelector('i');
                if (icon) {
                    icon.className = resolved === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
                }
                btn.setAttribute('aria-label', resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
                btn.setAttribute('title', resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
            });
        },

        toggleTheme() {
            const next = storage.state.theme === 'dark' ? 'light' : 'dark';
            this.applyTheme(next);
            this.showToast(`Switched to ${next} mode`, 'info');
        },

        showBanner(message) {
            const banner = document.getElementById('global-banner');
            if (!banner) return;
            banner.textContent = message;
            banner.classList.remove('hidden');
        },

        showToast(message, type = 'info', duration = 2600) {
            const stack = document.getElementById('toast-stack');
            if (!stack) return;
            const toast = document.createElement('div');
            toast.className = `toast toast-${type}`;
            const iconMap = {
                success: 'fa-circle-check',
                error: 'fa-circle-exclamation',
                warning: 'fa-triangle-exclamation',
                info: 'fa-circle-info'
            };
            toast.innerHTML = `<i class="fa-solid ${iconMap[type] || iconMap.info}"></i><span>${escapeHtml(message)}</span>`;
            stack.appendChild(toast);
            requestAnimationFrame(() => toast.classList.add('show'));
            setTimeout(() => {
                toast.classList.remove('show');
                setTimeout(() => toast.remove(), 260);
            }, duration);
        },

        openConfirmModal({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false }) {
            return new Promise((resolve) => {
                const modal = document.getElementById('confirm-modal');
                const titleEl = document.getElementById('confirm-modal-title');
                const msgEl = document.getElementById('confirm-modal-message');
                const okBtn = document.getElementById('confirm-modal-ok');
                const cancelBtn = document.getElementById('confirm-modal-cancel');

                titleEl.textContent = title;
                msgEl.textContent = message;
                okBtn.textContent = confirmLabel;
                cancelBtn.textContent = cancelLabel;
                okBtn.className = danger ? 'btn btn-danger' : 'btn btn-primary';

                modal.classList.remove('hidden');
                okBtn.focus();

                const cleanup = (value) => {
                    modal.classList.add('hidden');
                    okBtn.onclick = null;
                    cancelBtn.onclick = null;
                    modal.onclick = null;
                    this.modalResolver = null;
                    resolve(value);
                };

                this.modalResolver = cleanup;
                okBtn.onclick = () => cleanup(true);
                cancelBtn.onclick = () => cleanup(false);
                modal.onclick = (e) => {
                    if (e.target === modal) cleanup(false);
                };
            });
        },

        getCategoryMeta(id) {
            return STUDY_GUIDE_DATA.categories.find((c) => c.id === id) || {
                id,
                name: id.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
                shortName: id,
                icon: 'fa-book',
                pages: '',
                description: ''
            };
        },

        getProvinceMeta(code) {
            return STUDY_GUIDE_DATA.provincesAndTerritories.find((p) => p.code === code)
                || STUDY_GUIDE_DATA.provincesAndTerritories[0];
        },

        stopSpeech() {
            if ('speechSynthesis' in window) {
                window.speechSynthesis.cancel();
            }
        },

        speakCurrentStudyCard() {
            if (!('speechSynthesis' in window)) {
                this.showToast('Read-aloud is not supported in this browser.', 'warning');
                return;
            }
            const q = this.study.deck[this.study.index];
            if (!q) return;
            window.speechSynthesis.cancel();
            const text = (this.study.mode === 'flashcard' && this.study.isFlipped)
                ? `Answer: ${q.correctAnswer}. ${q.explanation || ''}`
                : q.question;
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = 'en-CA';
            utter.rate = 0.96;
            window.speechSynthesis.speak(utter);
            this.showToast('Reading aloud…', 'info', 1600);
        },

        /* ==================== NAVIGATION ==================== */
        bindGlobalEvents() {
            document.addEventListener('click', (e) => {
                const navTarget = e.target.closest('[data-nav]');
                if (navTarget) {
                    e.preventDefault();
                    const page = navTarget.getAttribute('data-nav');
                    const cat = navTarget.getAttribute('data-category');
                    const filter = navTarget.getAttribute('data-filter');
                    const tab = navTarget.getAttribute('data-guide-tab');
                    this.navigateTo(page, { category: cat, filter, guideTab: tab });
                    return;
                }
                const themeBtn = e.target.closest('[data-theme-toggle]');
                if (themeBtn) {
                    e.preventDefault();
                    this.toggleTheme();
                }
            });
        },

        async navigateTo(page, opts = {}) {
            if (!document.getElementById(`page-${page}`)) return;

            // Prompt if trying to leave an active exam
            if (this.test.isActive && page !== 'test') {
                const ok = await this.openConfirmModal({
                    title: 'Leave Practice Test?',
                    message: 'Your current practice test progress will be lost if you leave now.',
                    confirmLabel: 'Leave Test',
                    cancelLabel: 'Stay in Test',
                    danger: true
                });
                if (!ok) return;
                this.abortTestTimer();
                this.test.isActive = false;
                this.showTestHub();
            }

            this.stopSpeech();
            this.currentPage = page;

            document.querySelectorAll('.page').forEach((el) => el.classList.remove('active'));
            document.getElementById(`page-${page}`).classList.add('active');

            document.querySelectorAll('[data-nav]').forEach((el) => {
                const isNavItem = el.classList.contains('nav-link') || el.classList.contains('bottom-tab');
                if (isNavItem) {
                    el.classList.toggle('active', el.getAttribute('data-nav') === page);
                    if (el.getAttribute('data-nav') === page) {
                        el.setAttribute('aria-current', 'page');
                    } else {
                        el.removeAttribute('aria-current');
                    }
                }
            });

            if (page === 'home') {
                this.renderDashboard();
            } else if (page === 'study') {
                if (opts.category) {
                    this.study.category = opts.category;
                    const sel = document.getElementById('study-category');
                    if (sel) sel.value = opts.category;
                }
                if (opts.filter) {
                    this.study.filter = opts.filter;
                    this.syncFilterPills();
                }
                this.refreshStudyDeck();
            } else if (page === 'test') {
                this.updateMissedDrillMeta();
                this.renderRecentHistory();
                if (!this.test.isActive && !this.test.lastResult) {
                    this.showTestHub();
                }
            } else if (page === 'guide') {
                if (opts.guideTab) {
                    this.currentGuideTab = opts.guideTab;
                }
                this.renderGuideTab(this.currentGuideTab);
            }

            window.scrollTo({ top: 0, behavior: 'smooth' });
        },

        populateCategorySelects() {
            const studySel = document.getElementById('study-category');
            const testSel = document.getElementById('custom-category');
            const optionsHtml = [
                `<option value="all">All Categories (${questionLoader.questions.length})</option>`,
                ...questionLoader.categories.map((id) => {
                    const meta = this.getCategoryMeta(id);
                    const count = questionLoader.getQuestionsByCategory(id).length;
                    return `<option value="${escapeHtml(id)}">${escapeHtml(meta.name)} (${count})</option>`;
                })
            ].join('');

            if (studySel) studySel.innerHTML = optionsHtml;
            if (testSel) testSel.innerHTML = optionsHtml;
        },

        populateProvinceSelects() {
            const opts = STUDY_GUIDE_DATA.provincesAndTerritories
                .map((p) => `<option value="${p.code}">${escapeHtml(p.name)}</option>`)
                .join('');
            document.querySelectorAll('[data-province-select]').forEach((sel) => {
                sel.innerHTML = opts;
                sel.value = storage.state.userProvince;
                sel.onchange = () => {
                    storage.setUserProvince(sel.value);
                    document.querySelectorAll('[data-province-select]').forEach((other) => {
                        other.value = sel.value;
                    });
                    this.renderDashboardProvinceCard();
                    this.renderGuideTab(this.currentGuideTab);
                    this.showToast(`Saved ${this.getProvinceMeta(sel.value).name} as your province/territory`, 'success', 2000);
                };
            });
        },

        /* ==================== DASHBOARD (HOME) ==================== */
        renderDashboard() {
            const totalQ = questionLoader.questions.length;
            const mastered = storage.state.masteredIds.size;
            const readinessPct = totalQ > 0 ? Math.round((mastered / totalQ) * 100) : 0;
            const accuracy = storage.state.totalAnswered > 0
                ? Math.round((storage.state.totalCorrect / storage.state.totalAnswered) * 100)
                : 0;
            const testsPassed = storage.state.testHistory.filter((t) => t.passed).length;
            const streak = storage.getEffectiveStreak();

            // Hero stats
            const setText = (id, val) => {
                const el = document.getElementById(id);
                if (el) el.textContent = val;
            };
            setText('hero-total-questions', totalQ);
            setText('stat-mastered', `${mastered}/${totalQ}`);
            setText('stat-accuracy', storage.state.totalAnswered > 0 ? `${accuracy}%` : '—');
            setText('stat-passed', testsPassed);
            setText('stat-streak', `${streak}d`);
            setText('readiness-percent', `${readinessPct}%`);

            // Readiness ring SVG stroke-dashoffset (r=52 => circumference ~326.73)
            const ring = document.getElementById('readiness-ring-progress');
            if (ring) {
                const circ = 2 * Math.PI * 52;
                ring.style.strokeDasharray = `${circ}`;
                ring.style.strokeDashoffset = `${circ * (1 - readinessPct / 100)}`;
            }

            // Recommended next step
            const recTitle = document.getElementById('recommended-title');
            const recDesc = document.getElementById('recommended-desc');
            const recBtn = document.getElementById('recommended-btn');
            if (recTitle && recDesc && recBtn) {
                if (storage.state.missedIds.size >= 3) {
                    recTitle.textContent = `Review ${storage.state.missedIds.size} Missed Questions`;
                    recDesc.textContent = 'Drilling weak spots is the fastest way to lock in a passing 15/20 score.';
                    recBtn.innerHTML = 'Drill Missed <i class="fa-solid fa-arrow-right"></i>';
                    recBtn.onclick = () => {
                        this.navigateTo('study', { category: 'all', filter: 'missed' });
                    };
                } else if (storage.state.testHistory.length === 0 && mastered >= 10) {
                    recTitle.textContent = 'Take Your First Official Simulation';
                    recDesc.textContent = '20 balanced questions, 45-minute timer, 75% to pass — just like IRCC.';
                    recBtn.innerHTML = 'Start Mock Exam <i class="fa-solid fa-arrow-right"></i>';
                    recBtn.onclick = () => {
                        this.navigateTo('test');
                        this.startOfficialSimulation();
                    };
                } else {
                    // Find lowest-mastery category
                    let weakest = null;
                    let weakestPct = 101;
                    for (const meta of STUDY_GUIDE_DATA.categories) {
                        const qs = questionLoader.getQuestionsByCategory(meta.id);
                        const m = qs.filter((q) => storage.state.masteredIds.has(q.id)).length;
                        const pct = qs.length ? (m / qs.length) * 100 : 100;
                        if (pct < weakestPct) {
                            weakestPct = pct;
                            weakest = meta;
                        }
                    }
                    if (weakest) {
                        recTitle.textContent = `Focus on ${weakest.name}`;
                        recDesc.textContent = `${Math.round(weakestPct)}% mastered · ${weakest.pages} in Discover Canada.`;
                        recBtn.innerHTML = `Study ${escapeHtml(weakest.shortName)} <i class="fa-solid fa-arrow-right"></i>`;
                        recBtn.onclick = () => {
                            this.navigateTo('study', { category: weakest.id, filter: 'all' });
                        };
                    }
                }
            }

            // 8 Category Mastery Cards
            const grid = document.getElementById('category-mastery-grid');
            if (grid) {
                grid.innerHTML = STUDY_GUIDE_DATA.categories.map((meta) => {
                    const qs = questionLoader.getQuestionsByCategory(meta.id);
                    const total = qs.length;
                    const mCount = qs.filter((q) => storage.state.masteredIds.has(q.id)).length;
                    const pct = total ? Math.round((mCount / total) * 100) : 0;
                    const catStat = storage.state.categoryStats[meta.id];
                    const accText = catStat && catStat.answered > 0
                        ? `${Math.round((catStat.correct / catStat.answered) * 100)}% quiz acc.`
                        : 'Not quizzed yet';
                    return `
                        <button type="button" class="category-card" data-nav="study" data-category="${escapeHtml(meta.id)}" data-filter="all">
                            <div class="category-card-top">
                                <span class="cat-icon"><i class="fa-solid ${escapeHtml(meta.icon)}"></i></span>
                                <span class="cat-pages">${escapeHtml(meta.pages)}</span>
                            </div>
                            <h3>${escapeHtml(meta.name)}</h3>
                            <p>${escapeHtml(meta.description)}</p>
                            <div class="mini-progress">
                                <div class="mini-progress-fill" style="width:${pct}%"></div>
                            </div>
                            <div class="category-card-meta">
                                <span>${mCount}/${total} mastered</span>
                                <span>${accText}</span>
                            </div>
                        </button>
                    `;
                }).join('');
            }

            this.renderDashboardProvinceCard();
        },

        renderDashboardProvinceCard() {
            const box = document.getElementById('my-province-summary');
            if (!box) return;
            const p = this.getProvinceMeta(storage.state.userProvince);
            box.innerHTML = `
                <div class="province-facts-grid">
                    <div><span class="fact-label">Capital</span><strong>${escapeHtml(p.capital)}</strong></div>
                    <div><span class="fact-label">Premier (2026)</span><strong>${escapeHtml(p.premier)}</strong></div>
                    <div><span class="fact-label">Region</span><strong>${escapeHtml(p.region)}</strong></div>
                    <div><span class="fact-label">Joined Canada</span><strong>${escapeHtml(p.joined)}</strong></div>
                </div>
                <p class="province-highlights">${escapeHtml(p.highlights)}</p>
            `;
        },

        /* ==================== STUDY MODE ==================== */
        bindStudyEvents() {
            document.getElementById('study-category').addEventListener('change', (e) => {
                this.study.category = e.target.value;
                this.refreshStudyDeck();
            });

            document.getElementById('study-search').addEventListener('input', (e) => {
                this.study.search = e.target.value.trim().toLowerCase();
                this.refreshStudyDeck();
            });

            document.getElementById('study-shuffle-btn').addEventListener('click', () => {
                if (this.study.deck.length <= 1) return;
                this.study.deck = shuffleArray(this.study.deck);
                this.study.index = 0;
                this.resetStudyCardState();
                this.renderStudyCard();
                this.showToast('Study deck shuffled!', 'info', 1500);
            });

            document.querySelectorAll('[data-diff-pill]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    this.study.difficulty = btn.getAttribute('data-diff-pill');
                    document.querySelectorAll('[data-diff-pill]').forEach((b) => b.classList.toggle('active', b === btn));
                    this.refreshStudyDeck();
                });
            });

            document.querySelectorAll('[data-filter-pill]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    this.study.filter = btn.getAttribute('data-filter-pill');
                    this.syncFilterPills();
                    this.refreshStudyDeck();
                });
            });

            document.querySelectorAll('[data-study-mode]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const mode = btn.getAttribute('data-study-mode');
                    this.study.mode = mode;
                    document.querySelectorAll('[data-study-mode]').forEach((b) => b.classList.toggle('active', b === btn));
                    this.stopSpeech();
                    this.resetStudyCardState();
                    this.renderStudyCard();
                });
            });

            // Flashcard interactions
            document.getElementById('flashcard-el').addEventListener('click', (e) => {
                if (e.target.closest('button')) return;
                this.flipStudyCard();
            });
            document.getElementById('btn-flip-card').addEventListener('click', () => this.flipStudyCard());
            document.getElementById('btn-study-prev').addEventListener('click', () => this.stepStudy(-1));
            document.getElementById('btn-study-next').addEventListener('click', () => this.stepStudy(1));

            document.getElementById('btn-mark-learning').addEventListener('click', () => {
                const q = this.study.deck[this.study.index];
                if (!q) return;
                storage.markLearning(q.id);
                this.showToast('Marked as Still Learning', 'warning', 1400);
                this.updateStudyProgressHeader();
                this.stepStudy(1);
            });

            document.getElementById('btn-mark-mastered').addEventListener('click', () => {
                const q = this.study.deck[this.study.index];
                if (!q) return;
                storage.markMastered(q.id);
                this.showToast('Marked as Mastered!', 'success', 1400);
                this.updateStudyProgressHeader();
                this.stepStudy(1);
            });

            document.getElementById('btn-study-bookmark').addEventListener('click', () => {
                const q = this.study.deck[this.study.index];
                if (!q) return;
                const added = storage.toggleBookmark(q.id);
                this.updateBookmarkButton();
                this.showToast(added ? 'Question bookmarked' : 'Bookmark removed', 'info', 1400);
            });

            document.getElementById('btn-study-speak').addEventListener('click', () => this.speakCurrentStudyCard());
        },

        syncFilterPills() {
            document.querySelectorAll('[data-filter-pill]').forEach((b) => {
                b.classList.toggle('active', b.getAttribute('data-filter-pill') === this.study.filter);
            });
        },

        refreshStudyDeck() {
            let pool = questionLoader.getQuestionsByCategory(this.study.category);
            if (this.study.difficulty !== 'all') {
                pool = pool.filter((q) => q.difficulty === this.study.difficulty);
            }
            if (this.study.filter === 'unseen') {
                pool = pool.filter((q) => !storage.state.masteredIds.has(q.id) && !storage.state.learningIds.has(q.id));
            } else if (this.study.filter === 'learning') {
                pool = pool.filter((q) => storage.state.learningIds.has(q.id));
            } else if (this.study.filter === 'missed') {
                pool = pool.filter((q) => storage.state.missedIds.has(q.id));
            } else if (this.study.filter === 'bookmarked') {
                pool = pool.filter((q) => storage.state.bookmarkedIds.has(q.id));
            }
            if (this.study.search) {
                const term = this.study.search;
                pool = pool.filter((q) =>
                    q.question.toLowerCase().includes(term) ||
                    q.correctAnswer.toLowerCase().includes(term) ||
                    (q.explanation || '').toLowerCase().includes(term)
                );
            }

            this.study.deck = [...pool];
            this.study.index = 0;
            this.resetStudyCardState();
            this.renderStudyCard();
        },

        resetStudyCardState() {
            this.study.isFlipped = false;
            this.study.quizAnswered = false;
            this.study.quizSelectedOption = null;
            const q = this.study.deck[this.study.index];
            if (q) {
                this.study.shuffledOptions = (q.options.length === 2 && q.options.includes('True'))
                    ? ['True', 'False']
                    : shuffleArray(q.options);
            } else {
                this.study.shuffledOptions = [];
            }
        },

        updateBookmarkButton() {
            const btn = document.getElementById('btn-study-bookmark');
            const q = this.study.deck[this.study.index];
            if (!btn || !q) return;
            const saved = storage.state.bookmarkedIds.has(q.id);
            btn.classList.toggle('bookmarked', saved);
            btn.innerHTML = `<i class="${saved ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i>`;
            btn.setAttribute('aria-label', saved ? 'Remove bookmark' : 'Bookmark question');
        },

        updateStudyProgressHeader() {
            const total = this.study.deck.length;
            const countEl = document.getElementById('study-counter');
            const fillEl = document.getElementById('study-progress-fill');
            const statusBadge = document.getElementById('study-card-status');
            if (total === 0) {
                if (countEl) countEl.textContent = '0 / 0';
                if (fillEl) fillEl.style.width = '0%';
                return;
            }
            const cur = this.study.index + 1;
            if (countEl) countEl.textContent = `${cur} / ${total}`;
            if (fillEl) fillEl.style.width = `${(cur / total) * 100}%`;

            const q = this.study.deck[this.study.index];
            if (statusBadge && q) {
                if (storage.state.masteredIds.has(q.id)) {
                    statusBadge.className = 'status-chip chip-mastered';
                    statusBadge.textContent = 'Mastered';
                } else if (storage.state.missedIds.has(q.id)) {
                    statusBadge.className = 'status-chip chip-missed';
                    statusBadge.textContent = 'Missed';
                } else if (storage.state.learningIds.has(q.id)) {
                    statusBadge.className = 'status-chip chip-learning';
                    statusBadge.textContent = 'Learning';
                } else {
                    statusBadge.className = 'status-chip chip-new';
                    statusBadge.textContent = 'New';
                }
            }
        },

        renderStudyCard() {
            const emptyState = document.getElementById('study-empty-state');
            const stage = document.getElementById('study-stage');
            const flashWrap = document.getElementById('flashcard-view');
            const quizWrap = document.getElementById('quiz-view');

            this.updateStudyProgressHeader();

            if (this.study.deck.length === 0) {
                emptyState.classList.remove('hidden');
                stage.classList.add('hidden');
                return;
            }

            emptyState.classList.add('hidden');
            stage.classList.remove('hidden');

            const q = this.study.deck[this.study.index];
            const catMeta = this.getCategoryMeta(q.category);

            // Common card meta
            document.getElementById('study-meta-category').innerHTML = `<i class="fa-solid ${escapeHtml(catMeta.icon)}"></i> ${escapeHtml(catMeta.name)}`;
            const diffEl = document.getElementById('study-meta-difficulty');
            diffEl.className = `diff-chip diff-${escapeHtml(q.difficulty)}`;
            diffEl.textContent = q.difficulty.charAt(0).toUpperCase() + q.difficulty.slice(1);
            this.updateBookmarkButton();

            // Nav button states
            document.getElementById('btn-study-prev').disabled = this.study.index === 0;
            document.getElementById('btn-study-next').disabled = this.study.index >= this.study.deck.length - 1;

            if (this.study.mode === 'flashcard') {
                flashWrap.classList.remove('hidden');
                quizWrap.classList.add('hidden');

                document.getElementById('fc-question').textContent = q.question;
                document.getElementById('fc-answer').textContent = q.correctAnswer;
                document.getElementById('fc-explanation').textContent = q.explanation || '';
                document.getElementById('fc-reference').textContent = q.reference ? `Source: ${q.reference}` : '';

                const cardEl = document.getElementById('flashcard-el');
                cardEl.classList.toggle('flipped', this.study.isFlipped);
                document.getElementById('btn-flip-card').innerHTML = this.study.isFlipped
                    ? '<i class="fa-solid fa-rotate-left"></i> Show Question'
                    : '<i class="fa-solid fa-eye"></i> Show Answer';
            } else {
                flashWrap.classList.add('hidden');
                quizWrap.classList.remove('hidden');

                document.getElementById('qz-question').textContent = q.question;
                const optsContainer = document.getElementById('qz-options');
                optsContainer.innerHTML = '';

                this.study.shuffledOptions.forEach((optText, i) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'quiz-option';
                    const keyLabel = String.fromCharCode(65 + i);
                    btn.innerHTML = `<span class="opt-key">${keyLabel}</span><span class="opt-text">${escapeHtml(optText)}</span>`;

                    if (this.study.quizAnswered) {
                        btn.disabled = true;
                        if (optText === q.correctAnswer) {
                            btn.classList.add('correct');
                        } else if (optText === this.study.quizSelectedOption) {
                            btn.classList.add('incorrect');
                        }
                    } else {
                        btn.addEventListener('click', () => this.answerStudyQuiz(optText));
                    }
                    optsContainer.appendChild(btn);
                });

                const fb = document.getElementById('qz-feedback');
                if (this.study.quizAnswered) {
                    const isRight = this.study.quizSelectedOption === q.correctAnswer;
                    fb.className = `quiz-feedback ${isRight ? 'fb-correct' : 'fb-incorrect'}`;
                    fb.innerHTML = `
                        <div class="fb-heading">
                            <i class="fa-solid ${isRight ? 'fa-circle-check' : 'fa-circle-xmark'}"></i>
                            ${isRight ? 'Correct!' : `Not quite — Answer: ${escapeHtml(q.correctAnswer)}`}
                        </div>
                        <p>${escapeHtml(q.explanation || '')}</p>
                        ${q.reference ? `<div class="fb-source">Source: ${escapeHtml(q.reference)}</div>` : ''}
                    `;
                    fb.classList.remove('hidden');
                } else {
                    fb.classList.add('hidden');
                }
            }
        },

        flipStudyCard() {
            if (this.study.mode !== 'flashcard' || this.study.deck.length === 0) return;
            this.study.isFlipped = !this.study.isFlipped;
            const cardEl = document.getElementById('flashcard-el');
            cardEl.classList.toggle('flipped', this.study.isFlipped);
            document.getElementById('btn-flip-card').innerHTML = this.study.isFlipped
                ? '<i class="fa-solid fa-rotate-left"></i> Show Question'
                : '<i class="fa-solid fa-eye"></i> Show Answer';
        },

        answerStudyQuiz(selectedText) {
            if (this.study.quizAnswered) return;
            const q = this.study.deck[this.study.index];
            if (!q) return;
            const isCorrect = selectedText === q.correctAnswer;
            this.study.quizAnswered = true;
            this.study.quizSelectedOption = selectedText;
            storage.recordAnswer(q, isCorrect);
            this.updateStudyProgressHeader();
            this.renderStudyCard();
        },

        stepStudy(delta) {
            const next = this.study.index + delta;
            if (next < 0 || next >= this.study.deck.length) return;
            this.stopSpeech();
            this.study.index = next;
            this.resetStudyCardState();
            this.renderStudyCard();
        },

        /* ==================== PRACTICE TEST SIMULATOR ==================== */
        bindTestEvents() {
            document.getElementById('btn-start-official').addEventListener('click', () => this.startOfficialSimulation());
            document.getElementById('btn-start-sprint').addEventListener('click', () => this.startQuickSprint());
            document.getElementById('btn-start-missed').addEventListener('click', () => this.startMissedDrill());
            document.getElementById('btn-start-custom').addEventListener('click', () => this.startCustomTest());

            document.getElementById('btn-test-prev').addEventListener('click', () => this.goToTestQuestion(this.test.currentIndex - 1));
            document.getElementById('btn-test-next').addEventListener('click', () => this.goToTestQuestion(this.test.currentIndex + 1));
            document.getElementById('btn-test-flag').addEventListener('click', () => this.toggleFlagCurrent());
            document.getElementById('btn-test-submit').addEventListener('click', () => this.requestSubmitTest());
            document.getElementById('btn-test-quit').addEventListener('click', async () => {
                const ok = await this.openConfirmModal({
                    title: 'Exit Practice Test?',
                    message: 'Your current answers will not be scored or saved.',
                    confirmLabel: 'Exit Test',
                    cancelLabel: 'Continue Test',
                    danger: true
                });
                if (ok) {
                    this.abortTestTimer();
                    this.test.isActive = false;
                    this.showTestHub();
                }
            });

            document.getElementById('btn-results-retake').addEventListener('click', () => this.startOfficialSimulation());
            document.getElementById('btn-results-hub').addEventListener('click', () => {
                this.test.lastResult = null;
                this.showTestHub();
            });
            document.getElementById('btn-results-drill-missed').addEventListener('click', () => this.startMissedDrill());

            document.querySelectorAll('[data-review-filter]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    this.test.reviewFilter = btn.getAttribute('data-review-filter');
                    document.querySelectorAll('[data-review-filter]').forEach((b) => b.classList.toggle('active', b === btn));
                    this.renderResultsReviewList();
                });
            });
        },

        updateMissedDrillMeta() {
            const count = storage.state.missedIds.size;
            const metaEl = document.getElementById('missed-drill-count');
            const btn = document.getElementById('btn-start-missed');
            if (metaEl) {
                metaEl.textContent = count > 0
                    ? `${count} missed question${count === 1 ? '' : 's'} ready`
                    : 'No missed questions yet';
            }
            if (btn) {
                btn.disabled = count === 0;
            }
        },

        showTestHub() {
            document.getElementById('test-hub').classList.remove('hidden');
            document.getElementById('test-active').classList.add('hidden');
            document.getElementById('test-results').classList.add('hidden');
            this.updateMissedDrillMeta();
            this.renderRecentHistory();
        },

        startOfficialSimulation() {
            const questions = questionLoader.getOfficialSimulationQuestions(20);
            this.beginTest(questions, 45, 'Official IRCC Simulation');
        },

        startQuickSprint() {
            const questions = questionLoader.getRandomQuestions(10, 'all', 'all');
            this.beginTest(questions, 15, 'Quick Sprint (10Q)');
        },

        startMissedDrill() {
            const ids = Array.from(storage.state.missedIds);
            const questions = questionLoader.getQuestionsByIds(ids).slice(0, 25);
            if (questions.length === 0) {
                this.showToast('You have no missed questions right now — great job!', 'success');
                return;
            }
            this.beginTest(questions, Math.max(10, questions.length * 2), 'Missed Questions Drill');
        },

        startCustomTest() {
            const count = parseInt(document.getElementById('custom-count').value, 10) || 20;
            const category = document.getElementById('custom-category').value || 'all';
            const difficulty = document.getElementById('custom-difficulty').value || 'all';
            const minutes = parseInt(document.getElementById('custom-time').value, 10);

            const questions = questionLoader.getRandomQuestions(count, category, difficulty);
            if (questions.length === 0) {
                this.showToast('No questions match those custom filters.', 'warning');
                return;
            }
            const label = category === 'all'
                ? `Custom Test (${questions.length}Q)`
                : `${this.getCategoryMeta(category).shortName} Test (${questions.length}Q)`;
            this.beginTest(questions, minutes, label);
        },

        beginTest(questions, timeLimitMinutes, modeLabel) {
            this.abortTestTimer();
            this.test.isActive = true;
            this.test.modeLabel = modeLabel;
            this.test.questions = questions;
            this.test.optionsByQuestion = questions.map((q) => (
                q.options.length === 2 && q.options.includes('True')
                    ? ['True', 'False']
                    : shuffleArray(q.options)
            ));
            this.test.answers = new Array(questions.length).fill(null);
            this.test.flagged = new Set();
            this.test.currentIndex = 0;
            this.test.timeLimitSeconds = timeLimitMinutes > 0 ? timeLimitMinutes * 60 : 0;
            this.test.remainingSeconds = this.test.timeLimitSeconds;
            this.test.startedAt = Date.now();
            this.test.warned5Min = false;
            this.test.lastResult = null;

            document.getElementById('test-hub').classList.add('hidden');
            document.getElementById('test-results').classList.add('hidden');
            document.getElementById('test-active').classList.remove('hidden');
            document.getElementById('test-mode-badge').textContent = modeLabel;

            this.renderTestTimer();
            if (this.test.timeLimitSeconds > 0) {
                this.test.timerInterval = setInterval(() => {
                    this.test.remainingSeconds -= 1;
                    this.renderTestTimer();
                    if (this.test.remainingSeconds === 300 && !this.test.warned5Min) {
                        this.test.warned5Min = true;
                        this.showToast('5 minutes remaining!', 'warning', 4000);
                    }
                    if (this.test.remainingSeconds <= 0) {
                        this.showToast('Time is up! Submitting your test.', 'warning', 3500);
                        this.finalizeTest();
                    }
                }, 1000);
            }

            this.renderTestQuestion();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        },

        abortTestTimer() {
            if (this.test.timerInterval) {
                clearInterval(this.test.timerInterval);
                this.test.timerInterval = null;
            }
        },

        renderTestTimer() {
            const pill = document.getElementById('test-timer-pill');
            const txt = document.getElementById('test-timer-text');
            if (!pill || !txt) return;
            if (this.test.timeLimitSeconds === 0) {
                txt.textContent = 'Untimed';
                pill.className = 'timer-pill';
                return;
            }
            txt.textContent = formatDuration(this.test.remainingSeconds);
            pill.classList.toggle('timer-warn', this.test.remainingSeconds <= 300 && this.test.remainingSeconds > 60);
            pill.classList.toggle('timer-danger', this.test.remainingSeconds <= 60);
        },

        renderTestNavigator() {
            const nav = document.getElementById('test-navigator');
            if (!nav) return;
            nav.innerHTML = this.test.questions.map((_, idx) => {
                const classes = ['nav-pill'];
                if (idx === this.test.currentIndex) classes.push('current');
                if (this.test.answers[idx] !== null) classes.push('answered');
                if (this.test.flagged.has(idx)) classes.push('flagged');
                return `<button type="button" class="${classes.join(' ')}" data-jump="${idx}" aria-label="Go to question ${idx + 1}">${idx + 1}</button>`;
            }).join('');

            nav.querySelectorAll('[data-jump]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    this.goToTestQuestion(parseInt(btn.getAttribute('data-jump'), 10));
                });
            });
        },

        renderTestQuestion() {
            const idx = this.test.currentIndex;
            const total = this.test.questions.length;
            const q = this.test.questions[idx];
            const options = this.test.optionsByQuestion[idx];
            const selected = this.test.answers[idx];
            const answeredCount = this.test.answers.filter((a) => a !== null).length;

            document.getElementById('test-progress-text').textContent = `Question ${idx + 1} of ${total}`;
            document.getElementById('test-answered-count').textContent = `${answeredCount}/${total} answered`;
            document.getElementById('test-progress-fill').style.width = `${((idx + 1) / total) * 100}%`;

            const catMeta = this.getCategoryMeta(q.category);
            document.getElementById('test-q-category').innerHTML = `<i class="fa-solid ${escapeHtml(catMeta.icon)}"></i> ${escapeHtml(catMeta.name)}`;
            document.getElementById('test-q-text').textContent = q.question;

            const flagBtn = document.getElementById('btn-test-flag');
            const isFlagged = this.test.flagged.has(idx);
            flagBtn.classList.toggle('active', isFlagged);
            flagBtn.innerHTML = `<i class="${isFlagged ? 'fa-solid' : 'fa-regular'} fa-flag"></i> ${isFlagged ? 'Flagged' : 'Flag'}`;

            const optsContainer = document.getElementById('test-options');
            optsContainer.innerHTML = '';
            options.forEach((optText, i) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `quiz-option${selected === optText ? ' selected' : ''}`;
                btn.innerHTML = `<span class="opt-key">${String.fromCharCode(65 + i)}</span><span class="opt-text">${escapeHtml(optText)}</span>`;
                btn.addEventListener('click', () => {
                    this.test.answers[idx] = optText;
                    this.renderTestQuestion();
                });
                optsContainer.appendChild(btn);
            });

            document.getElementById('btn-test-prev').disabled = idx === 0;
            const nextBtn = document.getElementById('btn-test-next');
            nextBtn.disabled = idx === total - 1;
            this.renderTestNavigator();
        },

        goToTestQuestion(index) {
            if (index < 0 || index >= this.test.questions.length) return;
            this.test.currentIndex = index;
            this.renderTestQuestion();
        },

        toggleFlagCurrent() {
            const idx = this.test.currentIndex;
            if (this.test.flagged.has(idx)) {
                this.test.flagged.delete(idx);
            } else {
                this.test.flagged.add(idx);
            }
            this.renderTestQuestion();
        },

        async requestSubmitTest() {
            const unanswered = this.test.answers.filter((a) => a === null).length;
            const flagged = this.test.flagged.size;
            if (unanswered > 0 || flagged > 0) {
                const parts = [];
                if (unanswered > 0) parts.push(`${unanswered} unanswered question${unanswered === 1 ? '' : 's'}`);
                if (flagged > 0) parts.push(`${flagged} flagged question${flagged === 1 ? '' : 's'}`);
                const ok = await this.openConfirmModal({
                    title: 'Submit Test Now?',
                    message: `You still have ${parts.join(' and ')}. Submit anyway?`,
                    confirmLabel: 'Submit Test',
                    cancelLabel: 'Keep Reviewing',
                    danger: false
                });
                if (!ok) return;
            }
            this.finalizeTest();
        },

        finalizeTest() {
            this.abortTestTimer();
            this.test.isActive = false;

            const durationSec = Math.max(1, Math.round((Date.now() - this.test.startedAt) / 1000));
            const total = this.test.questions.length;
            const passThreshold = Math.ceil(total * 0.75);
            let correctCount = 0;
            const categoryBreakdown = {};
            const items = [];

            this.test.questions.forEach((q, idx) => {
                const userAnswer = this.test.answers[idx];
                const isCorrect = userAnswer === q.correctAnswer;
                if (isCorrect) correctCount += 1;

                if (!categoryBreakdown[q.category]) {
                    categoryBreakdown[q.category] = { correct: 0, total: 0 };
                }
                categoryBreakdown[q.category].total += 1;
                if (isCorrect) categoryBreakdown[q.category].correct += 1;

                storage.recordAnswer(q, isCorrect);
                items.push({
                    index: idx + 1,
                    question: q,
                    userAnswer,
                    isCorrect,
                    flagged: this.test.flagged.has(idx)
                });
            });

            const percentage = Math.round((correctCount / total) * 100);
            const passed = correctCount >= passThreshold;

            const resultObj = {
                id: `t-${Date.now()}`,
                date: new Date().toISOString(),
                mode: this.test.modeLabel,
                correct: correctCount,
                total,
                percentage,
                passThreshold,
                passed,
                durationSec,
                categoryBreakdown,
                items
            };

            storage.recordTestResult({
                id: resultObj.id,
                date: resultObj.date,
                mode: resultObj.mode,
                score: correctCount,
                total,
                percentage,
                passed,
                durationSec
            });

            this.test.lastResult = resultObj;
            this.test.reviewFilter = 'all';
            document.querySelectorAll('[data-review-filter]').forEach((b) => {
                b.classList.toggle('active', b.getAttribute('data-review-filter') === 'all');
            });

            this.renderTestResults(resultObj);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        },

        renderTestResults(res) {
            document.getElementById('test-hub').classList.add('hidden');
            document.getElementById('test-active').classList.add('hidden');
            document.getElementById('test-results').classList.remove('hidden');

            const hero = document.getElementById('results-hero');
            hero.className = `results-hero ${res.passed ? 'res-pass' : 'res-fail'}`;
            document.getElementById('results-status-badge').textContent = res.passed ? 'PASSED' : 'NOT YET — KEEP GOING';
            document.getElementById('results-headline').textContent = res.passed
                ? `Great job! ${res.correct} / ${res.total} (${res.percentage}%)`
                : `Score: ${res.correct} / ${res.total} (${res.percentage}%)`;
            document.getElementById('results-subtext').textContent = `${res.mode} · Pass mark: ${res.passThreshold}/${res.total} (75%) · Time: ${formatDuration(res.durationSec)}`;

            const ring = document.getElementById('results-ring-progress');
            if (ring) {
                const circ = 2 * Math.PI * 52;
                ring.style.strokeDasharray = `${circ}`;
                ring.style.strokeDashoffset = `${circ * (1 - res.percentage / 100)}`;
            }
            document.getElementById('results-ring-pct').textContent = `${res.percentage}%`;

            const drillBtn = document.getElementById('btn-results-drill-missed');
            const missedNow = storage.state.missedIds.size;
            drillBtn.classList.toggle('hidden', missedNow === 0);
            drillBtn.textContent = `Drill Missed (${missedNow})`;

            // Category breakdown bars
            const breakdownEl = document.getElementById('results-breakdown');
            breakdownEl.innerHTML = Object.entries(res.categoryBreakdown).map(([catId, data]) => {
                const meta = this.getCategoryMeta(catId);
                const pct = Math.round((data.correct / data.total) * 100);
                const barClass = pct >= 75 ? 'bar-good' : (pct >= 50 ? 'bar-mid' : 'bar-low');
                return `
                    <div class="breakdown-row">
                        <div class="breakdown-label">
                            <span><i class="fa-solid ${escapeHtml(meta.icon)}"></i> ${escapeHtml(meta.name)}</span>
                            <strong>${data.correct}/${data.total} (${pct}%)</strong>
                        </div>
                        <div class="mini-progress">
                            <div class="mini-progress-fill ${barClass}" style="width:${pct}%"></div>
                        </div>
                    </div>
                `;
            }).join('');

            this.renderResultsReviewList();
            this.renderRecentHistory();
        },

        renderResultsReviewList() {
            const list = document.getElementById('results-review-list');
            const res = this.test.lastResult;
            if (!list || !res) return;

            let filtered = res.items;
            if (this.test.reviewFilter === 'incorrect') {
                filtered = res.items.filter((i) => !i.isCorrect);
            } else if (this.test.reviewFilter === 'flagged') {
                filtered = res.items.filter((i) => i.flagged);
            }

            if (filtered.length === 0) {
                list.innerHTML = '<div class="empty-card"><p>No questions match this filter.</p></div>';
                return;
            }

            list.innerHTML = filtered.map((item) => {
                const saved = storage.state.bookmarkedIds.has(item.question.id);
                return `
                    <article class="review-card ${item.isCorrect ? 'rev-correct' : 'rev-incorrect'}">
                        <div class="review-head">
                            <span class="review-num">Q${item.index} · ${escapeHtml(this.getCategoryMeta(item.question.category).shortName)}</span>
                            <div class="review-badges">
                                ${item.flagged ? '<span class="mini-badge badge-flag"><i class="fa-solid fa-flag"></i> Flagged</span>' : ''}
                                <span class="mini-badge ${item.isCorrect ? 'badge-pass' : 'badge-fail'}">${item.isCorrect ? 'Correct' : 'Incorrect'}</span>
                                <button type="button" class="icon-btn ${saved ? 'bookmarked' : ''}" data-rev-bookmark="${escapeHtml(item.question.id)}" aria-label="Bookmark">
                                    <i class="${saved ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i>
                                </button>
                            </div>
                        </div>
                        <p class="review-question">${escapeHtml(item.question.question)}</p>
                        <p class="review-answer"><strong>Your answer:</strong> ${escapeHtml(item.userAnswer ?? 'Not answered')}</p>
                        ${!item.isCorrect ? `<p class="review-answer correct-text"><strong>Correct answer:</strong> ${escapeHtml(item.question.correctAnswer)}</p>` : ''}
                        ${item.question.explanation ? `<p class="review-expl">${escapeHtml(item.question.explanation)}</p>` : ''}
                        ${item.question.reference ? `<p class="review-ref">Source: ${escapeHtml(item.question.reference)}</p>` : ''}
                    </article>
                `;
            }).join('');

            list.querySelectorAll('[data-rev-bookmark]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const id = btn.getAttribute('data-rev-bookmark');
                    const added = storage.toggleBookmark(id);
                    btn.classList.toggle('bookmarked', added);
                    btn.innerHTML = `<i class="${added ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i>`;
                    this.showToast(added ? 'Question bookmarked' : 'Bookmark removed', 'info', 1400);
                });
            });
        },

        renderRecentHistory() {
            const box = document.getElementById('recent-history-list');
            if (!box) return;
            const history = storage.state.testHistory;
            if (!history.length) {
                box.innerHTML = '<p class="muted">No practice tests completed yet. Start an Official IRCC Simulation above!</p>';
                return;
            }
            box.innerHTML = history.slice(0, 8).map((h) => `
                <div class="history-row">
                    <div>
                        <strong>${escapeHtml(h.mode)}</strong>
                        <span class="history-date">${formatShortDate(h.date)} · ${formatDuration(h.durationSec || 0)}</span>
                    </div>
                    <div class="history-score">
                        <span>${h.score}/${h.total} (${h.percentage}%)</span>
                        <span class="mini-badge ${h.passed ? 'badge-pass' : 'badge-fail'}">${h.passed ? 'PASS' : 'RETRY'}</span>
                    </div>
                </div>
            `).join('');
        },

        /* ==================== STUDY GUIDE (2026) ==================== */
        bindGuideEvents() {
            document.querySelectorAll('[data-guide-tab-btn]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const tab = btn.getAttribute('data-guide-tab-btn');
                    this.currentGuideTab = tab;
                    this.renderGuideTab(tab);
                });
            });
        },

        renderGuideTab(tab) {
            document.querySelectorAll('[data-guide-tab-btn]').forEach((btn) => {
                btn.classList.toggle('active', btn.getAttribute('data-guide-tab-btn') === tab);
            });

            const container = document.getElementById('guide-tab-content');
            if (!container) return;

            if (tab === 'leaders') {
                container.innerHTML = `
                    <div class="guide-section-intro">
                        <h3>Current Federal Leadership &amp; Parliament Snapshot</h3>
                        <p>Verified as of <strong>${escapeHtml(STUDY_GUIDE_DATA.lastVerified)}</strong>. Remember: official IRCC test questions may ask about current leaders as well as timeless rules in <em>Discover Canada</em>.</p>
                    </div>
                    <div class="leaders-grid">
                        ${STUDY_GUIDE_DATA.federalLeaders2026.map((l) => `
                            <div class="leader-card">
                                <span class="cat-icon"><i class="fa-solid ${escapeHtml(l.icon)}"></i></span>
                                <div>
                                    <div class="fact-label">${escapeHtml(l.role)}</div>
                                    <h4>${escapeHtml(l.name)}</h4>
                                    <p>${escapeHtml(l.detail)}</p>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                    <div class="snapshot-grid">
                        ${STUDY_GUIDE_DATA.parliamentSnapshot.map((s) => `
                            <div class="snapshot-card">
                                <div class="snapshot-val">${escapeHtml(s.value)}</div>
                                <div class="snapshot-label">${escapeHtml(s.label)}</div>
                                <p>${escapeHtml(s.note)}</p>
                            </div>
                        `).join('')}
                    </div>
                    <div class="note-callout">
                        <i class="fa-solid fa-circle-info"></i>
                        <div>
                            <strong>Updated vs. 2012 Printed Guide:</strong> <em>Discover Canada</em> remains IRCC's official study text, so keep both in mind — e.g., NAFTA was replaced by <strong>CUSMA/USMCA</strong> (2020), G8 is now <strong>G7</strong>, House seats grew from 308 → 338 → <strong>343</strong> (2025), and Canada's population is <strong>~41.8M</strong> in 2026.
                        </div>
                    </div>
                `;
            } else if (tab === 'provinces') {
                const selected = this.getProvinceMeta(storage.state.userProvince);
                container.innerHTML = `
                    <div class="guide-section-intro row-between">
                        <div>
                            <h3>All 13 Provinces &amp; Territories (2026 Premiers)</h3>
                            <p>Highlight your home province/territory to quickly memorize your capital and Premier.</p>
                        </div>
                        <div class="inline-select">
                            <label for="guide-province-select">My Province:</label>
                            <select id="guide-province-select" data-province-select></select>
                        </div>
                    </div>
                    <div class="table-wrap">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>Jurisdiction</th>
                                    <th>Capital</th>
                                    <th>Premier (2026)</th>
                                    <th>Region</th>
                                    <th>Joined</th>
                                    <th>Key Exam Highlights</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${STUDY_GUIDE_DATA.provincesAndTerritories.map((p) => `
                                    <tr class="${p.code === selected.code ? 'row-highlight' : ''}">
                                        <td><strong>${escapeHtml(p.name)}</strong><br><span class="table-sub">${escapeHtml(p.type)}</span></td>
                                        <td>${escapeHtml(p.capital)}</td>
                                        <td>${escapeHtml(p.premier)}<br><span class="table-sub">${escapeHtml(p.party)}</span></td>
                                        <td>${escapeHtml(p.region)}</td>
                                        <td>${escapeHtml(p.joined)}</td>
                                        <td class="table-highlights">${escapeHtml(p.highlights)}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                `;
                this.populateProvinceSelects();
            } else if (tab === 'oath') {
                container.innerHTML = `
                    <div class="guide-section-intro">
                        <h3>Oath of Citizenship &amp; Official Anthems</h3>
                        <p>Includes the updated <strong>King Charles III</strong> Oath recognizing First Nations, Inuit, and Métis rights (2021) and the 2018 <em>O Canada</em> lyric update.</p>
                    </div>
                    <div class="two-col-grid">
                        <div class="prose-card">
                            <div class="badge-row"><span class="pill-tag">English</span><h4>Oath of Citizenship</h4></div>
                            <pre class="lyric-block">${escapeHtml(STUDY_GUIDE_DATA.oath.en)}</pre>
                        </div>
                        <div class="prose-card">
                            <div class="badge-row"><span class="pill-tag">Français</span><h4>Serment de citoyenneté</h4></div>
                            <pre class="lyric-block">${escapeHtml(STUDY_GUIDE_DATA.oath.fr)}</pre>
                        </div>
                    </div>
                    <div class="three-col-grid">
                        <div class="prose-card">
                            <div class="badge-row"><span class="pill-tag">English · 2018 Update</span><h4>O Canada</h4></div>
                            <pre class="lyric-block">${STUDY_GUIDE_DATA.anthems.oCanadaEn.map((line) => escapeHtml(line)).join('\n')}</pre>
                        </div>
                        <div class="prose-card">
                            <div class="badge-row"><span class="pill-tag">Français</span><h4>Ô Canada</h4></div>
                            <pre class="lyric-block">${STUDY_GUIDE_DATA.anthems.oCanadaFr.map((line) => escapeHtml(line)).join('\n')}</pre>
                        </div>
                        <div class="prose-card">
                            <div class="badge-row"><span class="pill-tag">Royal Anthem</span><h4>God Save the King</h4></div>
                            <pre class="lyric-block">${STUDY_GUIDE_DATA.anthems.royalAnthem.map((line) => escapeHtml(line)).join('\n')}</pre>
                        </div>
                    </div>
                `;
            } else if (tab === 'government') {
                container.innerHTML = `
                    <div class="guide-section-intro">
                        <h3>Division of Powers &amp; How a Bill Becomes Law</h3>
                        <p>Memorize which level of government handles each responsibility — especially shared powers (<strong>agriculture &amp; immigration</strong>).</p>
                    </div>
                    <div class="powers-grid">
                        ${STUDY_GUIDE_DATA.divisionOfPowers.map((lvl) => `
                            <div class="prose-card">
                                <span class="pill-tag">${escapeHtml(lvl.level)}</span>
                                <h4>${escapeHtml(lvl.leader)}</h4>
                                <ul class="clean-list">
                                    ${lvl.items.map((it) => `<li><i class="fa-solid fa-check"></i> ${escapeHtml(it)}</li>`).join('')}
                                </ul>
                            </div>
                        `).join('')}
                    </div>
                    <div class="guide-section-intro" style="margin-top:2rem;">
                        <h3>7 Steps: How a Bill Becomes Federal Law</h3>
                    </div>
                    <div class="bill-steps">
                        ${STUDY_GUIDE_DATA.billSteps.map((s) => `
                            <div class="bill-step">
                                <div class="step-num">${s.step}</div>
                                <div>
                                    <h4>${escapeHtml(s.title)}</h4>
                                    <p>${escapeHtml(s.desc)}</p>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `;
            } else if (tab === 'timeline') {
                container.innerHTML = `
                    <div class="guide-section-intro">
                        <h3>Key Canadian History Dates (1215–2026)</h3>
                        <p>Essential milestone years commonly tested on the citizenship exam.</p>
                    </div>
                    <div class="timeline-list">
                        ${STUDY_GUIDE_DATA.timeline.map((ev) => `
                            <div class="timeline-item">
                                <div class="timeline-year">${escapeHtml(ev.year)}</div>
                                <div class="timeline-body">
                                    <h4>${escapeHtml(ev.title)}</h4>
                                    <p>${escapeHtml(ev.desc)}</p>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `;
            } else if (tab === 'rules') {
                const f = STUDY_GUIDE_DATA.examFacts;
                container.innerHTML = `
                    <div class="guide-section-intro">
                        <h3>Official IRCC Test Rules &amp; Checklist</h3>
                        <p>Know the exact format before you open your IRCC online test invitation.</p>
                    </div>
                    <div class="snapshot-grid">
                        <div class="snapshot-card"><div class="snapshot-val">${f.questionsCount}</div><div class="snapshot-label">Questions</div><p>${escapeHtml(f.formats)}</p></div>
                        <div class="snapshot-card"><div class="snapshot-val">${f.passingScore}/${f.questionsCount}</div><div class="snapshot-label">Pass Mark (${f.passingPercent}%)</div><p>Required to pass the test</p></div>
                        <div class="snapshot-card"><div class="snapshot-val">${f.timeLimitMinutes} min</div><div class="snapshot-label">Time Limit</div><p>Cannot pause once started</p></div>
                        <div class="snapshot-card"><div class="snapshot-val">${f.ageRange}</div><div class="snapshot-label">Age Requirement</div><p>Applicants 55+ are exempt</p></div>
                    </div>
                    <div class="prose-card" style="margin-top:1.25rem;">
                        <h4><i class="fa-solid fa-clipboard-check"></i> Online Test Day Checklist</h4>
                        <ul class="clean-list">
                            <li><i class="fa-solid fa-check"></i> Use a reliable device with a working webcam (IRCC takes periodic verification photos).</li>
                            <li><i class="fa-solid fa-check"></i> Have the same government-issued ID / PR card you used on your application ready.</li>
                            <li><i class="fa-solid fa-check"></i> You have a <strong>${f.testWindowDays}-day window</strong> from your invitation date and up to <strong>${f.maxAttempts} attempts</strong> if needed.</li>
                            <li><i class="fa-solid fa-check"></i> Close other browser tabs and take the test alone in a quiet, well-lit room.</li>
                            <li><i class="fa-solid fa-check"></i> Available in <strong>${escapeHtml(f.languages)}</strong>.</li>
                        </ul>
                    </div>
                `;
            }
        },

        /* ==================== RESOURCES & SETTINGS ==================== */
        renderResources() {
            const grid = document.getElementById('resources-grid');
            if (!grid) return;
            grid.innerHTML = STUDY_GUIDE_DATA.resources.map((r) => `
                <a class="resource-card" href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">
                    <div class="resource-card-top">
                        <span class="cat-icon"><i class="fa-solid ${escapeHtml(r.icon)}"></i></span>
                        <span class="pill-tag">${escapeHtml(r.badge)}</span>
                    </div>
                    <h3>${escapeHtml(r.title)}</h3>
                    <p>${escapeHtml(r.desc)}</p>
                    <span class="resource-cta">Visit official site <i class="fa-solid fa-arrow-up-right-from-square"></i></span>
                </a>
            `).join('');
        },

        bindSettingsEvents() {
            const exportBtn = document.getElementById('btn-export-progress');
            if (exportBtn) {
                exportBtn.addEventListener('click', () => {
                    const blob = new Blob([storage.exportData()], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `canada-citizenship-progress-${new Date().toISOString().slice(0, 10)}.json`;
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    URL.revokeObjectURL(url);
                    this.showToast('Progress backup downloaded!', 'success');
                });
            }

            const importInput = document.getElementById('import-progress-file');
            if (importInput) {
                importInput.addEventListener('change', (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                        try {
                            storage.importData(String(reader.result));
                            this.applyTheme(storage.state.theme);
                            this.populateProvinceSelects();
                            this.renderDashboard();
                            this.refreshStudyDeck();
                            this.updateMissedDrillMeta();
                            this.renderRecentHistory();
                            this.showToast('Progress backup restored!', 'success');
                        } catch {
                            this.showToast('Could not import file — invalid backup JSON.', 'error');
                        }
                        importInput.value = '';
                    };
                    reader.readAsText(file);
                });
            }

            const resetBtn = document.getElementById('btn-reset-progress');
            if (resetBtn) {
                resetBtn.addEventListener('click', async () => {
                    const ok = await this.openConfirmModal({
                        title: 'Reset All Study Progress?',
                        message: 'This clears all mastered cards, bookmarks, missed questions, and practice test history on this device.',
                        confirmLabel: 'Reset Everything',
                        cancelLabel: 'Cancel',
                        danger: true
                    });
                    if (!ok) return;
                    storage.resetProgress();
                    this.renderDashboard();
                    this.refreshStudyDeck();
                    this.updateMissedDrillMeta();
                    this.renderRecentHistory();
                    this.showToast('All study progress has been reset.', 'info');
                });
            }
        },

        /* ==================== KEYBOARD SHORTCUTS ==================== */
        bindKeyboardShortcuts() {
            document.addEventListener('keydown', (e) => {
                // Close confirm modal on Escape
                if (e.key === 'Escape' && this.modalResolver) {
                    this.modalResolver(false);
                    return;
                }
                if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;

                if (this.currentPage === 'study' && this.study.deck.length > 0) {
                    if (e.key === ' ' && this.study.mode === 'flashcard') {
                        e.preventDefault();
                        this.flipStudyCard();
                    } else if (e.key === 'ArrowRight') {
                        e.preventDefault();
                        this.stepStudy(1);
                    } else if (e.key === 'ArrowLeft') {
                        e.preventDefault();
                        this.stepStudy(-1);
                    } else if (e.key.toLowerCase() === 'b') {
                        document.getElementById('btn-study-bookmark').click();
                    } else if (e.key.toLowerCase() === 'k' && this.study.mode === 'flashcard' && this.study.isFlipped) {
                        document.getElementById('btn-mark-mastered').click();
                    } else if (['1', '2', '3', '4'].includes(e.key) && this.study.mode === 'quiz' && !this.study.quizAnswered) {
                        const idx = parseInt(e.key, 10) - 1;
                        if (this.study.shuffledOptions[idx] !== undefined) {
                            this.answerStudyQuiz(this.study.shuffledOptions[idx]);
                        }
                    }
                } else if (this.currentPage === 'test' && this.test.isActive) {
                    if (e.key === 'ArrowRight') {
                        this.goToTestQuestion(this.test.currentIndex + 1);
                    } else if (e.key === 'ArrowLeft') {
                        this.goToTestQuestion(this.test.currentIndex - 1);
                    } else if (['1', '2', '3', '4'].includes(e.key)) {
                        const idx = parseInt(e.key, 10) - 1;
                        const opt = this.test.optionsByQuestion[this.test.currentIndex]?.[idx];
                        if (opt !== undefined) {
                            this.test.answers[this.test.currentIndex] = opt;
                            this.renderTestQuestion();
                        }
                    }
                }
            });
        }
    };

    window.canPrepApp = app;
    app.init();
});
