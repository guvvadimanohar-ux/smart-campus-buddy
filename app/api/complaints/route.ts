import {sameOrigin} from '@/lib/http/write';
import { submit } from '@/lib/grievances/desk';
export const POST=sameOrigin(submit);
