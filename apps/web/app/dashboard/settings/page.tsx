"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, Note, inputCls, useAction } from "@/lib/ui";

export default function Settings() {
  const { user } = useAuth(); const [name, setName] = useState(user?.name ?? ""); const [emailN, setEmailN] = useState(true); const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const profile = useAction(), pass = useAction(), close = useAction();
  return (
    <div className="max-w-2xl space-y-6"><h1 className="text-3xl font-semibold">Account settings</h1>
      <Card title="Profile" id="p"><form className="space-y-3" onSubmit={(e) => { e.preventDefault(); profile.run(() => api("/portal/account", { method: "PATCH", body: JSON.stringify({ name, emailNotifications: emailN }) }), "Profile saved."); }}>
        <p className="text-sm text-muted-foreground">Signed in as {user?.email}</p>
        <label className="block text-sm font-medium">Name<input required minLength={2} className={`${inputCls} mt-1`} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={emailN} onChange={(e) => setEmailN(e.target.checked)} />Email me about project and support updates</label>
        <Button type="submit" disabled={profile.busy}>Save</Button><Note msg={profile.msg} /></form></Card>
      <Card title="Change password" id="pw"><form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if (await pass.run(() => api("/auth/change-password", { method: "POST", body: JSON.stringify(pw) }), "Password updated. Other devices were signed out.")) setPw({ currentPassword: "", newPassword: "" }); }}>
        <label className="block text-sm font-medium">Current password<input type="password" autoComplete="current-password" required className={`${inputCls} mt-1`} value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></label>
        <label className="block text-sm font-medium">New password (10+ characters, letter and number)<input type="password" autoComplete="new-password" required className={`${inputCls} mt-1`} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></label>
        <Button type="submit" disabled={pass.busy}>Update password</Button><Note msg={pass.msg} /></form></Card>
      <Card title="Close my account" id="c"><p className="text-sm text-muted-foreground">Send a request and our team will contact you to confirm. Nothing is deleted automatically.</p><Button variant="outline" className="mt-3" disabled={close.busy} onClick={() => window.confirm("Request account closure?") && close.run(() => api("/portal/account/closure-request", { method: "POST" }), "Request sent. We will be in touch.")}>Request account closure</Button><Note msg={close.msg} /></Card>
    </div>
  );
}
