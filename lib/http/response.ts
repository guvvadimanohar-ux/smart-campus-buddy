export const failure = (error: string, status: number) => Response.json({
  error
}, {
  status
});
