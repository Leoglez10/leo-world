/** The idea Pulse studies, in miniature: the window stays, and a rebuilt backend takes over only if it works. */
export type Worker = { version: number; failed: boolean };

export const FIRST_WORKER: Worker = { version: 1, failed: false };

export const rebuild = ({ version }: Worker, works: boolean): Worker => ({ version: works ? version + 1 : version, failed: !works });
