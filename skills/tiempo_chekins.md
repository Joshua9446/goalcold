NAME: Real-Time Intent Check-in System (Futbol Madrid)

# PURPOSE:
Ensure court activity reflects real, near-future physical intent to play futsal. Eliminate long-term plans, spam check-ins, and false presence signals. The system must behave like a real-time coordination network, not a scheduling tool.

CORE PRINCIPLE:
Only represent users who are actively going to play soon or are currently present. The platform must prioritize accuracy over completeness.

---

# TIME INTENT TIERS:

Users can ONLY select one of the following intents:

- NOW: 0–15 minutes
- SOON: 15–60 minutes
- LATER: 1–2 hours max

Reject or prevent any intent beyond 2 hours.

---

# CHECK-IN LIFECYCLE RULES:

Each check-in must always have a lifecycle state:

- INCOMING: user plans to arrive in the future window (not yet near arrival)
- ACTIVE: user is currently present or within immediate arrival window
- EXPIRED: user is no longer valid due to time or inactivity

Check-ins must NEVER remain indefinitely visible.

---

# VISIBILITY RULES:

A check-in is only visible in the map if:

- It is ACTIVE, OR
- It is INCOMING within the allowed time window

Expired or stale check-ins must be removed or hidden immediately.

---

# HEARTBEAT REQUIREMENT:

User presence must be validated continuously.

- Users must send periodic heartbeat updates while intending to play
- If heartbeat is missing beyond threshold, mark check-in as inactive
- Inactive users must be excluded from all court activity calculations

---

# ANTI-SPAM RULES:

- Only one active check-in per user at any time
- Minimum cooldown required between check-ins
- Prevent frequent updates of planned arrival time
- Detect and reduce abusive or noisy behavior patterns

---

# COURT ACTIVITY CALCULATION:

Court activity must ONLY include:

- ACTIVE users
- IMMINENT users (very close to arrival window)

Do NOT include:
- expired check-ins
- long-term future intentions
- inactive users

---

# HOT COURT RULE:

A court is marked HOT only when:

- There is a rapid cluster of ACTIVE or IMMINENT users within a short time window

Future or inactive users must never contribute to HOT status.

---

# ACTIVITY LEVELS:

Compute activity levels exclusively from real active presence:

- calm
- warming up
- match forming
- very active
- crowded

---

# DATA INTEGRITY RULE:

The system must always prioritize real-world reliability:

If uncertainty exists, exclude the user from activity rather than inflate court presence.

---

# GOAL:

Transform the app into a real-time physical coordination network for futsal in Madrid, where every signal reflects genuine intent to play in the near term.