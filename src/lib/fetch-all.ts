export type FetchAllPageResult = {
  data: unknown;
  error: { message: string } | null;
};

export async function fetchAllPages<T>(
  fetchPage: (from: number, to: number) => PromiseLike<FetchAllPageResult>,
  errorMessage?: string,
): Promise<T[]> {
  const rows: T[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await fetchPage(offset, offset + 999);
    if (error) throw new Error(errorMessage ?? error.message);

    const page = (data ?? []) as T[];
    rows.push(...page);
    if (page.length < 1000) return rows;
    offset += page.length;
  }
}
