/** Browser cookie-authenticated writes must not originate from another site. */
export function assertSameOriginWrite(request: Request) {
  const origin = request.headers.get('origin');
  if (
    (origin && origin !== new URL(request.url).origin) ||
    request.headers.get('sec-fetch-site') === 'cross-site'
  ) {
    throw new Error('Invalid request origin');
  }
}
