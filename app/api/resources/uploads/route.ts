import {sameOrigin} from '@/lib/http/write';
import { start } from '@/lib/resources/http';
export const POST = sameOrigin(start);
