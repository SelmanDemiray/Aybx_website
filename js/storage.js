/**
 * Versioned localStorage persistence layer (canPrepV2) with migration from legacy keys.
 */

const STORAGE_KEY = 'canPrepV2';

function getTodayIsoDate() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function getYesterdayIsoDate() {
    const dt = new Date();
    dt.setDate(dt.getDate() - 1);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

class StorageManager {
    constructor() {
        this.state = this.createDefaultState();
        this.load();
    }

    createDefaultState() {
        return {
            version: 2,
            theme: this.getInitialTheme(),
            userProvince: 'ON',
            masteredIds: new Set(),
            learningIds: new Set(),
            bookmarkedIds: new Set(),
            missedIds: new Set(),
            categoryStats: {},
            testHistory: [],
            totalAnswered: 0,
            totalCorrect: 0,
            studyStreak: {
                lastStudyDate: null,
                currentStreak: 0
            }
        };
    }

    getInitialTheme() {
        const legacy = localStorage.getItem('canadaTestTheme');
        if (legacy === 'dark' || legacy === 'light') return legacy;
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            return 'dark';
        }
        return 'light';
    }

    load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                this.state = {
                    version: 2,
                    theme: parsed.theme === 'dark' ? 'dark' : 'light',
                    userProvince: parsed.userProvince || 'ON',
                    masteredIds: new Set(Array.isArray(parsed.masteredIds) ? parsed.masteredIds : []),
                    learningIds: new Set(Array.isArray(parsed.learningIds) ? parsed.learningIds : []),
                    bookmarkedIds: new Set(Array.isArray(parsed.bookmarkedIds) ? parsed.bookmarkedIds : []),
                    missedIds: new Set(Array.isArray(parsed.missedIds) ? parsed.missedIds : []),
                    categoryStats: parsed.categoryStats && typeof parsed.categoryStats === 'object' ? parsed.categoryStats : {},
                    testHistory: Array.isArray(parsed.testHistory) ? parsed.testHistory.slice(0, 20) : [],
                    totalAnswered: Number(parsed.totalAnswered) || 0,
                    totalCorrect: Number(parsed.totalCorrect) || 0,
                    studyStreak: parsed.studyStreak || { lastStudyDate: null, currentStreak: 0 }
                };
                return;
            }

            // Migrate legacy v1 data cleanly if present
            const legacyStatsRaw = localStorage.getItem('canadaTestStats');
            if (legacyStatsRaw) {
                const legacy = JSON.parse(legacyStatsRaw);
                this.state.totalAnswered = Number(legacy.questionsAnswered) || 0;
                this.state.totalCorrect = Number(legacy.correctAnswers) || 0;
            }
            this.save();
        } catch (err) {
            console.warn('Could not load saved progress; using defaults.', err);
            this.state = this.createDefaultState();
        }
    }

    save() {
        try {
            const serializable = {
                version: 2,
                theme: this.state.theme,
                userProvince: this.state.userProvince,
                masteredIds: Array.from(this.state.masteredIds),
                learningIds: Array.from(this.state.learningIds),
                bookmarkedIds: Array.from(this.state.bookmarkedIds),
                missedIds: Array.from(this.state.missedIds),
                categoryStats: this.state.categoryStats,
                testHistory: this.state.testHistory.slice(0, 20),
                totalAnswered: this.state.totalAnswered,
                totalCorrect: this.state.totalCorrect,
                studyStreak: this.state.studyStreak
            };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
            localStorage.setItem('canadaTestTheme', this.state.theme);
        } catch (err) {
            console.warn('Could not save progress to localStorage.', err);
        }
    }

    recordActivity() {
        const today = getTodayIsoDate();
        const yesterday = getYesterdayIsoDate();
        const { lastStudyDate, currentStreak } = this.state.studyStreak;
        if (lastStudyDate === today) return;
        if (lastStudyDate === yesterday) {
            this.state.studyStreak.currentStreak = (currentStreak || 0) + 1;
        } else {
            this.state.studyStreak.currentStreak = 1;
        }
        this.state.studyStreak.lastStudyDate = today;
    }

    getEffectiveStreak() {
        const { lastStudyDate, currentStreak } = this.state.studyStreak;
        if (!lastStudyDate) return 0;
        const today = getTodayIsoDate();
        const yesterday = getYesterdayIsoDate();
        if (lastStudyDate === today || lastStudyDate === yesterday) {
            return currentStreak || 0;
        }
        return 0;
    }

    setTheme(theme) {
        this.state.theme = theme === 'dark' ? 'dark' : 'light';
        this.save();
    }

    setUserProvince(code) {
        this.state.userProvince = code;
        this.save();
    }

    markMastered(id) {
        this.state.masteredIds.add(id);
        this.state.learningIds.delete(id);
        this.state.missedIds.delete(id);
        this.recordActivity();
        this.save();
    }

    markLearning(id) {
        this.state.learningIds.add(id);
        this.state.masteredIds.delete(id);
        this.recordActivity();
        this.save();
    }

    toggleBookmark(id) {
        let added = false;
        if (this.state.bookmarkedIds.has(id)) {
            this.state.bookmarkedIds.delete(id);
        } else {
            this.state.bookmarkedIds.add(id);
            added = true;
        }
        this.save();
        return added;
    }

    recordAnswer(question, isCorrect) {
        this.state.totalAnswered += 1;
        if (isCorrect) {
            this.state.totalCorrect += 1;
            this.state.missedIds.delete(question.id);
        } else {
            this.state.missedIds.add(question.id);
            this.state.masteredIds.delete(question.id);
        }

        const cat = question.category;
        if (!this.state.categoryStats[cat]) {
            this.state.categoryStats[cat] = { answered: 0, correct: 0 };
        }
        this.state.categoryStats[cat].answered += 1;
        if (isCorrect) {
            this.state.categoryStats[cat].correct += 1;
        }

        this.recordActivity();
        this.save();
    }

    recordTestResult(entry) {
        this.state.testHistory.unshift(entry);
        if (this.state.testHistory.length > 20) {
            this.state.testHistory = this.state.testHistory.slice(0, 20);
        }
        this.recordActivity();
        this.save();
    }

    exportData() {
        const payload = {
            exportedAt: new Date().toISOString(),
            app: 'Canadian Citizenship Test Prep (2026)',
            data: {
                version: 2,
                theme: this.state.theme,
                userProvince: this.state.userProvince,
                masteredIds: Array.from(this.state.masteredIds),
                learningIds: Array.from(this.state.learningIds),
                bookmarkedIds: Array.from(this.state.bookmarkedIds),
                missedIds: Array.from(this.state.missedIds),
                categoryStats: this.state.categoryStats,
                testHistory: this.state.testHistory,
                totalAnswered: this.state.totalAnswered,
                totalCorrect: this.state.totalCorrect,
                studyStreak: this.state.studyStreak
            }
        };
        return JSON.stringify(payload, null, 2);
    }

    importData(jsonString) {
        const parsed = JSON.parse(jsonString);
        const src = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
        if (typeof src !== 'object' || src === null) {
            throw new Error('Invalid backup format.');
        }
        this.state = {
            version: 2,
            theme: src.theme === 'dark' ? 'dark' : this.state.theme,
            userProvince: typeof src.userProvince === 'string' ? src.userProvince : 'ON',
            masteredIds: new Set(Array.isArray(src.masteredIds) ? src.masteredIds : []),
            learningIds: new Set(Array.isArray(src.learningIds) ? src.learningIds : []),
            bookmarkedIds: new Set(Array.isArray(src.bookmarkedIds) ? src.bookmarkedIds : []),
            missedIds: new Set(Array.isArray(src.missedIds) ? src.missedIds : []),
            categoryStats: src.categoryStats && typeof src.categoryStats === 'object' ? src.categoryStats : {},
            testHistory: Array.isArray(src.testHistory) ? src.testHistory.slice(0, 20) : [],
            totalAnswered: Number(src.totalAnswered) || 0,
            totalCorrect: Number(src.totalCorrect) || 0,
            studyStreak: src.studyStreak && typeof src.studyStreak === 'object'
                ? src.studyStreak
                : { lastStudyDate: null, currentStreak: 0 }
        };
        this.save();
    }

    resetProgress() {
        const keepTheme = this.state.theme;
        const keepProvince = this.state.userProvince;
        this.state = this.createDefaultState();
        this.state.theme = keepTheme;
        this.state.userProvince = keepProvince;
        this.save();
    }
}

const storage = new StorageManager();
