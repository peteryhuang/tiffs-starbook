import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
export const starbook = sqliteTable('starbook', { id: integer('id').primaryKey(), version: integer('version').notNull().default(0), data: text('data').notNull() });
