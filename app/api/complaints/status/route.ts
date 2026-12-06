import {sameOrigin} from '@/lib/http/write';
import { track } from '@/lib/grievances/desk';
export const POST=sameOrigin(track);
