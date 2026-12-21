/**
 * Items per page. Learner rows are tall cards and people one line each; the teacher's round rows
 * are one line, and exam cards fill three columns, so their page is a multiple of three. Video cards
 * carry a picture and are twice as tall, hence fewer of them.
 */
export const LIST_PAGE_SIZES = { ROWS: 5, PEOPLE: 8, ROUNDS: 10, CARDS: 9, VIDEO_CARDS: 6 } as const;
