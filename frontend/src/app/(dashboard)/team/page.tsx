"use client";

import { useEffect, useState } from "react";
import { Plus, Mail, Shield, Trash2, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { api, TeamMember } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";

const ROLES = ["owner", "admin", "editor", "reviewer", "viewer"] as const;

const PERMISSIONS = [
  ["Owner", "Full access ke seluruh workspace"],
  ["Admin", "Manage workspace, billing, dan team"],
  ["Editor", "Generate dan edit content"],
  ["Reviewer", "Approve dan revisi content"],
  ["Viewer", "Read-only"],
] as const;

export default function TeamPage() {
  const me = useAuthStore((s) => s.user);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "editor",
  });

  async function load() {
    setLoading(true);
    try {
      const list = await api.team.list();
      setMembers(list);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy("invite");
    try {
      await api.team.invite(form);
      setForm({ fullName: "", email: "", password: "", role: "editor" });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal invite");
    } finally {
      setBusy(null);
    }
  }

  async function changeRole(id: string, role: string) {
    setBusy("upd-" + id);
    try {
      await api.team.update(id, { role });
      await load();
    } finally {
      setBusy(null);
    }
  }

  async function remove(id: string) {
    if (!confirm("Hapus member ini?")) return;
    setBusy("rm-" + id);
    try {
      await api.team.remove(id);
      await load();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Gagal menghapus");
    } finally {
      setBusy(null);
    }
  }

  const canManage = me && ["owner", "admin"].includes(me.role);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team"
        description="Kelola member, role, dan permission organisasi."
      />

      {canManage && (
        <Card className="p-6">
          <h3 className="text-base font-semibold">Invite member baru</h3>
          <p className="text-xs text-muted-foreground">
            Member dibuat dengan password awal. Bagikan ke yang bersangkutan;
            mereka bisa ganti setelah login.
          </p>
          <form
            onSubmit={invite}
            className="mt-4 grid gap-3 md:grid-cols-[1fr_1fr_180px_140px_auto]"
          >
            <Input
              placeholder="Nama lengkap"
              value={form.fullName}
              onChange={(e) =>
                setForm((f) => ({ ...f, fullName: e.target.value }))
              }
              required
            />
            <Input
              type="email"
              placeholder="email@domain.com"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              required
            />
            <Input
              type="text"
              placeholder="Password awal (min 8)"
              value={form.password}
              onChange={(e) =>
                setForm((f) => ({ ...f, password: e.target.value }))
              }
              minLength={8}
              required
            />
            <Select
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
            >
              {ROLES.filter((r) => r !== "owner").map((r) => (
                <option key={r} value={r}>
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </option>
              ))}
            </Select>
            <Button disabled={busy === "invite"}>
              {busy === "invite" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Mail className="h-4 w-4" />
              )}
              Invite
            </Button>
          </form>
          {error && (
            <div className="mt-3 rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
              {error}
            </div>
          )}
        </Card>
      )}

      <Card className="overflow-hidden p-0">
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Memuat…
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-card/60 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="p-3 text-left font-medium">Member</th>
                  <th className="p-3 text-left font-medium">Email</th>
                  <th className="p-3 text-left font-medium">Role</th>
                  <th className="p-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {members.map((m) => (
                  <tr key={m.id} className="hover:bg-card/50">
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-secondary to-primary text-xs font-semibold text-white">
                          {initials(m.fullName)}
                        </div>
                        <span className="font-medium">{m.fullName}</span>
                        {m.id === me?.id && (
                          <Badge variant="outline">You</Badge>
                        )}
                      </div>
                    </td>
                    <td className="p-3 text-xs text-muted-foreground">
                      {m.email}
                    </td>
                    <td className="p-3">
                      {canManage && m.role !== "owner" ? (
                        <Select
                          className="h-8 w-32 text-xs"
                          value={m.role}
                          onChange={(e) => changeRole(m.id, e.target.value)}
                          disabled={busy === "upd-" + m.id}
                        >
                          {ROLES.filter((r) => r !== "owner").map((r) => (
                            <option key={r} value={r}>
                              {r.charAt(0).toUpperCase() + r.slice(1)}
                            </option>
                          ))}
                        </Select>
                      ) : (
                        <Badge variant="default" className="capitalize">
                          {m.role}
                        </Badge>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      {canManage && m.id !== me?.id && m.role !== "owner" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => remove(m.id)}
                          disabled={busy === "rm-" + m.id}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="p-6">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-primary" />
          <h3 className="text-base font-semibold">Roles & Permissions</h3>
        </div>
        <div className="mt-6 grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          {PERMISSIONS.map(([role, desc]) => (
            <div
              key={role}
              className="rounded-lg border border-border/60 bg-background/40 p-4"
            >
              <Badge>{role}</Badge>
              <p className="mt-3 text-xs text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function initials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
}
