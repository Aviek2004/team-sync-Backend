// Open event streams (server-sent events), by employee id. An event only says
// which conversation changed, the browser then asks the API for the content.
// The list is in memory, so with several server processes an event reaches only
// the people connected to the same process.
const connections = new Map();

const KEEP_ALIVE = 25 * 1000;

// closing makes the browser reconnect, which checks the sign-in again
const MAX_AGE = 10 * 60 * 1000;

const openStream = (empId, req, res) => {
  const key = String(empId);

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  res.write("retry: 3000\n\n");

  if (!connections.has(key)) connections.set(key, new Set());
  connections.get(key).add(res);

  const keepAlive = setInterval(() => res.write(": keep-alive\n\n"), KEEP_ALIVE);
  const maxAge = setTimeout(() => res.end(), MAX_AGE);

  res.on("close", () => {
    clearInterval(keepAlive);
    clearTimeout(maxAge);
    connections.get(key)?.delete(res);
    if (!connections.get(key)?.size) connections.delete(key);
  });
};

const notifyMembers = (memberIds, conversationId) => {
  const data = JSON.stringify({ conversationId: String(conversationId) });

  for (const memberId of memberIds) {
    for (const res of connections.get(String(memberId)) || []) {
      res.write(`event: conversation\ndata: ${data}\n\n`);
    }
  }
};

module.exports = { openStream, notifyMembers };
