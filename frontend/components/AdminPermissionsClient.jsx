"use client";

import { useState } from "react";
import { ShieldCheck, CheckCircle2, XCircle, Clock, Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { setUserProPermissionAction } from "@/actions/user.actions";

export default function AdminPermissionsClient({ initialUsers = [] }) {
  const [users, setUsers] = useState(initialUsers);
  const [loadingId, setLoadingId] = useState(null);
  const [search, setSearch] = useState("");

  const handleTogglePermission = async (targetUser, approve) => {
    try {
      setLoadingId(targetUser.id);
      const res = await setUserProPermissionAction(targetUser.id, approve);
      if (res?.success) {
        toast.success(res.message);
        setUsers((prev) =>
          prev.map((u) =>
            u.id === targetUser.id
              ? {
                  ...u,
                  proApproved: approve,
                  proStatus: approve ? "approved" : u.trialDaysLeft > 0 ? "trial" : "expired",
                  proRequestStatus: approve ? "approved" : "revoked",
                }
              : u
          )
        );
      } else {
        toast.error(res?.error || "Failed to update permission");
      }
    } catch (err) {
      toast.error(err.message || "Error updating permission");
    } finally {
      setLoadingId(null);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.email || "").toLowerCase().includes(q) ||
      (u.name || "").toLowerCase().includes(q)
    );
  });

  // Sort pending permission requests to the top, followed by owner, approved, trial, expired
  const sortedUsers = [...filteredUsers].sort((a, b) => {
    if (a.proRequestStatus === "pending" && b.proRequestStatus !== "pending") return -1;
    if (b.proRequestStatus === "pending" && a.proRequestStatus !== "pending") return 1;
    if (a.isOwner && !b.isOwner) return -1;
    if (b.isOwner && !a.isOwner) return 1;
    return 0;
  });

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search users by Gmail or name..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border-2 border-stone-200 focus:outline-none focus:border-orange-600 text-sm"
        />
      </div>

      <div className="space-y-3">
        {sortedUsers.map((u) => (
          <div
            key={u.id}
            className="bg-white border-2 border-stone-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-stone-900 truncate">
                  {u.name}
                </span>
                {u.isOwner && (
                  <Badge className="bg-orange-600 text-white border-none">
                    Owner • Free Forever
                  </Badge>
                )}
                {!u.isOwner && u.proApproved && (
                  <Badge className="bg-green-600 text-white border-none">
                    Verified Pro Chef
                  </Badge>
                )}
                {!u.isOwner && !u.proApproved && u.proRequestStatus === "pending" && (
                  <Badge className="bg-amber-500 text-white border-none">
                    Requested Permission
                  </Badge>
                )}
                {!u.isOwner && !u.proApproved && u.proStatus === "trial" && (
                  <Badge variant="outline" className="border-amber-400 text-amber-800 bg-amber-50">
                    <Clock className="w-3 h-3 mr-1" />
                    7d Trial ({u.trialDaysLeft}d left)
                  </Badge>
                )}
                {!u.isOwner && !u.proApproved && u.proStatus === "expired" && (
                  <Badge variant="outline" className="border-red-300 text-red-700 bg-red-50">
                    Trial Expired (Free)
                  </Badge>
                )}
              </div>
              <p className="text-sm text-stone-600 truncate">{u.email || "No email"}</p>
            </div>

            {!u.isOwner && (
              <div className="flex items-center gap-2 shrink-0">
                {!u.proApproved ? (
                  <Button
                    size="sm"
                    disabled={loadingId === u.id}
                    onClick={() => handleTogglePermission(u, true)}
                    className="bg-green-600 hover:bg-green-700 text-white gap-1.5"
                  >
                    {loadingId === u.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    Approve Pro Chef
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={loadingId === u.id}
                    onClick={() => handleTogglePermission(u, false)}
                    className="border-red-300 text-red-700 hover:bg-red-50 gap-1.5"
                  >
                    {loadingId === u.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <XCircle className="w-4 h-4" />
                    )}
                    Revoke Pro
                  </Button>
                )}
              </div>
            )}

            {u.isOwner && (
              <div className="flex items-center gap-1.5 text-xs font-semibold text-orange-700 shrink-0">
                <ShieldCheck className="w-4 h-4" />
                Admin
              </div>
            )}
          </div>
        ))}

        {sortedUsers.length === 0 && (
          <div className="bg-white border-2 border-dashed border-stone-200 p-8 text-center text-stone-500 text-sm">
            No matching users found.
          </div>
        )}
      </div>
    </div>
  );
}
