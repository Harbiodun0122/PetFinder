import { MarkSeen } from "@/components/MarkSeen";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

export default async function Messages() {
  await requireAdmin();
  const messages = await db().listMessages();
  return (
    <>
      <h1 className="h2 mb-6">Messages</h1>
      <MarkSeen messageIds={messages.filter((m) => m.adminSeen === false).map((m) => m.id)} />
      {!messages.length && <p className="card p-6 text-muted">No messages yet.</p>}
      <ul className="space-y-4">{messages.map((m) => (
        <li key={m.id} className="card p-5">
          <p className="font-bold">{m.name} {m.adminSeen === false && <span className="rounded-full bg-apricot px-2 py-0.5 text-xs text-pine">New</span>} <span className="font-normal text-muted">· {formatDate(m.createdAt)}</span></p>
          <p className="text-sm"><a className="underline" href={`mailto:${m.email}`}>{m.email}</a> {m.phone}</p>
          {m.petName && <p className="text-sm font-semibold text-amber">About {m.petName}</p>}
          <p className="mt-2 whitespace-pre-line">{m.body}</p>
        </li>
      ))}</ul>
    </>
  );
}
