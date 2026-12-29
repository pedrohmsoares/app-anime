// Rota de teste da API: GET /api/health
// Confirma que as funções de servidor estão no ar (local e na Vercel).
export function GET() {
  return Response.json({ ok: true, time: new Date().toISOString() });
}
