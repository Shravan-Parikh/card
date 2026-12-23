import ProfileView from './ProfileView';
import type { Profile, Section } from '@/lib/types';

/** A live profile page inside a phone. Used on the landing page and as the editor's preview. */
export default function PhoneFrame({ profile, onEdit }: { profile: Profile; onEdit?: (s: Section) => void }) {
  return (
    <div className="mx-auto w-full max-w-[340px] rounded-[50px] bg-gradient-to-br from-[#8e8f95] via-[#3b3b3f] to-[#a5a6ac] p-[3px] shadow-[0_50px_90px_-40px_rgba(0,0,0,.55)]">
      <div className="rounded-[47px] bg-black p-2.5">
        <div className="relative h-[660px] overflow-hidden rounded-[38px]" style={{ background: profile.theme.bg }}>
          <div className="absolute left-1/2 top-2.5 z-20 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />
          <div className="no-scrollbar h-full overflow-y-auto">
            <ProfileView profile={profile} mode="preview" onEdit={onEdit} />
          </div>
        </div>
      </div>
    </div>
  );
}
