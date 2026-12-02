// Stand-in for `next/server` in data-layer tests. `connection()` only tells Next a read is dynamic;
// outside a request there's nothing to tell.
export async function connection(): Promise<void> {}
