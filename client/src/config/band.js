// A full IELTS Reading or Listening test has 40 questions. The server scales any other test to 40
// before it looks up the band, so the band of a shorter (or longer) test is an estimate.
export const FULL_TEST_QUESTIONS = 40;

export const isEstimatedBand = (totalQuestions) => {
    const total = Number(totalQuestions);
    return total > 0 && total !== FULL_TEST_QUESTIONS;
};

export const estimatedBandNote = (totalQuestions) =>
    `This test has ${totalQuestions} questions, so your score was scaled to a full ${FULL_TEST_QUESTIONS}-question test.`;
