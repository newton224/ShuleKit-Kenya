import type { Metadata } from "next";
import { ProfileForm } from "@/components/auth/forms";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "My Profile" };

export default async function ProfilePage() {
  const { profile } = await requireUser("/dashboard/profile");
  return (
    <section aria-labelledby="profile-heading" className="max-w-xl">
      <h2 id="profile-heading" className="mb-4 text-2xl">
        My profile
      </h2>
      <div className="card p-5 sm:p-6">
        <ProfileForm fullName={profile.full_name} email={profile.email} phone={profile.phone ?? ""} />
      </div>
    </section>
  );
}
