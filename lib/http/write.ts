/** Browser writes must originate from this portal. Native clients authenticate separately. */
export function sameOrigin<Context>(handler: (request: Request, context: Context) => Promise<Response>) {
  return async (request: Request, context: Context) => {
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) return Response.json({
      error: 'Cross-origin writes are not allowed.'
    }, {
      status: 403
    });
    return handler(request, context);
  };
}
