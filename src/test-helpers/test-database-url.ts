/**
 * The test database's URL: the same server as `DATABASE_URL`, with `_test`
 * added to the database name (`champions` → `champions_test`). Tests empty
 * every table, so they must never run against the dev database; deriving the
 * name means there's no second variable to set, or to set wrong.
 */
export function testDatabaseUrl(databaseUrl: string): string {
  const url = new URL(databaseUrl);
  const name = url.pathname.slice(1);

  if (name === '') {
    throw new Error('DATABASE_URL has no database name, so there is no test database to derive');
  }

  url.pathname = `/${name}_test`;
  return url.toString();
}
