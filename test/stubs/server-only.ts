// Stand-in for the `server-only` package in data-layer tests. The real one throws outside Next's server
// bundle; in a test we are on the server, so it has nothing to guard.
export {};
