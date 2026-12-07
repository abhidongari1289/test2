# Category 44: Real-Time Channels Are Authorised Like HTTP Endpoints (CWE-285, CWE-639, CWE-862)

**Bindings:** `socketAuthGuard`, `identityKey`

A WebSocket / STOMP / SSE / Socket.IO connection is usually authenticated once, at connect, and then trusted for everything sent over it. Every subscription, room join and client-to-server message is a request. If nothing checks it, any connected user can listen to anyone's channel or send as anyone.

## Rules

- Authenticate the connection from the **verified token** (category 29), and re-check it on reconnect and when the token expires or is revoked (category 18). A query-string token is logged by proxies; prefer the handshake header or a short-lived one-time ticket.
- The socket principal, room names, channel names, unread counters and cache keys use the **same identity key as HTTP auth: (user type, user id)**, never email alone. Two accounts with the same email in different portals must never share a channel, a counter or a push.
- Authorise **every** SUBSCRIBE / join / room request on the server: the caller may subscribe only to destinations they own or belong to (`/user/queue/*` resolved by the server, group channels after a membership check). Default-deny: an unknown destination is refused.
- Treat every client-to-server handler (`@MessageMapping`, `@SubscribeMessage`, `socket.on("event")`) like an HTTP endpoint: an explicit auth rule, a role check, an ownership / membership check (category 32), and DTO validation (category 21). Remove handlers nothing uses.
- The sender is the authenticated principal, never a `from` / `senderId` / `email` field in the message body.
- No client-callable broadcast: only server code may publish to a topic everyone is subscribed to.
- Tenant boundaries apply: a company-wide channel includes only that company's users, checked at subscribe time.
- Rate-limit messages per connection and per user, and cap message size.
- Review real-time code in every auth change (new user type, new portal, new identity key). It is the path most often forgotten.
- Test: connect as user A and subscribe to user B's queue, another tenant's topic and a made-up destination; send a message with B's id as sender; broadcast to a global topic. Each one is refused, and the denial is logged (category 46).

## Correct pattern

```typescript
@WebSocketGateway()
export class NotificationsGateway implements OnGatewayConnection {
  async handleConnection(socket: Socket) {
    const caller = await this.auth.verify(socket.handshake.auth.token); // throws -> disconnect
    socket.data.caller = caller;
    socket.join(`user:${caller.userType}:${caller.userId}`);            // server picks the room
  }

  @SubscribeMessage("joinGroup")
  async joinGroup(@ConnectedSocket() s: Socket, @MessageBody() dto: JoinGroupDto) {
    const { caller } = s.data;
    if (!(await this.groups.isMember(dto.groupId, caller))) throw new WsException("Forbidden");
    s.join(`group:${caller.companyId}:${dto.groupId}`);
  }
}

this.server.to(`user:${recipient.userType}:${recipient.userId}`).emit("notification", payload);
```

## Bad pattern

```typescript
socket.join(socket.handshake.query.room as string);                // BAD: client picks any room
this.server.to(`user:${dto.email}`).emit("notification", payload); // BAD: email alone; two portals collide
@SubscribeMessage("chat")
send(@MessageBody() msg) { this.server.to(msg.to).emit("chat", { from: msg.from, text: msg.text }); } // BAD: sender from body, no membership check
```
