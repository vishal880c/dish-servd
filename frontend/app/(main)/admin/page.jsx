import Link from "next/link";
import { ShieldAlert, ShieldCheck, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { checkUser } from "@/lib/checkUser";
import { OWNER_EMAIL } from "@/lib/proAccess";
import { getAllUsersForAdminAction } from "@/actions/user.actions";
import AdminPermissionsClient from "@/components/AdminPermissionsClient";

export default async function AdminPermissionsPage() {
  const user = await checkUser();

  if (!user?.isOwner) {
    return (
      <div className="min-h-screen bg-stone-50 pt-24 pb-16 px-4">
        <div className="container mx-auto max-w-xl text-center bg-white border-2 border-stone-200 p-10">
          <div className="w-16 h-16 bg-red-50 border-2 border-red-200 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-8 h-8 text-red-600" />
          </div>
          <h1 className="text-2xl font-bold text-stone-900 mb-2">
            Owner Access Only
          </h1>
          <p className="text-stone-600 text-sm mb-6">
            Only <span className="font-semibold">{OWNER_EMAIL}</span> can
            verify users and grant Pro Chef permissions.
          </p>
          <Link href="/dashboard">
            <Button className="bg-orange-600 hover:bg-orange-700 text-white gap-2">
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const res = await getAllUsersForAdminAction();

  return (
    <div className="min-h-screen bg-stone-50 pt-24 pb-20 px-4">
      <div className="container mx-auto max-w-4xl">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-stone-600 hover:text-orange-600 transition-colors mb-4 font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        <div className="flex items-center gap-3 mb-8">
          <div className="p-3 bg-stone-900 text-orange-400">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-stone-900 tracking-tight">
              Pro Chef Permissions
            </h1>
            <p className="text-stone-600 text-sm">
              Your account ({OWNER_EMAIL}) has free unlimited Pro Chef. Other
              Gmail accounts receive a 7-day trial and require a paid plan or
              your approval afterwards.
            </p>
          </div>
        </div>

        <AdminPermissionsClient initialUsers={res.users || []} />
      </div>
    </div>
  );
}
