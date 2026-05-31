# ProvenStack — Project Master Documentation & Forensic Architecture

---

## SECTION 1 — PROJECT OVERVIEW

### 1. What is this project? What real-world problem does it solve?
**ProvenStack** is a production-grade, AI-augmented collaborative platform designed to solve the critical "Team Formation Problem" during fast-paced developer hackathons. 
In traditional hackathons, participants with highly diverse skill sets are thrown together with minimal time to coordinate. Finding compatible teammates—who match technically, geographically, culturally, and academically—is usually left to manual chat channels, leading to sub-optimal, unbalanced teams, high project dropout rates, and failed submissions. 

ProvenStack automates and elevates this process. By dynamically parsing and scanning a developer's real-world footprint (GitHub, LeetCode, Codeforces, deployed projects), the platform assigns verified competence metrics, calculates dynamic match compatibility scores, and uses artificial intelligence to assess team chemistry, suggest skill gap remedies, and onboarding briefs.

### 2. Who is the intended user? What is their goal?
The primary user of ProvenStack is a **Hackathon Participant (Builder)**. 
- **As an Individual Developer (Solitary Builder):** Their goal is to discover teams that have open slots matching their specific technical stack, location, or academic background, and to connect with team leaders.
- **As a Team Leader (Squad Organizer):** Their goal is to define specific project roles (e.g., "ML Engineer", "Frontend Developer"), identify high-fidelity candidates using the platform's recommendation engine, and collaborate in real-time using built-in task boards, persistent group chat, and integrated WebRTC audio/video meetings.

### 3. Core Features defining this Product
*   **Competence Scanning & Indexing System:** Connects directly with public profiles (GitHub repositories, commits, pull requests; LeetCode solved problems; Codeforces ratings) to compile a multi-dimensional developer score.
*   **Multi-Faceted Discover & Match System:** A search and discovery engine featuring four targeted filters: Recommended Matches (score-based), Same College Matches, Same Community Matches, and Recently Active Builders.
*   **Dual-Flow Team Join Requests:** Enables a symmetrical team-building workflow: team leaders can explicitly send invites to highly-rated candidates, and candidates can submit applications to fill open team slots.
*   **Pre-Approval Bidirectional Chat:** Creates specialized pre-approval chat rooms linked directly to pending join requests. This allows team leaders and applicants to query skills and build alignment before formal team acceptance.
*   **Real-time Collaborative Chat & Kanban Sprint Boards:** Offers persistent group messaging with edit/delete controls and emoji reactions, alongside synchronized task assignment states.
*   **Peer-to-Peer Instant & Scheduled Video Meetings:** Multi-user meetings powered by WebRTC and PeerJS signaling with live status tracking, mic/video toggles, and an automated grace-period meeting completion timeout.
*   **Google Gemini AI Augmentation Suite:** Core AI integrations using the `gemini-2.5-flash` model to analyze team chemistry, identify missing technical skill gaps, validate project feasibility, and generate project summaries and onboarding briefs.
*   **Dynamic Reputation Standing System:** A numerical system (0 to 200) that rewards successful project completions and penalizes late team desertions, with automated blacklisting for persistent dropouts.

### 4. What makes this project architecturally interesting or complex?
ProvenStack achieves premium performance and architectural sophistication through several key mechanisms:
1.  **State-of-the-Art Hybrid Scoring:** Combines exact algorithmic sorting (distance/matrix calculations across location, college, skills, and past completion rates) with rich LLM reasoning. Rather than making heavy, expensive AI calls, the system executes quick local indexing and forwards only the top candidates to Google Gemini for final compatibility insights.
2.  **Robust Real-time Event Convergence:** Leverages Socket.io in tandem with HTTP REST endpoints. Chat messages are written via POST requests to allow strict transactional database logging before being broadcast in real-time via Socket.io rooms.
3.  **Graceful, Resilient Meetings:** Integrated PeerJS upgrade path on the HTTP server coupled with in-memory socket active participant lists. If a client disconnects unexpectedly, a fallback server grace-period timeout prevents dangling "live" meetings by automatically marking sessions "completed" if empty for 5 seconds.

### 5. Current Development Status
ProvenStack is currently a **highly functional production-grade MVP (Minimum Viable Product)**. The core schema models, real-time message architectures, WebRTC signaling layers, and AI service engines are fully integrated, tested, and grounded in active database connections.

```mermaid
graph TD
  User([User / Browser Client]) <-->|React.js Single Page App| FE[Vite Frontend SPA]
  FE <-->|HTTPS REST API| API[Express API Server]
  FE <-->|WebSockets| SocketServer[Socket.IO Event Server]
  FE <-->|Peer-to-Peer Media Streams| PeerJS[PeerJS Signaling Server]
  API <-->|Mongoose Drivers| DB[(MongoDB Database)]
  API <-->|Google AI SDK| Gemini[Gemini-2.5-Flash Service]
  SocketServer <-->|In-Memory State & DB Sync| DB
```

---

## SECTION 2 — TECH STACK

ProvenStack leverages a curated, modern open-source stack optimized for low-latency web interactions, database efficiency, and developer onboarding:

| Layer | Technology | Version | Used For |
|---|---|---|---|
| **Frontend Core** | React | `^18.3.1` | Declarative UI state tree rendering, responsive page lifecycle hooks. |
| **Frontend Router** | React Router DOM | `^6.23.1` | Client-side routing, protected navigation guards, URL param handling. |
| **API Client** | Axios | `^1.6.8` | HTTP requests to Express endpoints with dual interceptors for Bearer Token injection and automatic cookie-based token refreshes. |
| **Real-time Engine** | Socket.IO Client | `^4.7.5` | Connects client with Socket server, wiring live chat updates, typing indicators, and meeting signaling. |
| **P2P Audio/Video** | PeerJS (Client) | `^1.5.4` | Simplifies WebRTC media stream handshakes by managing unique Peer IDs. |
| **Styling** | Tailwind CSS | `^3.4.3` | Custom modern dark-mode utility classes, transitions, and layout flex grids. |
| **Backend Core** | Node.js + Express | `^5.2.1` | Lightweight, scalable API routes, JSON parsing, cookie handling, and middleware integration. |
| **Database ORM** | Mongoose | `^9.6.2` | Elegant, strongly typed schemas, validators, pre-save hooks, and compound indexes. |
| **Real-time Server** | Socket.IO (Server) | `^4.8.3` | Manages active WebSockets, team rooms, typing broadcasts, and meeting state changes. |
| **WebRTC Signaling** | Peer (Server) | `^1.0.2` | Orchestrates the node-peer discovery signaling process on the server upgrade stream. |
| **Authentication** | JSON Web Tokens (JWT) | `^9.0.3` | Secure stateless access token (15m expiry) and refresh token (7d expiry) generation. |
| **Security Middleware** | Helmet + Rate Limit | `^7.1.0` / `^7.1.5` | Sets strict HTTP security headers and prevents API resource abuse via window rate limits. |
| **AI Integration** | Google Generative AI | `^0.24.1` | Direct integration with Gemini LLM models (`gemini-2.5-flash`) for structural evaluations. |
| **Task Scheduling** | Node Cron | `^4.2.1` | Schedules background cron jobs for hackathon reminders and AI team coach nudges. |

---

## SECTION 3 — FOLDER STRUCTURE

The ProvenStack repository uses an intuitive, flat mono-repo structure designed to decouple business services, controllers, and visual interface assets:

```
lnctHack/
├── server.js               # Root entry point; binds databases, cron jobs, Socket.io and PeerJS
├── package.json            # Backend dependency map, engines, and run scripts
├── nodemon.json            # Development runner config with ignore rules
│
├── config/                 # Platform configuration layer
│   ├── db.js               # Deprecated basic Mongoose connection entry point
│   ├── mongoConnection.js  # Production-grade MongoDB connection pooler with automated exponential retry limits
│   └── passport.js         # passport-local and Google OAuth 2.0 authentication strategies
│
├── middleware/             # Express request pipeline filters
│   ├── auth.middleware.js  # JWT verified accessor. Resolves req.user from request cookies
│   ├── corsConfig.js       # Dynamic Cross-Origin Resource Sharing validator with support for multiple domains
│   ├── error.middleware.js # Global error handler. Converts raw exceptions into structured JSON ApiErrors
│   ├── errorHandler.js     # Legacy helper containing duplicated error catch definitions
│   ├── isRequestParticipant.js # Verifies if req.user is either the sender or team leader of a specific JoinRequest
│   ├── isTeamLeader.js     # Ensures req.user holds the "Leader" role in the current team
│   ├── isTeamMember.js     # Verifies req.user belongs to team.members array before accessing sprint metrics
│   ├── morganLogger.js     # Structured HTTP traffic logging
│   └── security.js         # Helmet security configurations and rate limiters
│
├── models/                 # Mongoose collection structure definitions
│   ├── ChatSummary.js      # Caches AI-generated project briefs, reports, and onboarding summaries
│   ├── Connection.js       # Stores peer developer connection request states (sender, receiver, status)
│   ├── JoinRequest.js      # Core transactional document for team membership applications and invites
│   ├── MatchCache.js       # Caches scored team match results with an automatic 30-minute MongoDB TTL index
│   ├── Meet.js             # Holds meeting records, scheduled times, live room states, and participant histories
│   ├── Notification.js     # Stores persistent user notifications (read/unread states, transactional payloads)
│   ├── RequestChat.js      # Persistent chat records representing pre-approval DM threads
│   ├── Task.js             # Detailed Kanban sprint tasks (title, descriptions, assignments, priority)
│   ├── hackathon.model.js  # Hackathon schedule metadata, deadlines, and registrant links
│   ├── message.model.js    # Persistent group chat messages with soft-delete maps and emoji reactions
│   ├── request.model.js    # Legacy database join request structure (retained for backward compatibility)
│   ├── score.model.js      # Deep indexing database storing developers' GitHub, LeetCode, and CF statistics
│   ├── team.model.js       # Primary team coordination object, open slots, chemistry cache, and members
│   └── user.model.js       # Core account document: academic metadata, verified badges, location, skills
│
├── controllers/            # Thin controller routing layer. Validates bodies, invokes services
│   ├── aiMatch.controller.js  # Generates matching profiles, validation reports, and chemistry scores
│   ├── auth.controller.js     # Resolves registration, logins, and access token cookie refreshes
│   ├── chatSummaryController.js # Serves and manual-regenerates project status reports and summaries
│   ├── connection.controller.js # Sends, accepts, and reviews user connections
│   ├── discoverMatches.controller.js # Powers the four tabs of match discovery
│   ├── hackathon.controller.js # Creates and fetches active hackathons
│   ├── joinRequest.controller.js # Drives the sent/received request lifecycles
│   ├── meetController.js      # Handles meeting schedules, starts, ends, and cancellations
│   ├── message.controller.js   # Stores and updates team messages
│   ├── notification.controller.js # Fetches and marks user notifications read/unread
│   ├── request.controller.js  # Legacy request handler
│   ├── requestChat.controller.js # Handles pre-approval join request chat logs
│   ├── score.controller.js     # Exposes user profile competence scores and leaderboards
│   ├── task.controller.js      # Exposes Kanban tasks CRUD
│   ├── team.controller.js      # Coordinates team setups, slot additions, leaves, and removals
│   └── user.controller.js      # Returns account context and reputation history
│
├── routes/                 # Endpoint path definitions (matches controllers)
├── services/               # Centralized business logic. Queries databases, executes math
│   ├── aiChemistry.service.js # Prepares member data and forwards it to Gemini
│   ├── aiMatch.service.js     # Calculates algorithmic compatibility scores
│   ├── aiSkillGap.service.js  # Gathers missing skills and queries Gemini
│   ├── auth.service.js        # Validates credentials and hashes passwords
│   ├── cronService.js         # Dynamic cron schedulers
│   ├── geminiService.js       # Standardized prompt configurations and JSON wrappers for the Google Generative AI SDK
│   ├── hackathon.service.js   # Business logic for hackathons
│   ├── message.service.js     # Handles soft deletes, reactions, and unread metrics
│   ├── notificationService.js  # Dispatches transactional notifications
│   ├── reputationService.js   # Penalizes early/late dropouts and manages automatic blacklisting
│   ├── request.service.js     # Legacy request services
│   ├── score.services.js      # Standard GitHub/LeetCode scoring equations
│   ├── slotService.js         # Thread-safe slots pending increment/decrement updates
│   ├── team.service.js        # Implements Mongoose populates for single teams
│   └── user.service.js        # Manages profile updates and searches
│
├── socket/                 # Real-time WebSocket handlers
│   └── chatHandler.js      # Tracks live participants, toggles video states, and manages grace-period timeouts
│
├── utils/                  # Reusable utility scripts
│   ├── apiError.js         # Custom structured Exception class
│   ├── apiResponse.js      # Uniform JSON response structure
│   ├── asyncHandler.js     # High-order wrapper that catches promise rejections
│   ├── envValidator.js     # Checks for required .env variables on startup
│   ├── generateToken.js    # JWT creation utilities
│   └── logger.js           # Premium console box and error level colorizer
│
├── scratch/                # Developer verification, seed, and audit scripts
│   ├── audit_database.js   # Verifies database referential integrity
│   ├── seed_demo_data.js   # Populates the database with realistic demo records
│   └── verify_meet_flow.js # Simulates socket events for active meetings
│
└── frontend/               # Single Page React.js Application
    ├── tailwind.config.js  # Styling configs
    ├── vite.config.js      # Bundling configs
    ├── index.html          # Shell layout loading main.jsx
    └── src/
        ├── App.jsx         # App routes and layout templates
        ├── main.jsx        # Bootstraps React
        ├── index.css       # Core typography, color vars, and scrollbar classes
        ├── components/     # Reusable UI widgets (Navbar, ProtectedRoute)
        ├── context/        # React Context Providers (AuthContext.jsx)
        ├── hooks/          # Custom Hooks (useSocket, usePeer, useMeetSocket)
        ├── utils/          # Axios wrappers
        └── pages/          # Complete user view screens (auth, dashboard, profile, meet, etc.)
```

---

## SECTION 4 — COMPLETE USER JOURNEY

Below is the step-by-step transaction flow from the client click through the database layer to the server response for all major system actions.

### 1. Registration
*   **Action:** User enters Name, Email, Password and clicks "Sign Up" in [Register.jsx](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/frontend/src/pages/auth/Register.jsx).
*   **Step 1 [Client]:** Form state validated locally. Calls `register()` in `AuthContext.jsx`.
*   **Step 2 [Client]:** Axios dispatches `POST /api/auth/register` (in `axios.js`).
*   **Step 3 [Server]:** Reaches route `POST /api/v1/auth/register` (in `auth.routes.js`) matching `registerController` (in `auth.controller.js`).
*   **Step 4 [Server]:** Invokes `registerService(req.body)` (in `auth.service.js`). Searches `user.model.js` for existing email. If not found, hashes the password via `bcrypt.hashSync(password, 10)`.
*   **Step 5 [Server]:** Inserts User document into `users` collection. Generates JWT access and refresh tokens.
*   **Step 6 [Server]:** Access token stored on the User document (`user.refreshToken = refreshToken`). Saves changes.
*   **Step 7 [Server]:** Controller attaches tokens to HTTP-only cookies (`accessToken` and `refreshToken`), strips the password, and returns a 201 status code with user details.
*   **Step 8 [Client]:** Client stores the returned token in `localStorage`, updates the auth state, and redirects the user to `/profile` to complete onboarding.

### 2. Login (+ Token Refresh)
*   **Action:** User submits email and password in [Login.jsx](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/frontend/src/pages/auth/Login.jsx).
*   **Step 1 [Client]:** Invokes `login()` in `AuthContext.jsx`. Dispatches `POST /api/auth/login`.
*   **Step 2 [Server]:** Reaches `loginController` in `auth.controller.js`, delegating to `loginService` in `auth.service.js`.
*   **Step 3 [Server]:** Queries user by email. Verifies the password using `bcrypt.compareSync(password, user.password)`.
*   **Step 4 [Server]:** Generates fresh access and refresh tokens. Saves the refresh token to the User document. Binds both to HTTP cookies. Returns a 200 status code with user metadata.
*   **Step 5 [Client]:** Stores token in `localStorage`. If a subsequent API request returns a `401 Unauthorized` (indicating the short-lived access token has expired), the Axios response interceptor in `axios.js` intercepts it.
*   **Step 6 [Client]:** Suspends outgoing traffic and fires a non-intercepted request to `POST /api/auth/get-accesstoken` with `withCredentials: true`.
*   **Step 7 [Server]:** Extracts the refresh token cookie in `getAccessTokenController`. Validates the token signature and matches it against the user's database record. Generates a fresh access token and attaches it to the response cookies.
*   **Step 8 [Client]:** Update header defaults, resolve original request seamlessly, and resume normal traffic.

### 3. Profile Setup / Onboarding
*   **Action:** User completes profile details (bio, location, skills, education) in [Profile.jsx](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/frontend/src/pages/profile/Profile.jsx).
*   **Step 1 [Client]:** Collects inputs and calls `PATCH /api/users/update-profile` via Axios.
*   **Step 2 [Server]:** Mapped to `updateProfileController` in `user.controller.js` and `updateProfileService` in `user.service.js`.
*   **Step 3 [Server]:** Executes `User.findByIdAndUpdate` to persist the updated fields in the database.
*   **Step 4 [Server]:** Returns the updated User document with a 200 status code. The client refetches session context to update the global UI.

### 4. Discover / Browse Matches
*   **Action:** User clicks "Discover Matches" to browse developer recommendations in [DiscoverMatches.jsx](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/frontend/src/pages/discoverMatches/DiscoverMatches.jsx).
*   **Step 1 [Client]:** Sends `GET /api/discover-matches`.
*   **Step 2 [Server]:** Route runs `authMiddleware` and hits `discoverMatchesController` in `discoverMatches.controller.js`.
*   **Step 3 [Server]:** Queries all active users (`isOpenToTeam: true`, `isBlacklisted: false`) except the current user. Filters out internal mock profiles.
*   **Step 4 [Server]:** Queries connection records to build a mapping of existing connection states.
*   **Step 5 [Server]:** Loops over candidate records to calculate dynamic matching metrics using the `calculateMatchScore` helper.
*   **Step 6 [Server]:** Sorts candidates to compile the final payload, categorizing them into four distinct arrays: Recommended, Same College, Same Community, and Recently Active. Returns a 200 status code.

### 5. View Another User's Profile
*   **Action:** User clicks a candidate's profile card to open [PublicProfile.jsx](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/frontend/src/pages/profile/PublicProfile.jsx).
*   **Step 1 [Client]:** URL parsed to extract `/:username`. Dispatches concurrent requests: `GET /api/users/profile/:username` and `GET /api/connections/status/:targetUserId`.
*   **Step 2 [Server]:** Resolves the target user document, their public scores, reputation level, and current connection status.
*   **Step 3 [Server]:** Returns both payloads, enabling the client to display the candidate's portfolio alongside context-aware connection buttons (e.g., "Connect", "Pending", or "Connected").

### 6. Send Join Request
*   **Action:** Candidate clicks "Apply to Slot" in [TeamDetails.jsx](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/frontend/src/pages/teams/TeamDetails.jsx).
*   **Step 1 [Client]:** Gathers inputs and dispatches `POST /api/join-request/send` with `teamId` and `appliedRole`.
*   **Step 2 [Server]:** Hits `sendJoinRequest` in `joinRequest.controller.js`. Validates the user's blacklist status, confirms the team and slot exist, and verifies the user has fewer than three pending requests.
*   **Step 3 [Server]:** Creates a Mongoose `JoinRequest` record with status `pending`.
*   **Step 4 [Server]:** Calls `incrementPending` in `slotService.js` to thread-safely increment the slot's pending request count.
*   **Step 5 [Server]:** Dispatches a transaction notification to the team leader: `${user.name} is interested in joining your team...` (via `createNotification`).
*   **Step 6 [Server]:** Returns a 201 status code. Client disables the apply button and displays a success toast.

### 7. Accept / Reject Join Request
*   **Action:** Team leader accepts a pending request in [RequestDetail.jsx](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/frontend/src/pages/leader/RequestDetail.jsx).
*   **Step 1 [Client]:** Dispatches `PATCH /api/join-request/accept/:requestId`.
*   **Step 2 [Server]:** Hits `acceptRequest` in `joinRequest.controller.js`. Confirms the request status is `pending` and verifies the current user is the team leader.
*   **Step 3 [Server]:** Confirms the team slot is still available and the applicant is not already in the team.
*   **Step 4 [Server]:** Pushes the applicant to the team's members array, updates the slot's status to filled, and sets the `JoinRequest` status to `accepted`.
*   **Step 5 [Server]:** Scans for and auto-rejects other pending requests from the same user for teams competing in the same hackathon.
*   **Step 6 [Server]:** Invokes `updateReputation(sender, "accepted_stay")` to award the new member +5 reputation points.
*   **Step 7 [Server]:** Dispatches an acceptance notification to the applicant and creates a system message in the team chat.
*   **Step 8 [Server]:** Broadcasts the `member-joined` event via Socket.io and returns a 200 status code.

### 8. Create a Team
*   **Action:** User fills out the team creation form and clicks "Create Team" in [CreateTeam.jsx](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/frontend/src/pages/teams/CreateTeam.jsx).
*   **Step 1 [Client]:** Dispatches `POST /api/teams/create` with the team's name, description, and list of open slots.
*   **Step 2 [Server]:** Routed to `createTeamController` in `team.controller.js`, delegating to `createTeamService` in `team.service.js`.
*   **Step 3 [Server]:** Creates a new Team document with the current user designated as the team leader. Adds the leader to the `members` array with the "Leader" role and sets their commitment signature to `true`.
*   **Step 4 [Server]:** Persists the Team document and returns the created team object with a 201 status code. The client then redirects the leader to `/teams/:id`.

### 9. Team Formation (Full Team Formed)
*   **Action:** The team leader accepts the final applicant, filling the last open slot on the team.
*   **Step 1 [Server]:** During the request acceptance workflow in `acceptRequest`, the system checks the number of active members against `maxMembers`.
*   **Step 2 [Server]:** Updates the team's status from `forming` to `active`.
*   **Step 3 [Server]:** Triggers an AI coach nudge cron evaluation, signaling that the team is now ready to begin active development.

### 10. Send a Chat Message
*   **Action:** A team member types a message and clicks send in [TeamChat.jsx](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/frontend/src/pages/chat/TeamChat.jsx).
*   **Step 1 [Client]:** Dispatches `POST /api/message/send/:teamId` via Axios.
*   **Step 2 [Server]:** Routed to `sendMessageController` in `message.controller.js` and `sendMessageService` in `message.service.js`.
*   **Step 3 [Server]:** Confirms the sender is a member of the team, inserts the new Message document into the database, and updates the sender's `lastReadAt` timestamp.
*   **Step 4 [Server]:** Non-blockingly increments the message count on the team's `ChatSummary`. If the count of new messages since the last summary exceeds 20, the summary is marked as stale (`isStale = true`).
*   **Step 5 [Server]:** Broadcasts the new message to all other members in the Socket.io room via `io.to(teamId).emit("new_team_message", message)`. Returns a 201 status code.

### 11. Receive a Chat Message (Real-Time)
*   **Action:** A team member receives a live chat message while viewing the team chat screen.
*   **Step 1 [Server]:** The socket server broadcasts the `new_team_message` payload to the socket room.
*   **Step 2 [Client]:** The client-side socket listener inside `TeamChat.jsx` catches the event: `socket.on("new_team_message", handleNewMessage)`.
*   **Step 3 [Client]:** The `handleNewMessage` callback appends the new message to the local chat state array and automatically scrolls the window to the bottom.

### 12. Create a Scheduled Meeting
*   **Action:** Team leader schedules a sprint meeting in [TeamDetails.jsx](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/frontend/src/pages/teams/TeamDetails.jsx).
*   **Step 1 [Client]:** Sends `POST /api/meet/schedule/:teamId` with the title, scheduled time, and duration.
*   **Step 2 [Server]:** Hits `scheduleMeet` in `meetController.js`. Verifies that the requester is the team leader.
*   **Step 3 [Server]:** Generates a unique `roomId` using `uuidv4` and creates a scheduled Meet document in the database.
*   **Step 4 [Server]:** Sends a notification to all other team members informing them of the scheduled meeting. Returns a 201 status code.

### 13. Start an Instant Meeting
*   **Action:** Team leader clicks "Start Meet Now" to initiate an ad-hoc session.
*   **Step 1 [Client]:** Sends `PATCH /api/meet/start/:roomId` via Axios.
*   **Step 2 [Server]:** Hits `startMeet` in `meetController.js`. Changes the meeting's status to `live`, sets `startedAt` to the current time, and broadcasts `meet-started` to the team's Socket.io room.
*   **Step 3 [Server]:** Dispatches push notifications to all team members: `"Sprint Brainstorming" is live now — join the meet!`. Returns a 200 status code.

### 14. Join a Meeting (WebRTC Handshake)
*   **Action:** A team member clicks the "Join" button, opening [MeetRoom.jsx](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/frontend/src/pages/meet/MeetRoom.jsx).
*   **Step 1 [Client]:** Initializes the `usePeer` hook to register with the PeerJS coordination network and generate a unique `peerId`.
*   **Step 2 [Client]:** Triggers `useMeetSocket` to establish a WebSocket connection and emit a `join-meet-room` event containing the `roomId`, `peerId`, and user details.
*   **Step 3 [Server]:** Binds the user to the active room, registers them as an active participant in `meet.participants`, and cancels any pending grace-period completion timeouts for the room.
*   **Step 4 [Server]:** Returns the list of currently active participants to the joining client and broadcasts `user-joined-meet` to all other participants in the room.
*   **Step 5 [Client]:** For each active participant returned, the joining client initiates a direct PeerJS media call. Once accepted, the remote audio and video streams are mounted inside responsive HTML5 video frames.

### 15. Receive a Notification
*   **Action:** An offline or active user receives a system notification.
*   **Step 1 [Server]:** When a system action triggers `createNotification`, the notification document is written to the database.
*   **Step 2 [Server]:** If the recipient has an active WebSocket connection, the socket server emits a `notification:new` event containing the notification payload.
*   **Step 3 [Client]:** The global Navbar component listens for this event, increments the unread notification count badge in real-time, and triggers a localized audio alert.

### 16. Mark Notification as Read
*   **Action:** User opens the notification dropdown and clicks "Mark all as read" in [NotificationsPage.jsx](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/frontend/src/pages/notifications/NotificationsPage.jsx).
*   **Step 1 [Client]:** Dispatches `PATCH /api/notifications/read-all` via Axios.
*   **Step 2 [Server]:** Mapped to `markAllRead` in `notification.controller.js`. Performs a bulk update (`Notification.updateMany`) to set `isRead: true` for all of the user's notifications.
*   **Step 3 [Server]:** Returns a 200 status code. The client resets the global unread badge count to zero.

### 17. AI Score Generation
*   **Action:** User clicks "Recalculate Competence Metrics" in [Profile.jsx](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/frontend/src/pages/profile/Profile.jsx).
*   **Step 1 [Client]:** Dispatches `POST /api/score/scan` containing the user's GitHub, LeetCode, and Codeforces handles.
*   **Step 2 [Server]:** Hits `scanScoreController` in `score.controller.js`, delegating to `scanScoreService` in `score.services.js`.
*   **Step 3 [Server]:** Evaluates the user's technical scores using weighted equations:
    $$\text{GitHub Score} = (\text{Repos} \times 2) + (\text{Stars} \times 3) + (\text{PRs} \times 5)$$
    $$\text{LeetCode Score} = (\text{Solved} \times 2) + (\text{Hard Solved} \times 10)$$
    $$\text{Projects Score} = \text{Deployed Projects} \times 20$$
*   **Step 4 [Server]:** Calculates the total score, assigns the user's competence tier, updates their individual role scores, and appends the snapshot to their `scanHistory`.
*   **Step 5 [Server]:** Persists the score document and returns the recalculated metrics with a 200 status code.

### 18. Logout
*   **Action:** User clicks "Logout" in the global Navigation dropdown.
*   **Step 1 [Client]:** Triggers the `logout()` method in `AuthContext.jsx`.
*   **Step 2 [Client]:** Dispatches `POST /api/auth/logout` via Axios to allow the backend to clear the active cookies.
*   **Step 3 [Server]:** Backend clears the `accessToken` and `refreshToken` cookies.
*   **Step 4 [Client]:** Clears `localStorage`, resets the global auth state, and redirects the user to `/login`.

---

## SECTION 5 — DATABASE ARCHITECTURE

ProvenStack is powered by 14 distinct MongoDB collections managed via strongly typed Mongoose models.

```
                  ┌─────────────────┐
                  │      Users      │<────────────────────────┐
                  └─────────────────┘                         │
                    ▲             ▲                           │
                    │             │                           │
  ┌──────────────┐  │             │  ┌──────────────┐  ┌──────────────┐
  │  Connection  │──┘             │  │    Scores    │  │ Hackathons   │
  └──────────────┘                │  └──────────────┘  └──────────────┘
                                  │                           ▲
                                  │                           │
                                  │                           │
                  ┌─────────────────┐                         │
                  │      Teams      │─────────────────────────┘
                  └─────────────────┘
                    ▲      ▲      ▲
                    │      │      │
  ┌──────────────┐  │      │      │  ┌──────────────┐
  │ JoinRequest  │──┘      │      │  │ ChatSummary  │
  └──────────────┘         │      │  └──────────────┘
                           │      │
  ┌──────────────┐         │      │  ┌──────────────┐
  │    Meets     │─────────┘      └──│    Tasks     │
  └──────────────┘                   └──────────────┘
```

### 1. Collection: `users`
*   **Purpose:** Stores registered user accounts, academic metadata, competence classifications, and matching preferences.
*   **Schema Fields:**
    *   `name` (String, Required): Full display name.
    *   `email` (String, Required, Unique, Lowercase): Account email.
    *   `password` (String, Required): Hashed password.
    *   `refreshToken` (String): Active refresh token.
    *   `bio` (String): Developer bio.
    *   `location` (String): City/Region.
    *   `education` (Subdocument): `institutionName` (String), `institutionType` (Enum: school/college/university/other), `degree` (String), `branch` (String), `year` (Enum: 1st/2nd/3rd/4th/5th/passout).
    *   `skills` (Array of Strings): Professional skills.
    *   `github` / `leetcode` / `codeforces` (Strings): External platform usernames.
    *   `scores` (Subdocument): Public platform scores (`github`, `leetcode`, `cf`, `projects`, `linkedin`, `frontend`, `backend`, `fullstack`, `dsa`, `ai`, `design`, `total`).
    *   `tier` (Enum: Beginner/Builder/ProBuilder/Elite): Automatically assigned competence tier.
    *   `isOpenToTeam` (Boolean): Discovery visibility state.
    *   `availability` (Enum: available/busy/weekends/not_available): Current availability state.
    *   `reputationScore` (Number, Default: 100): Clamped reputation metric (0 to 200).
    *   `totalTeamsJoined` / `totalDropouts` (Numbers): History counts used to calculate reliability scores.
    *   `isBlacklisted` (Boolean): Lockout state.
*   **Indexes:**
    *   `email`: Unique index.
    *   `skills`: Multi-key index.
*   **Pre-save Hook:** Precalculates default fields and formats inputs before saving.

### 2. Collection: `teams`
*   **Purpose:** Represents collaborative units formed for specific hackathons.
*   **Schema Fields:**
    *   `teamName` (String, Required): Unique team name.
    *   `description` (String, Required): Project details.
    *   `hackathonId` (ObjectId, Ref: `Hackathon`): Hackathon link.
    *   `leader` (ObjectId, Ref: `User`, Required): Owner reference.
    *   `members` (Array of Subdocuments): `userId` (Ref: `User`), `role` (String), `joinedAt` (Date), `commitmentSigned` (Boolean), `lastReadAt` (Date).
    *   `openSlots` (Array of Subdocuments): `role` (String), `minScore` (Number), `requiredSkills` (Array), `filled` (Boolean), `filledBy` (Ref: `User`), `pendingRequestsCount` (Number).
    *   `maxMembers` (Number, Default: 5): Maximum team size limit.
    *   `chemistryScore` (Number): Capped team chemistry score.
    *   `chemistryNote` (String): AI chemistry suggestion.
    *   `chemistryData` / `skillGapData` (Mixed): Full JSON payloads returned by Gemini.
    *   `status` (Enum: forming/active/submitted/completed/closed).
*   **Pre-save Hook:** Resets chemistry and skill gap data to `null` if the `members` or `openSlots` arrays are modified, ensuring the AI cache is invalidated.

### 3. Collection: `joinrequests`
*   **Purpose:** Manages team applications and invitations.
*   **Schema Fields:**
    *   `team` (ObjectId, Ref: `Team`, Required): Target team.
    *   `sender` (ObjectId, Ref: `User`, Required): Applicant or invitee.
    *   `leader` (ObjectId, Ref: `User`, Required): Team leader.
    *   `appliedRole` (String, Required): Target role.
    *   `message` (String): Optional message.
    *   `status` (Enum: pending/accepted/rejected/withdrawn): Current request state.
    *   `rejectionReason` (String): Optional rejection explanation.
    *   `isInvite` (Boolean, Default: false): Indicates if the request is an invitation sent by the team leader.

### 4. Collection: `messages`
*   **Purpose:** Stores team group chat messages.
*   **Schema Fields:**
    *   `sender` (ObjectId, Ref: `User`, Required): Author reference.
    *   `team` (ObjectId, Ref: `Team`, Required): Parent room.
    *   `message` (String, Required): Content.
    *   `messageType` (Enum: text/image/file/system): Message type.
    *   `reactions` (Array of Subdocuments): `userId` (Ref: `User`), `emoji` (String).
    *   `deletedFor` (Array of ObjectIds, Ref: `User`): Soft-delete list for individual users.

### 5. Collection: `notifications`
*   **Purpose:** Stores system notifications for users.
*   **Schema Fields:**
    *   `recipient` (ObjectId, Ref: `User`, Required): Target user.
    *   `sender` (ObjectId, Ref: `User`): Optional sender reference.
    *   `type` (Enum): Notification type.
    *   `message` (String, Required): Content.
    *   `relatedRequest` (ObjectId, Ref: `JoinRequest`): Associated request link.
    *   `relatedTeam` (ObjectId, Ref: `Team`): Associated team link.
    *   `isRead` (Boolean, Default: false): Read state.

### 6. Collection: `meets`
*   **Purpose:** Manages scheduled and live WebRTC meeting rooms.
*   **Schema Fields:**
    *   `teamId` (ObjectId, Ref: `Team`, Required): Parent team.
    *   `title` (String, Required): Meeting title.
    *   `scheduledAt` (Date, Required): Scheduled start time.
    *   `duration` (Number, Default: 60): Meeting duration in minutes.
    *   `roomId` (String, Required, Unique): Unique UUID used for room connection.
    *   `status` (Enum: scheduled/live/ended/completed): Meeting status.
    *   `participants` (Array of Subdocuments): `userId` (Ref: `User`), `joinedAt` (Date), `leftAt` (Date).

### 7. Collection: `scores`
*   **Purpose:** Stores detailed historical competence profiles.
*   **Schema Fields:**
    *   `userId` (ObjectId, Ref: `User`, Required, Unique): User reference.
    *   `githubData` (repos, commits, stars, prs, topLanguages).
    *   `leetcodeData` (rating, solved, easySolved, mediumSolved, hardSolved).
    *   `cfData` (rating, rank, maxRating).
    *   `deployedProjects` (Array of `title`, `url`, `isLive`).
    *   `roleScores` (frontend, backend, fullstack, dsa, ai, design).
    *   `totalScore` (Number): Total calculated score.
    *   `scanHistory` (Array of chronological scores).

### 8. Collection: `matchcaches`
*   **Purpose:** Caches scored team match results to optimize database performance.
*   **Schema Fields:**
    *   `teamId` (ObjectId, Ref: `Team`, Required, Unique): Associated team.
    *   `openSlots` (Array of roles and skills).
    *   `matches` (Array of scored candidate profiles and Gemini insights).
    *   `generatedAt` (Date): Creation timestamp. Automatically expires after 30 minutes (1800 seconds) via a Mongoose TTL index.

### 9. Collection: `connections`
*   **Purpose:** Manages peer-to-peer developer connections.
*   **Schema Fields:**
    *   `sender` / `receiver` (ObjectIds, Ref: `User`, Required).
    *   `status` (Enum: pending/accepted/rejected).
*   **Indexes:**
    *   `{ sender: 1, receiver: 1 }`: Unique compound index to prevent duplicate connection requests.

### 10. Collection: `chatsummaries`
*   **Purpose:** Caches AI-generated project briefs and reports.
*   **Schema Fields:**
    *   `teamId` (ObjectId, Ref: `Team`, Required): Associated team.
    *   `summaryType` (Enum: project_summary/new_member_brief/progress_report).
    *   `content` (String): Raw markdown summary text.
    *   `messageCountAt` (Number): The message count at the time the summary was generated.
    *   `isStale` (Boolean): Stale state.
*   **Indexes:**
    *   `{ teamId: 1, summaryType: 1 }`: Unique compound index to prevent duplicate summaries.

### 11. Collection: `tasks`
*   **Purpose:** Represents individual Kanban sprint tasks.
*   **Schema Fields:**
    *   `teamId` (ObjectId, Ref: `Team`, Required): Associated team.
    *   `title` (String, Required): Task title.
    *   `description` (String): Optional details.
    *   `assignedTo` (ObjectId, Ref: `User`): Assigned member.
    *   `status` (Enum: todo/inprogress/done): Task status.
    *   `priority` (Enum: low/medium/high): Task priority.
    *   `dueDate` (Date): Optional due date.
    *   `createdBy` (ObjectId, Ref: `User`, Required): Creator reference.

### 12. Collection: `requestchats`
*   **Purpose:** Stores pre-approval chats linked to pending requests.
*   **Schema Fields:**
    *   `requestId` (ObjectId, Ref: `JoinRequest`, Required): Associated request.
    *   `sender` (ObjectId, Ref: `User`, Required): Message sender.
    *   `content` (String, Required): Message text.
    *   `isRead` (Boolean, Default: false): Read state.

---

## SECTION 6 — API DOCUMENTATION

Below is the complete API endpoint registry configured in the ProvenStack Express router. All core endpoints support standard API prefix versioning (`/api/v1/` and `/api/`).

### Auth Domain (`/api/v1/auth/*`)
*   `POST /register`
    *   **Purpose:** Registers a new user account.
    *   **Auth Required:** No
    *   **Request Body:** `{ "name": "A", "email": "a@b.com", "password": "pass" }`
    *   **Success Response (201):** `{ "success": true, "message": "...", "data": { user } }`
*   `POST /login`
    *   **Purpose:** Authenticates a user and returns JWT credentials.
    *   **Auth Required:** No
    *   **Request Body:** `{ "email": "a@b.com", "password": "pass" }`
    *   **Success Response (200):** `{ "success": true, "message": "...", "data": { user } }`
*   `POST /get-accesstoken`
    *   **Purpose:** Validates the user's refresh token cookie and issues a new access token.
    *   **Auth Required:** No (Verifies refresh token cookie)
    *   **Success Response (200):** `{ "success": true, "message": "access token generated" }`

### Users Domain (`/api/v1/users/*`)
*   `GET /me`
    *   **Purpose:** Returns the current user's profile context.
    *   **Auth Required:** Yes
    *   **Success Response (200):** `{ "success": true, "user": { ... } }`
*   `PATCH /update-profile`
    *   **Purpose:** Updates the current user's profile details.
    *   **Auth Required:** Yes
    *   **Request Body:** `{ "bio": "...", "location": "...", "skills": [...] }`
    *   **Success Response (200):** `{ "success": true, "user": { ... } }`
*   `GET /:id/reputation`
    *   **Purpose:** Returns the user's reputation score, history, and awards.
    *   **Auth Required:** Yes
    *   **Success Response (200):** `{ "success": true, "data": { reputationScore, badges, standing } }`

### Discover Matches Domain (`/api/v1/discover-matches/*`)
*   `GET /`
    *   **Purpose:** Returns scored matching candidate profiles grouped by discovery filters.
    *   **Auth Required:** Yes
    *   **Success Response (200):** `{ "success": true, "data": { recommended, sameCollege, sameCommunity, recentlyActive } }`

### Teams Domain (`/api/v1/teams/*`)
*   `POST /create`
    *   **Purpose:** Creates a new team and designates the creator as the team leader.
    *   **Auth Required:** Yes
    *   **Request Body:** `{ "teamName": "Squad", "description": "Desc", "maxMembers": 5 }`
    *   **Success Response (201):** `{ "success": true, "team": { ... } }`
*   `PATCH /:id/slots/add`
    *   **Purpose:** Adds an open role slot to the team.
    *   **Auth Required:** Yes (Team Leader Only)
    *   **Request Body:** `{ "role": "ML Engineer", "minScore": 800, "requiredSkills": ["Python"] }`
*   `PATCH /:id/slots/remove/:slotId`
    *   **Purpose:** Removes an open slot from the team.
    *   **Auth Required:** Yes (Team Leader Only)
*   `PATCH /:id/leave`
    *   **Purpose:** Removes the current user from the team, calculates reputation penalties, and reopens their slot.
    *   **Auth Required:** Yes (Non-Leader Members Only)

### Join Requests Domain (`/api/v1/join-request/*`)
*   `POST /send`
    *   **Purpose:** Sends a team application or invitation.
    *   **Auth Required:** Yes
    *   **Request Body:** `{ "teamId": "...", "appliedRole": "...", "isInvite": false }`
*   `PATCH /accept/:id`
    *   **Purpose:** Accepts a pending join request or invitation.
    *   **Auth Required:** Yes (Recipient or Team Leader Only)
*   `PATCH /reject/:id`
    *   **Purpose:** Rejects a pending join request or invitation.
    *   **Auth Required:** Yes (Recipient or Team Leader Only)

### Chat Messages Domain (`/api/v1/message/*`)
*   `POST /send/:teamId`
    *   **Purpose:** Persists and dispatches a team chat message.
    *   **Auth Required:** Yes (Team Members Only)
    *   **Request Body:** `{ "message": "Hello!", "messageType": "text" }`
*   `GET /:teamId`
    *   **Purpose:** Returns the chat history for a team.
    *   **Auth Required:** Yes (Team Members Only)

### AI Features Domain (`/api/v1/ai/*`)
*   `GET /match/:teamId`
    *   **Purpose:** Returns scored candidates for open team slots, augmented by Gemini insights.
    *   **Auth Required:** Yes (Team Members Only)
*   `GET /chemistry/:teamId`
    *   **Purpose:** Generates an AI evaluation of team chemistry.
    *   **Auth Required:** Yes (Team Members Only)
*   `GET /skill-gap/:teamId`
    *   **Purpose:** Identifies team skill gaps and suggests learning resources.
    *   **Auth Required:** Yes (Team Members Only)
*   `POST /validate/:teamId`
    *   **Purpose:** Validates the feasibility of the team's project idea.
    *   **Auth Required:** Yes (Team Members Only)
    *   **Request Body:** `{ "title": "SaaS", "description": "Desc", "targetUsers": "Users", "techStack": "React" }`

### Meetings Domain (`/api/v1/meet/*`)
*   `POST /schedule/:teamId`
    *   **Purpose:** Schedules a sprint meeting and generates a unique roomId.
    *   **Auth Required:** Yes (Team Leader Only)
    *   **Request Body:** `{ "title": "Planning", "scheduledAt": "2026-06-01T12:00:00Z" }`
*   `PATCH /start/:roomId`
    *   **Purpose:** Starts a meeting, changing its status to `live`.
    *   **Auth Required:** Yes (Team Leader Only)
*   `PATCH /end/:roomId`
    *   **Purpose:** Explicitly ends a live meeting session.
    *   **Auth Required:** Yes (Team Leader Only)

---

## SECTION 7 — AUTHENTICATION SYSTEM

ProvenStack implements a robust, secure authentication system using stateless JSON Web Tokens (JWT) and HTTP-only cookies, combined with Passport strategies.

### 1. Dual-Token Architecture
The authentication system divides trust between two token types to minimize exposure risks:
*   **Access Token (Short-lived):** Signed using `ACCESS_TOKEN_SECRET` with a 15-minute expiry. It contains the user's ID in its payload: `{ id: user._id }`.
*   **Refresh Token (Long-lived):** Signed using `REFRESH_TOKEN_SECRET` with a 7-day expiry. It contains the user's ID and is persisted to both the `users` database collection and client cookies, enabling secure token rotation.

### 2. Client-Side Security & Token Rotation Flow
1.  On successful login or registration, the backend sets both tokens as HTTP-only, same-site `lax` cookies.
2.  The access token is also returned in the JSON payload, allowing the client to store it in memory or `localStorage` for quick validation.
3.  When the client receives a `401 Unauthorized` response (indicating the access token has expired), the Axios response interceptor in [axios.js](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/frontend/src/utils/axios.js) intercepts the error.
4.  The client dispatches a request to `/auth/get-accesstoken` with `withCredentials: true`, sending the refresh token cookie.
5.  If valid, the server issues a new access token, updating the cookies and returning the new token in the response payload. The client then retries the original request.
6.  If the refresh token is invalid or expired, the server returns a 401 error. The client then clears its state and redirects the user to `/login`.

```
User -> Frontend: Submits login credentials
Frontend -> API: POST /api/auth/login
API -> DB: Query user and compare hashes
DB -> API: Match confirmed
API -> API: Generate accessToken (15m JWT)
API -> API: Generate refreshToken (7d JWT)
API -> DB: Save refreshToken to User record
API -> Frontend: Returns user info + sets HTTP-only cookies (accessToken, refreshToken)
Frontend -> Memory: Stores accessToken

[Access Token Expires - API returns 401]
Frontend -> API: POST /api/auth/get-accesstoken (sends refreshToken cookie)
API -> DB: Validate and match refreshToken
API -> Frontend: Returns fresh accessToken + updates cookies
Frontend -> API: Retries original request
```

---

## SECTION 8 — TEAM MANAGEMENT SYSTEM

ProvenStack provides structured features to manage the team lifecycle, member roles, and slots during a hackathon.

### 1. Symmetrical Membership Pipeline
Team formation supports two complementary workflows:
*   **Applications (Candidate-driven):** Individual developers search for open slots and submit applications to the team leader.
*   **Invitations (Leader-driven):** Team leaders use the Discover Matches tool to find candidates and send direct invitations to join the team.

To prevent spam and ensure focused commitment, candidates are limited to a maximum of three pending requests at any time.

### 2. Slot Validation Mechanics
Team slots are strictly validated:
*   Open slots are defined with a target role (e.g., "ML Engineer"), required skills, and a minimum competence score.
*   When a request is accepted, the slot's status is set to filled (`filled: true`), and the candidate is added to the team's `members` array.
*   If the team's size reaches `maxMembers`, the team's status is automatically changed from `forming` to `active`.

### 3. Early and Late Dropout Penalties
To discourage team desertion close to hackathon deadlines, leaving a team triggers the `reputationService` to calculate reputation penalties:
*   **Early Dropout (Before Hackathon Starts):** Penalizes the user -10 reputation points.
*   **Late Dropout (After Hackathon Starts):** Penalizes the user -25 reputation points.
*   **Blacklist Trigger:** If a user accumulates three or more dropouts, they are auto-blacklisted, disabling their ability to apply to or join any other teams.

```mermaid
sequenceDiagram
  participant Candidate as Candidate Developer
  participant Frontend as React Client
  participant API as Express API Server
  participant DB as MongoDB Database
  participant Notifications as Notification Service

  Candidate->>Frontend: Clicks "Apply to Team Slot"
  Frontend->>API: POST /api/join-request/send
  activate API
  API->>DB: Verify slot availability and user request limits
  DB-->>API: Slot is open, user under limit
  API->>DB: Create JoinRequest record (status: pending)
  API->>DB: Increment slot's pendingRequestsCount
  API->>Notifications: createNotification for Team Leader
  Notifications->>DB: Save notification document
  API-->>Frontend: Return 201 Success
  deactivate API
```

---

## SECTION 9 — DISCOVER / MATCH SYSTEM

The Discover / Match system is a key differentiator of the ProvenStack platform. It uses a hybrid scoring algorithm that combines local database metrics with Google Gemini AI evaluations.

### 1. Hybrid Scoring Architecture
To optimize performance, ProvenStack uses a two-tier matching workflow:
1.  **Tier 1: Algorithmic Scraper:** Calculates candidate compatibility scores locally using Mongoose queries. This score (out of 100) is calculated based on skill alignment (35%), location proximity (30%), past project completions (20%), and availability (15%).
2.  **Tier 2: LLM Verification:** The top ten candidates are formatted into a structured payload and sent to the Google Gemini model. Gemini evaluates the candidates, assigns a fit rating (Strong, Good, or Average), and provides compatibility reasoning before returning the structured JSON.

### 2. Discover Matches Filters
The Discover Matches screen in [DiscoverMatches.jsx](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/frontend/src/pages/discoverMatches/DiscoverMatches.jsx) organizes recommendations into four distinct tabs:
*   **Recommended Matches:** Sorts candidates by their algorithmic match score in descending order.
*   **Same College Matches:** Displays candidates studying at the same institution (excluding default placeholder colleges).
*   **Same Community Matches:** Group candidates by regional proximity.
*   **Recently Active Builders:** Ranks candidates by their verified project counts.

### 3. Match Caching Strategy
To prevent redundant API calls, matching results are cached in the `matchcaches` collection. The cache is indexed by `teamId` and automatically expires after 30 minutes (1800 seconds) using a MongoDB TTL index. Any changes to a team's members or open slots immediately invalidate and clear the cache.

---

## SECTION 10 — CHAT SYSTEM

ProvenStack features a persistent real-time chat system powered by Socket.io, providing immediate team communication.

### 1. Unified REST and WebSocket Integration
To ensure chat history is reliably persisted, messages are sent via HTTP POST requests (`POST /api/v1/message/send/:teamId`) instead of raw WebSocket emits. This ensures that:
*   Messages are fully validated, sanitized, and stored in the database before they are broadcasted.
*   Upon successful database write, the server broadcasts the message to the team's Socket.io room (`new_team_message`), ensuring real-time delivery to active clients.

### 2. Socket Room Strategy
The Socket server in [chatHandler.js](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/socket/chatHandler.js) isolates conversations using room-based partitioning:
*   On opening the chat view, the client emits `join_team_chat` with their `teamId`. The server validates their membership and joins the socket to the room (`socket.join(teamId)`).
*   When navigating away, the client emits `leave_team_chat`, removing the socket from the room.
*   Typing indicators are sent using `typing` and `stop_typing` events, which are broadcasted to all other users in the room.

### 3. Socket Event Reference

| Event Name | Direction | Payload Shape | Purpose |
|---|---|---|---|
| `join_team_chat` | Client -> Server | `{ teamId: "string" }` | Joins the socket to the team's chat room. |
| `leave_team_chat` | Client -> Server | `{ teamId: "string" }` | Removes the socket from the team's chat room. |
| `typing` / `stop_typing` | Client -> Server | `{ teamId: "string", userName: "string" }` | Emits a typing state broadcast to the room. |
| `new_team_message` | Server -> Client | Message Document | Delivers a new message in real-time to active room members. |
| `message_deleted` | Server -> Client | `{ messageId: "string" }` | Notifies clients to remove a deleted message from the UI. |
| `message_edited` | Server -> Client | Message Document | Notifies clients of an edited message, updating the content in the UI. |

---

## SECTION 11 — MEETING SYSTEM

ProvenStack includes a built-in meeting system that supports both scheduled and instant video meetings.

### 1. PeerJS WebRTC Setup
Meetings leverage WebRTC peer connections. The client-side [usePeer.js](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/frontend/src/hooks/usePeer.js) hook connects to a secure public PeerJS server on port 443 (`0.peerjs.com`). It generates a unique `peerId` for each user and registers it with the socket server when they join a meeting room.

### 2. Signaling Flow
1.  **Host Initialization:** The team leader starts the meeting by updating its status to `live`. The server broadcasts `meet-started` to all team members.
2.  **Room Connection:** Participants join the room, emitting the `join-meet-room` event containing their `peerId` and `roomId`.
3.  **Peer Discovery:** The server registers the participant, sends them the list of active users, and broadcasts `user-joined-meet` with their `peerId` to the other participants.
4.  **WebRTC Handshake:** The other participants capture the new `peerId` and establish direct peer-to-peer audio and video connections.

```mermaid
sequenceDiagram
  participant Host as Meeting Host (Leader)
  participant Sockets as Socket.IO Server
  participant Joiner as Meeting Joiner (Member)
  participant PeerJS as PeerJS Server

  Host->>Sockets: Emits startMeet event -> meet status is live
  Sockets-->>Joiner: Broadcasts meet-started notification
  Joiner->>PeerJS: Register stream -> Receive unique peerId
  PeerJS-->>Joiner: Returns peerId
  Joiner->>Sockets: Emits join-meet-room { roomId, peerId }
  Sockets-->>Host: Broadcasts user-joined-meet { peerId }
  Host->>Joiner: Initiates PeerJS WebRTC connection using peerId
  Joiner-->>Host: Handshake accepted, video streams established
```

### 3. Resilient Session Cleanup
To prevent orphaned meeting sessions if a participant disconnects unexpectedly:
*   The server tracks active participants in an in-memory `activeMeets` map.
*   If a participant leaves or disconnects, the server checks if any active users remain in the room.
*   If the room is empty, the server schedules a 5-second grace-period timeout.
*   If no users reconnect within the grace period, the meeting's status is set to `completed`, and the session is closed in the database.

---

## SECTION 12 — NOTIFICATION SYSTEM

ProvenStack features a centralized notification engine that delivers real-time and historical updates to users.

### 1. Notification Schema & Types
Notifications are stored in the `notifications` collection and support the following types:
*   `join_interest`: Dispatched when a user applies to a team or is invited by a leader.
*   `request_accepted` / `request_rejected`: Sent when a team application or invitation is resolved.
*   `new_message`: Sent when a new chat message is posted in a team room.
*   `team_update`: Sent when a task is updated or a meeting is scheduled.
*   `member_left`: Sent when a member leaves a team.
*   `hackathon_reminder`: Sent when an upcoming hackathon is starting.
*   `connection_request` / `connection_accepted`: Sent when connection requests are sent or accepted.

### 2. Real-Time Delivery
*   When a notification is written to the database, the server checks if the recipient has an active WebSocket connection.
*   If connected, the server emits a `notification:new` event with the notification details, updating the client's notification badge in real-time.
*   Offline notifications are stored in the database and fetched via the `GET /api/notifications` API when the user logs back in.

---

## SECTION 13 — AI FEATURES

ProvenStack integrates Google Gemini models using the `@google/generative-ai` SDK (`gemini-2.5-flash` model) to power a suite of collaborative features.

```
                          ┌────────────────────────┐
                          │   Mongoose Database    │
                          └────────────────────────┘
                             │  (Fetch Team, Skills)
                             ▼
  ┌────────────────┐      ┌────────────────────────┐      ┌────────────────────────┐
  │ User Trigger   │ ───> │  Format Data Payload   │ ───> │ Gemini Prompt Template │
  └────────────────┘      └────────────────────────┘      └────────────────────────┘
                                                                     │
                                                                     ▼
  ┌────────────────┐      ┌────────────────────────┐      ┌────────────────────────┐
  │ Cache Updated  │ <─── │   Validate JSON Output │ <─── │   Call Gemini API      │
  │  Team Record   │      └────────────────────────┘      └────────────────────────┘
  └────────────────┘
```

### 1. Team Chemistry Analysis
*   **Purpose:** Evaluates the synergy, skill diversity, and reliable collaboration of a team.
*   **Prompt Template:**
    ```
    You are a hackathon team analyser.
    Analyse this team for ProvenStack hackathon platform.
    Team name: {teamName}
    Members: {memberProfilesStr}

    Score this team on chemistry (0 to 100) based on:
    - Skill diversity (do they cover frontend, backend, AI, design?)
    - Experience balance (not all beginners, not all experts)
    - Completion reliability (reputation scores)
    - Language/tech stack compatibility

    Return ONLY this JSON (no markdown, no extra text):
    {
      "chemistryScore": 85,
      "verdict": "Good",
      "strengths": ["string", "string"],
      "weaknesses": ["string"],
      "suggestion": "string"
    }
    ```

### 2. Skill Gap Analysis
*   **Purpose:** Identifies missing skills based on open slots and suggests learning resources.
*   **Prompt Template:**
    ```
    You are a technical team advisor for hackathons.

    Team has these skills: {currentSkillsStr}
    Open slots need: {requiredSkillsStr}
    Hackathon context: building a tech product in 24-48 hours

    Identify:
    - Critical missing skills (must have to build the product)
    - Nice to have skills (would help but not blocking)
    - Recommended learning resources for top 2 missing skills (just name the resource, no URLs)

    Return ONLY this JSON (no markdown, no extra text):
    {
      "criticalGaps": ["TypeScript", "Docker"],
      "niceToHave": ["Tailwind CSS"],
      "recommendation": "Recruit a developer...",
      "resources": [
        { "skill": "TypeScript", "resource": "Official TypeScript handbook" }
      ]
    }
    ```

### 3. Project Idea Validation
*   **Purpose:** Validates the feasibility, market fit, and technical compatibility of the team's project idea.
*   **Prompt Template:**
    ```
    You are a startup and technical project idea validator.
    Analyse this project proposal for a hackathon:
    Title: {title}
    Description: {description}
    Target Users: {targetUsers}
    Tech Stack: {techStack}

    Provide an honest feasibility review, technical feasibility rating, and a rating breakdown from 1 to 10.
    Return ONLY this JSON (no markdown, no extra text):
    {
      "verdict": "Feasible / Challenging / Highly Recommended",
      "overallScore": 8,
      "summary": "feasibility summary",
      "ratings": {
        "Feasibility": 8,
        "Market Need": 7,
        "Tech Stack Compatibility": 9,
        "Complexity": 6
      }
    }
    ```

### 4. Active Coach Nudge (Cron Job 2)
The platform includes an automated cron job that runs every 12 hours (`0 */12 * * *`). It reads the last 10 messages from active team chats, generates a motivational nudge using Gemini based on their discussion, and sends it as an alert notification to all team members.

---

## SECTION 14 — KNOWN BUGS & ISSUES

During the forensic audit of the ProvenStack codebase, the following bugs and architectural issues were identified:

### BUG-001: Missing `slot_filled` Notification Dispatch
*   **Severity:** Low
*   **Symptom:** The `slot_filled` notification type is defined in the `Notification` schema and handled in the frontend UI, but it is never dispatched by the backend.
*   **Root Cause:** When a join request is accepted, `joinRequest.controller.js` dispatches a general `request_accepted` notification, leaving the specialized `slot_filled` event unused.
*   **Affected Files:** [joinRequest.controller.js](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/controllers/joinRequest.controller.js) (Line 298-305).
*   **Suggested Fix:** Update the `acceptRequest` controller to send a `slot_filled` notification to other team members when a slot is filled.

### BUG-002: Orphaned PeerJS Backend Endpoint Configuration
*   **Severity:** Medium
*   **Symptom:** The backend configures and mounts a local PeerJS server at `/peerjs`, but the frontend completely bypasses it.
*   **Root Cause:** The client-side `usePeer.js` hook is configured to use the public `0.peerjs.com` cloud server, rendering the backend configuration redundant.
*   **Affected Files:** [usePeer.js](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/frontend/src/hooks/usePeer.js) (Line 10-14) and [server.js](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/server.js) (Line 96-106).
*   **Suggested Fix:** Update the frontend PeerJS configuration to use the local server in development and production environments.

### BUG-003: Dangling Task Board Assignments on Member Leaves
*   **Severity:** Medium
*   **Symptom:** When a user leaves a team, their active task board assignments remain open, leaving orphaned tasks assigned to a non-existent member.
*   **Root Cause:** The `leaveTeamController` reopens the user's slot and removes them from the team, but it does not update or clear their assigned tasks on the team's task board.
*   **Affected Files:** [team.controller.js](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/controllers/team.controller.js) (Line 166-244).
*   **Suggested Fix:** Update the `leaveTeamController` to reset the `assignee` field to `null` for all tasks assigned to the leaving user.

### BUG-004: CORS Preflight Blockages in Custom Environments
*   **Severity:** High
*   **Symptom:** Cross-domain client requests are blocked by CORS policies.
*   **Root Cause:** The `corsConfig.js` utility parses allowed origins from comma-separated environment variables but fails to handle trailing slashes, causing matching failures.
*   **Affected Files:** [corsConfig.js](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/middleware/corsConfig.js) (Line 8-21).
*   **Suggested Fix:** Sanitize the origins array on load to strip trailing slashes.

---

## SECTION 15 — INCOMPLETE & MISSING FEATURES

The following features are stubbed or incomplete in the current codebase:

### INCOMPLETE-001: Automatic Verification Pipeline
*   **Status:** Stubbed out
*   **What exists:** The `User` schema defines a `verificationStatus` enum (`unverified`, `partial`, `verified`), but it remains set to `unverified` by default.
*   **What's missing:** The API endpoints and background workers required to integrate with public API keys and verify handles are missing.
*   **Files involved:** [user.model.js](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/models/user.model.js) and [score.services.js](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/services/score.services.js).
*   **Estimated effort:** Large (Requires setting up integrations with the GitHub, LeetCode, and Codeforces APIs).

### INCOMPLETE-002: Google OAuth Callback and User Redirection
*   **Status:** Stubbed / Backend only
*   **What exists:** Passport Google OAuth strategies and Express routes are configured in the backend.
*   **What's missing:** The frontend lacks "Login with Google" buttons and redirect flows.
*   **Files involved:** [passport.js](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/config/passport.js) and [App.jsx](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/frontend/src/App.jsx).
*   **Estimated effort:** Medium.

### INCOMPLETE-003: Project Submission Flow
*   **Status:** Stubbed
*   **What exists:** The team schema defines a `submitted` status in its status enum, but no routes exist to handle submissions.
*   **What's missing:** An Express controller and frontend forms are needed to submit project URLs and lock the team from modifications.
*   **Files involved:** [team.model.js](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/models/team.model.js) and [team.routes.js](file:///c:/Users/DELL/Desktop/FinalASHUTOSH/lnctHack/routes/team.routes.js).
*   **Estimated effort:** Small.

---

## SECTION 16 — DATA FLOW DIAGRAMS

The following diagrams illustrate the core data flows of the ProvenStack platform.

### 1. Authentication and Token Refresh Flow
The token refresh flow intercepts expired access tokens and automatically refreshes them.

```mermaid
sequenceDiagram
  participant Client as React Client
  participant Axios as Axios Interceptor
  participant API as Express API Server
  participant DB as MongoDB Database

  Client->>API: GET /api/v1/teams (Expired Access Token)
  activate API
  API-->>Client: 401 Unauthorized (Expired token)
  deactivate API
  activate Axios
  Note over Axios: Intercepts 401 error
  Axios->>API: POST /api/v1/auth/get-accesstoken (Sends refresh cookie)
  activate API
  API->>DB: Query user by refresh token
  DB-->>API: Match confirmed, token valid
  API-->>Axios: Returns new access token in cookies
  deactivate API
  Note over Axios: Retries original request with new token
  Axios->>Client: Returns successful team list
  deactivate Axios
```

### 2. Team Request Lifecycle
The lifecycle of a join request from submission to acceptance.

```mermaid
flowchart TD
  Candidate[Candidate clicks Apply] --> Verify{Check Limits}
  Verify -- Pending > 3 --> Block[Return 400 Error]
  Verify -- Pending < 3 --> Create[Create JoinRequest pending]
  Create --> Notify[Notify Team Leader]
  Notify --> Leader{Leader Decision}
  Leader -- Reject --> UpdateReject[Set status to rejected]
  Leader -- Accept --> VerifySlot{Slot Still Open?}
  VerifySlot -- No --> RejectReq[Set status to rejected]
  VerifySlot -- Yes --> AddMember[Add candidate to team.members]
  AddMember --> FillSlot[Set openSlots.filled to true]
  FillSlot --> AutoReject[Auto-reject other requests for same hackathon]
  AutoReject --> Rep[Update candidate reputation +5]
```

### 3. Pre-Approval Chat Message Flow
The flow of a pre-approval chat message before a candidate is accepted onto a team.

```mermaid
sequenceDiagram
  participant User as Sender
  participant Frontend as React Client
  participant API as Express API Server
  participant DB as MongoDB Database

  User->>Frontend: Sends pre-approval message in DM
  Frontend->>API: POST /api/v1/request-chat (requestId, content)
  activate API
  API->>DB: Verify user is request participant
  DB-->>API: Authorized
  API->>DB: Save RequestChat document
  API-->>Frontend: Return 201 Created
  deactivate API
  Frontend->>User: Appends message to chat thread
```

---

## SECTION 17 — DEPLOYMENT ARCHITECTURE

ProvenStack is designed for deployment on modern cloud platforms.

### 1. Intended Hosting Services
*   **Vite Frontend SPA:** Hosted on **Vercel** or Netlify with built-in CDN routing and compression.
*   **Node.js/Express Backend:** Hosted on **Render**, Railway, or AWS Elastic Beanstalk. Binds to `server.js` and runs using PM2.
*   **Database:** Hosted on **MongoDB Atlas** with connection pooling and automated backups.

### 2. Environment Variable Reference

The following environment variables must be configured in production:

| Variable | Required | Example Value | Description |
|---|---|---|---|
| `NODE_ENV` | Yes | `production` | The execution environment. |
| `PORT` | No | `5000` | The backend port (defaults to 3000 in development). |
| `MONGO_URI` | Yes | `mongodb+srv://...` | The MongoDB connection string. |
| `ACCESS_TOKEN_SECRET` | Yes | `a5a549...` | 32-character key used to sign access tokens. |
| `REFRESH_TOKEN_SECRET` | Yes | `8fb62d...` | 32-character key used to sign refresh tokens. |
| `SESSION_SECRET` | Yes | `6f3c1b...` | Secret key used to sign session cookies. |
| `GEMINI_API_KEY` | Yes | `AIzaSy...` | The Google Gemini API key. |
| `FRONTEND_URL` | Yes | `https://app.provenstack.dev` | The frontend origin, used for CORS configuration. |
| `ALLOWED_ORIGINS` | Yes | `http://localhost:5173,...` | Comma-separated list of origins allowed by CORS. |

---

## SECTION 18 — DEVELOPER ONBOARDING GUIDE

Follow this step-by-step guide to set up and run the ProvenStack development environment.

### 1. Prerequisites
Ensure the following tools are installed on your machine:
*   Node.js (version 18.x or higher)
*   MongoDB Community Server (version 6.x or higher)
*   Git

### 2. Step 1: Clone and Install Dependencies
Clone the repository and install dependencies for both the backend and frontend:
```bash
git clone https://github.com/ProvenStack/lnctHack.git
cd lnctHack

# Install Backend dependencies
npm install

# Install Frontend dependencies
cd frontend
npm install
```

### 3. Step 2: Configure Environment Variables
1.  **Backend Env:** Create a `.env` file in the project root:
    ```bash
    cp .env.example .env
    ```
    Open `.env` and fill in the required values:
    ```ini
    NODE_ENV=development
    PORT=3000
    MONGO_URI=mongodb://127.0.0.1:27017/FIND_MY_TEAM
    ACCESS_TOKEN_SECRET=your_secret_key_for_access_tokens_min_32_chars
    REFRESH_TOKEN_SECRET=your_secret_key_for_refresh_tokens_min_32_chars
    SESSION_SECRET=your_session_secret_key_min_32_characters_long
    GEMINI_API_KEY=AIzaSyYourGeminiApiKey
    ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
    ```

2.  **Frontend Env:** Create a `.env` file in the `frontend` folder:
    ```bash
    VITE_API_URL=http://localhost:3000/api
    ```

### 4. Step 3: Seed the Database
ProvenStack includes a high-fidelity seeder that populates the database with realistic demo records, including hackathons, users, teams, Kanban tasks, and chat histories.
```bash
# From the project root
node scratch/seed_demo_data.js
```

### 5. Step 4: Run the Application
Start the backend and frontend development servers in separate terminal sessions:
```bash
# Terminal 1: Start Backend (Runs on http://localhost:3000)
npm run dev

# Terminal 2: Start Frontend (Runs on http://localhost:5173)
cd frontend
npm run dev
```

### 6. Step 5: Verify the Setup
Verify that the application is running correctly by testing the following steps:
1.  Open your browser and navigate to `http://localhost:5173/login`.
2.  Log in using one of the pre-seeded user accounts (e.g., `singhsumantra920@gmail.com` / password: `password`).
3.  Go to the **Discover Matches** page and verify that matching developer cards are displayed correctly.
4.  Navigate to your team page and verify that the group chat and Kanban tasks are fully synchronized.

---

### Common Setup Troubleshooting

| Error Symptom | Potential Cause | Technical Resolution |
|---|---|---|
| `MongoServerError: connection refused` | MongoDB database service is not running locally. | Run `services.msc` on Windows and start the MongoDB service, or run `mongod` in your terminal. |
| `API_KEY not configured` | The `GEMINI_API_KEY` is missing from the `.env` file. | Check your `.env` file and verify that the key matches your Google AI Studio API key. |
| `CORS policy blocked` | The `ALLOWED_ORIGINS` variable does not match the active frontend URL. | Verify your `.env` settings and ensure that the backend port matches the frontend configuration. |
| `PeerJS connection failed` | Network policies are blocking standard PeerJS signaling. | Check your firewall settings and verify that port 443 outbound traffic is allowed. |

---

*This document is maintained by the ProvenStack core development team. For updates or feature submissions, please open a pull request.*
