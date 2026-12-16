import type { DataSource } from 'typeorm';

const writerTails = new WeakMap<DataSource, Promise<void>>();

/** Serialize short SQLite write operations sharing TypeORM's single runner. */
export async function runSqliteWrite<T>(
  source: DataSource,
  operation: () => Promise<T>,
): Promise<T> {
  if (source.options.type !== 'better-sqlite3') return operation();
  const previous = writerTails.get(source) ?? Promise.resolve();
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  writerTails.set(source, gate);
  await previous;
  try {
    return await operation();
  } finally {
    release();
    if (writerTails.get(source) === gate) writerTails.delete(source);
  }
}
