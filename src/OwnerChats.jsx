import React, { useState } from 'react';

// Owner moderation view of direct messages. Users see a notice about this in every chat.
export default function OwnerChats({ chats, profiles }) {
  const [query, setQuery] = useState('');
  const nameOf = (id) => profiles.find((p) => p.id === id)?.name || id;
  const rooms = Object.entries(chats || {})
    .map(([id, msgs]) => ({ id, msgs: Object.values(msgs || {}).filter(Boolean), title: id.split('__').map(nameOf).join(' ↔ ') }))
    .filter((r) => r.msgs.length && r.title.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => (b.msgs[b.msgs.length - 1].ts || 0) - (a.msgs[a.msgs.length - 1].ts || 0));
  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-2 text-[11px] text-zinc-300">
      <h4 className="text-xs font-black text-white">Chat History ({rooms.length})</h4>
      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by user name" className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white" />
      {rooms.map((r) => (
        <details key={r.id} className="border-t border-zinc-800 pt-2">
          <summary className="font-bold text-white">{r.title} ({r.msgs.length})</summary>
          <div className="max-h-60 overflow-y-auto space-y-1 mt-1">
            {r.msgs.map((m, i) => <p key={i} className="break-words"><b className="text-cyan-300">{m.senderName || nameOf(m.senderId)}:</b> {m.text || '[attachment]'} <span className="text-zinc-500">{m.ts ? new Date(m.ts).toLocaleString() : ''}</span></p>)}
          </div>
        </details>
      ))}
      {!rooms.length && <p>No chats found.</p>}
    </div>
  );
}
