/**
 * Loads citizenship test questions from questions/index.json & category JSON files.
 * Includes unbiased Fisher-Yates shuffling, balanced Official IRCC simulation sampling,
 * and updated 2026 fallback questions when opened directly via file://.
 */

const DATA_VERSION = '2026.2';

function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

class QuestionLoader {
    constructor() {
        this.questions = [];
        this.questionMap = new Map();
        this.categories = [];
        this.categorizedQuestions = {};
        this.loaded = false;
        this.fallbackLoaded = false;
    }

    async loadQuestions() {
        try {
            const response = await fetch(`questions/index.json?v=${DATA_VERSION}`, { cache: 'no-cache' });
            if (!response.ok) {
                throw new Error(`HTTP ${response.status} loading questions/index.json`);
            }
            const index = await response.json();
            if (!index.files || !Array.isArray(index.files)) {
                throw new Error('Invalid questions/index.json format');
            }

            const results = await Promise.all(
                index.files.map((file) => this.loadQuestionFile(`questions/${file}`))
            );

            this.questions = results.flat();
            this.processQuestions();
            this.loaded = true;
            this.fallbackLoaded = false;

            return {
                totalQuestions: this.questions.length,
                categories: this.categories,
                fallback: false
            };
        } catch (error) {
            console.warn('Falling back to built-in sample questions:', error);
            this.questions = this.getFallbackQuestions();
            this.processQuestions();
            this.loaded = true;
            this.fallbackLoaded = true;
            return {
                totalQuestions: this.questions.length,
                categories: this.categories,
                fallback: true
            };
        }
    }

    async loadQuestionFile(path) {
        const response = await fetch(`${path}?v=${DATA_VERSION}`, { cache: 'no-cache' });
        if (!response.ok) {
            throw new Error(`Failed to load ${path}: HTTP ${response.status}`);
        }
        const data = await response.json();
        if (!data.questions || !Array.isArray(data.questions)) {
            throw new Error(`Invalid question file format: ${path}`);
        }
        return data.questions.map((q) => ({
            ...q,
            reference: typeof correctReference === 'function' ? correctReference(q.reference) : (q.reference || '')
        }));
    }

    processQuestions() {
        const seen = new Set();
        this.questionMap = new Map();
        this.categorizedQuestions = {};

        for (const q of this.questions) {
            if (!q || !q.id || !q.category) continue;
            this.questionMap.set(q.id, q);
            if (!this.categorizedQuestions[q.category]) {
                this.categorizedQuestions[q.category] = [];
                seen.add(q.category);
            }
            this.categorizedQuestions[q.category].push(q);
        }

        // Preserve canonical Discover Canada chapter ordering
        const order = (typeof STUDY_GUIDE_DATA !== 'undefined'
            ? STUDY_GUIDE_DATA.categories.map((c) => c.id)
            : []);
        this.categories = [
            ...order.filter((id) => seen.has(id)),
            ...Array.from(seen).filter((id) => !order.includes(id))
        ];
    }

    getById(id) {
        return this.questionMap.get(id) || null;
    }

    getQuestionsByCategory(category = 'all') {
        if (category === 'all') return this.questions;
        return this.categorizedQuestions[category] || [];
    }

    getRandomQuestions(count, category = 'all', difficulty = 'all') {
        let pool = category === 'all' ? this.questions : (this.categorizedQuestions[category] || []);
        if (difficulty !== 'all') {
            pool = pool.filter((q) => q.difficulty === difficulty);
        }
        if (pool.length === 0) return [];
        return shuffleArray(pool).slice(0, Math.min(count, pool.length));
    }

    /**
     * Generates a balanced 20-question Official IRCC Simulation exam
     * weighted across all 8 Discover Canada categories.
     */
    getOfficialSimulationQuestions(totalCount = 20) {
        const weights = (typeof STUDY_GUIDE_DATA !== 'undefined')
            ? STUDY_GUIDE_DATA.categories
            : [];

        if (weights.length === 0 || this.questions.length < totalCount) {
            return shuffleArray(this.questions).slice(0, Math.min(totalCount, this.questions.length));
        }

        const picked = [];
        const pickedIds = new Set();

        for (const catMeta of weights) {
            const pool = shuffleArray(this.categorizedQuestions[catMeta.id] || []);
            const take = Math.min(catMeta.simWeight || 2, pool.length);
            for (let i = 0; i < take && picked.length < totalCount; i++) {
                if (!pickedIds.has(pool[i].id)) {
                    picked.push(pool[i]);
                    pickedIds.add(pool[i].id);
                }
            }
        }

        if (picked.length < totalCount) {
            const remaining = shuffleArray(this.questions.filter((q) => !pickedIds.has(q.id)));
            for (const q of remaining) {
                if (picked.length >= totalCount) break;
                picked.push(q);
                pickedIds.add(q.id);
            }
        }

        return shuffleArray(picked);
    }

    getQuestionsByIds(ids) {
        const list = [];
        for (const id of ids) {
            const q = this.questionMap.get(id);
            if (q) list.push(q);
        }
        return shuffleArray(list);
    }

    getFallbackQuestions() {
        return [
            {
                id: 'gv-02',
                question: "Who is Canada's Head of State (Sovereign) in 2026?",
                options: ['His Majesty King Charles III', 'Prime Minister Mark Carney', 'Governor General Louise Arbour', 'Chief Justice Richard Wagner'],
                correctAnswer: 'His Majesty King Charles III',
                explanation: 'King Charles III is the King of Canada and Head of State.',
                reference: "Discover Canada, p. 29, 'Constitutional Monarchy'",
                category: 'government',
                difficulty: 'easy'
            },
            {
                id: 'gv-03',
                question: 'Who is the Prime Minister of Canada (Head of Government) as of late 2026?',
                options: ['Mark Carney', 'Justin Trudeau', 'Pierre Poilievre', 'Jagmeet Singh'],
                correctAnswer: 'Mark Carney',
                explanation: "Mark Carney (Liberal Party) became Canada's 24th Prime Minister in March 2025.",
                reference: "Discover Canada, p. 28, 'Parliamentary Democracy'",
                category: 'government',
                difficulty: 'easy'
            },
            {
                id: 'gv-04',
                question: 'Who is the Governor General of Canada as of December 2026?',
                options: ['Louise Arbour', 'Mary Simon', 'Julie Payette', 'David Johnston'],
                correctAnswer: 'Louise Arbour',
                explanation: 'Louise Arbour was sworn in as Canada’s 31st Governor General on June 8, 2026.',
                reference: "Discover Canada, p. 29, 'Constitutional Monarchy'",
                category: 'government',
                difficulty: 'easy'
            },
            {
                id: 'gv-07',
                question: "How many seats are in Canada's House of Commons as of the 2025 federal election?",
                options: ['343 seats (172 needed for a majority)', '308 seats (155 needed for a majority)', '338 seats (170 needed for a majority)', '105 seats (53 needed for a majority)'],
                correctAnswer: '343 seats (172 needed for a majority)',
                explanation: 'The House expanded to 343 seats for the April 2025 election (older 2012 guides printed 308).',
                reference: "Discover Canada, p. 30, 'Federal Elections'",
                category: 'government',
                difficulty: 'easy'
            },
            {
                id: 'rr-24',
                question: 'How many questions are on the official Canadian citizenship test, and how many must you answer correctly to pass?',
                options: ['20 questions; 15 correct (75%) to pass', '25 questions; 18 correct (72%) to pass', '30 questions; 20 correct (67%) to pass', '15 questions; 12 correct (80%) to pass'],
                correctAnswer: '20 questions; 15 correct (75%) to pass',
                explanation: 'The official IRCC test has 20 questions, a 45-minute time limit, and requires 15/20 (75%) to pass.',
                reference: "Discover Canada, p. 52, 'Study Questions'",
                category: 'rights-responsibilities',
                difficulty: 'easy'
            },
            {
                id: 'hi-02',
                question: "Who was the first European to draw a map of Canada's East (Atlantic) coast in 1497?",
                options: ['John Cabot', 'Jacques Cartier', 'Samuel de Champlain', 'Henry Hudson'],
                correctAnswer: 'John Cabot',
                explanation: "In 1497, John Cabot mapped Canada's Atlantic shore and claimed the land for England.",
                reference: "Discover Canada, p. 14, 'The First Europeans'",
                category: 'history',
                difficulty: 'medium'
            },
            {
                id: 'wwa-01',
                question: 'Who are the three founding peoples of Canada?',
                options: ['Aboriginal (Indigenous), French, and British', 'French, British, and Spanish', 'Indigenous, Irish, and Scottish', 'British, American, and Chinese'],
                correctAnswer: 'Aboriginal (Indigenous), French, and British',
                explanation: "Canada's identity was shaped by Aboriginal, French, and British founding peoples.",
                reference: "Discover Canada, p. 10, 'Who We Are'",
                category: 'who-we-are',
                difficulty: 'easy'
            },
            {
                id: 'js-03',
                question: "What is Canada's highest court?",
                options: ['The Supreme Court of Canada', 'The Federal Court of Canada', 'The International Court of Justice', 'The Court of Appeal for Ontario'],
                correctAnswer: 'The Supreme Court of Canada',
                explanation: 'The Supreme Court of Canada has 9 judges and is the final court of appeal.',
                reference: "Discover Canada, p. 37, 'Courts'",
                category: 'justice-system',
                difficulty: 'easy'
            },
            {
                id: 'sy-02',
                question: "On what exact date was Canada's current red-and-white Maple Leaf flag first raised?",
                options: ['February 15, 1965', 'July 1, 1867', 'April 17, 1982', 'November 11, 1918'],
                correctAnswer: 'February 15, 1965',
                explanation: 'February 15 is celebrated annually as National Flag of Canada Day.',
                reference: "Discover Canada, p. 38, 'Flags in Canada'",
                category: 'symbols',
                difficulty: 'easy'
            },
            {
                id: 'ec-04',
                question: 'What trade agreement replaced NAFTA in 2020 between Canada, the United States, and Mexico?',
                options: ['CUSMA / USMCA (Canada–United States–Mexico Agreement)', 'The Treaty of Ghent', 'The Kyoto Protocol', 'The European Common Market'],
                correctAnswer: 'CUSMA / USMCA (Canada–United States–Mexico Agreement)',
                explanation: 'CUSMA/USMCA modernized and replaced NAFTA in July 2020.',
                reference: "Discover Canada, p. 42, 'A Trading Nation'",
                category: 'economy',
                difficulty: 'medium'
            },
            {
                id: 'rg-05',
                question: 'What is the capital city of Canada, and when was it chosen by Queen Victoria?',
                options: ['Ottawa, chosen in 1857', 'Toronto, chosen in 1867', 'Montreal, chosen in 1848', 'Kingston, chosen in 1841'],
                correctAnswer: 'Ottawa, chosen in 1857',
                explanation: 'Queen Victoria chose Ottawa on the Ontario–Quebec border in 1857.',
                reference: "Discover Canada, p. 44, 'The National Capital'",
                category: 'regions',
                difficulty: 'easy'
            }
        ];
    }
}

const questionLoader = new QuestionLoader();
