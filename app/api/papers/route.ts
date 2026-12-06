import { collection } from '@/lib/resources/http';
export async function GET(req: Request) {
  return collection(req, 'papers');
}
