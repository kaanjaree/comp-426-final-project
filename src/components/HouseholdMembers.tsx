"use client";

import { useState } from "react";

import { api } from "@/utils/trpc/api";
import type { Subject } from "@/utils/supabase/auth";

type HouseholdMembersProps = { user: Subject };

export default function HouseholdMembers({ user }: HouseholdMembersProps) {
  const [inviteEmail, setInviteEmail] = useState("");
  const [foundUser, setFoundUser] = useState<{
    id: string;
    displayName: string;
  } | null>(null);
  const [inviteMessage, setInviteMessage] = useState("");
  const [inviteError, setInviteError] = useState("");

  const utils = api.useUtils();

  const { data: household } = api.household.getCurrent.useQuery();

  const {
    data: householdMembers = [],
    isLoading: membersLoading,
    error: membersError,
  } = api.household.listMembers.useQuery();

  const findUser = api.profiles.findByEmail.useQuery(
    { email: inviteEmail },
    { enabled: false, retry: false },
  );

  const addMember = api.household.addMember.useMutation({
    onSuccess: async () => {
      setInviteMessage(
        `${foundUser?.displayName ?? "User"} was added to your household!`,
      );
      setInviteError("");
      setInviteEmail("");
      setFoundUser(null);

      await utils.household.listMembers.invalidate();
    },
    onError: (error) => {
      setInviteError(error.message);
      setInviteMessage("");
    },
  });

  // After leaving, the user is back in their own household, so refresh everything
  const removeMember = api.household.removeMember.useMutation({
    onSuccess: async (_result, { userId }) => {
      if (userId === user.id) {
        await utils.invalidate();
      } else {
        await utils.household.listMembers.invalidate();
      }
    },
  });

  if (!household) return null;

  const isOwner = household.role === "owner";

  const handleFindUser = async () => {
    setFoundUser(null);
    setInviteMessage("");
    setInviteError("");

    if (!inviteEmail.trim()) {
      setInviteError("Please enter an email address.");
      return;
    }

    const result = await findUser.refetch();

    if (result.error) {
      setInviteError(result.error.message);
      return;
    }

    if (!result.data?.user) {
      setInviteError("No registered user was found with that email.");
      return;
    }

    setFoundUser(result.data.user);
  };

  const handleAddMember = () => {
    if (!foundUser) return;

    setInviteError("");
    setInviteMessage("");

    addMember.mutate({ householdId: household.id, userId: foundUser.id });
  };

  const handleRemoveMember = (member: { id: string; displayName: string }) => {
    const confirmed = window.confirm(
      `Remove ${member.displayName} from your household? Groceries they added will stay.`,
    );

    if (confirmed) {
      removeMember.mutate({ householdId: household.id, userId: member.id });
    }
  };

  const handleLeaveHousehold = () => {
    const confirmed = window.confirm(
      `Leave ${household.name}? You will go back to your own household.`,
    );

    if (confirmed) {
      removeMember.mutate({ householdId: household.id, userId: user.id });
    }
  };

  return (
    <section className="mt-8 rounded-2xl border border-cream-400 bg-white p-6 md:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-xl font-bold">Household Members</h3>
        </div>
        {isOwner ? (
          <span className="w-fit rounded-full bg-sage-100 px-3 py-1.5 text-xs font-semibold text-sage-700">
            Owner
          </span>
        ) : (
          <button
            type="button"
            onClick={handleLeaveHousehold}
            disabled={removeMember.isPending}
            className="w-fit rounded-xl border border-cream-500 px-4 py-2 text-sm font-semibold text-coral-800 transition hover:bg-coral-150 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {removeMember.isPending ? "Leaving..." : "Leave household"}
          </button>
        )}
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-gray-700">
            Current members
          </h4>
          <span className="rounded-full bg-cream-50 px-3 py-1 text-xs text-gray-500">
            {householdMembers.length}{" "}
            {householdMembers.length === 1 ? "member" : "members"}
          </span>
        </div>

        {membersLoading ? (
          <p className="mt-4 text-sm text-gray-400">
            Loading household members...
          </p>
        ) : membersError ? (
          <p className="mt-4 rounded-xl bg-coral-150 p-3 text-sm text-coral-800">
            Unable to load household members.
          </p>
        ) : householdMembers.length === 0 ? (
          <p className="mt-4 rounded-xl bg-cream-50 p-4 text-sm text-gray-500">
            No household members found.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-cream-300 rounded-xl border border-cream-300">
            {householdMembers.map((member) => (
              <div
                key={member.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-coral-100 font-semibold text-peach-600">
                    {member.displayName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-800">
                      {member.displayName}
                    </p>
                    <p className="truncate text-xs text-gray-400">
                      {member.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 sm:justify-end">
                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                      member.role === "owner"
                        ? "bg-sage-100 text-sage-700"
                        : "bg-honey-50 text-honey-600"
                    }`}
                  >
                    {member.role === "owner" ? "Owner" : "Member"}
                  </span>
                  <span className="text-xs text-gray-400">
                    Joined {new Date(member.joinedAt).toLocaleDateString()}
                  </span>
                  {isOwner && member.id !== user.id && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(member)}
                      disabled={removeMember.isPending}
                      className="rounded-lg border border-cream-500 px-3 py-1.5 text-xs font-semibold text-coral-800 transition hover:bg-coral-150 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {removeMember.error && (
          <p className="mt-4 rounded-xl bg-coral-150 p-3 text-sm text-coral-800">
            {removeMember.error.message}
          </p>
        )}
      </div>

      {isOwner && (
        <div className="mt-8 border-t border-cream-300 pt-6">
          <h4 className="text-sm font-semibold text-gray-700">
            Add a household member
          </h4>

          <div className="mt-5 max-w-2xl">
            <label
              htmlFor="invite-email"
              className="mb-2 block text-sm font-semibold text-gray-700"
            >
              User&apos;s email address
            </label>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id="invite-email"
                type="email"
                value={inviteEmail}
                onChange={(event) => {
                  setInviteEmail(event.target.value);
                  setFoundUser(null);
                  setInviteMessage("");
                  setInviteError("");
                }}
                placeholder="Enter their FridgeFriend email"
                className="min-w-0 flex-1 rounded-xl border border-cream-600 bg-cream-50 px-4 py-3 text-sm transition outline-none focus:border-coral-500 focus:ring-2 focus:ring-coral-500/20"
              />

              <button
                type="button"
                onClick={handleFindUser}
                disabled={findUser.isFetching || !inviteEmail.trim()}
                className="rounded-xl bg-coral-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-coral-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {findUser.isFetching ? "Searching..." : "Find user"}
              </button>
            </div>

            {foundUser && (
              <div className="mt-5 flex flex-col justify-between gap-4 rounded-xl border border-sage-200 bg-sage-50 p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-semibold text-sage-700">
                    User found!
                  </p>
                  <p className="mt-1 text-sm text-gray-700">
                    {foundUser.displayName}
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    Ready to add to your household
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleAddMember}
                  disabled={addMember.isPending}
                  className="rounded-xl bg-leaf-650 px-5 py-3 text-sm font-semibold text-white transition hover:bg-leaf-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {addMember.isPending ? "Adding..." : "Add member"}
                </button>
              </div>
            )}

            {inviteMessage && (
              <p className="mt-4 rounded-xl bg-sage-100 p-3 text-sm font-medium text-sage-700">
                ✓ {inviteMessage}
              </p>
            )}

            {inviteError && (
              <p className="mt-4 rounded-xl bg-coral-150 p-3 text-sm text-coral-800">
                {inviteError}
              </p>
            )}

            <p className="mt-4 text-xs leading-5 text-gray-400">
              Only existing FridgeFriend users can be added. The person you add
              will become a member of your household.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
