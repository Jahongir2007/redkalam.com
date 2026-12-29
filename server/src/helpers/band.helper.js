const LISTENING = [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [2, 2], [1, 1]];
const ACADEMIC_READING = [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [2, 2], [1, 1]];

const toBand = (table, score, totalQuestions) => {
    if (!totalQuestions) return 0;
    const outOf40 = Math.round((score / totalQuestions) * 40);
    return table.find(([min]) => outOf40 >= min)?.[1] ?? 0;
};

export const listeningBand = (score, totalQuestions) => toBand(LISTENING, score, totalQuestions);
export const academicReadingBand = (score, totalQuestions) => toBand(ACADEMIC_READING, score, totalQuestions);