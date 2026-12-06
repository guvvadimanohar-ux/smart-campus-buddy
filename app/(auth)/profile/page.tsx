import AccountForm from '@/components/portal/AccountForm';
import { member } from '@/lib/db/session';
export default async function Page() {
  const {
    profile
  } = await member();
  return <AccountForm mode="profile" profile={profile} />;
}
