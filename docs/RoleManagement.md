# Firebase Role Management — QuoteMatey

## Table of Contents

1. Overview
2. Supported Roles
3. Firebase Custom Claims
4. Role Management CLI
5. Environment Configuration
6. Client Authentication and User Types
7. Reading Custom Claims
8. Refreshing Updated Roles
9. Role-Based Navigation
10. Server-Side Authorization
11. Troubleshooting
12. Security Considerations
13. System Flow Diagram

## 1. Overview

QuoteMatey uses Firebase Authentication and Firebase custom claims to implement role-based access control (RBAC).

The role-management system supports:

- Assigning and updating user roles.
- Removing elevated privileges.
- Listing registered users and their roles.
- Reading roles on the client.
- Controlling navigation visibility based on roles.
- Enforcing authorization on protected server-side operations.

Firebase custom claims are the source of truth for user roles.

## 2. Supported Roles

| Role        | Description                             |
| ----------- | --------------------------------------- |
| `admin`     | Full administrative access              |
| `moderator` | Access to moderator-authorized features |
| `user`      | Standard application access             |

TypeScript definition:

```ts
export type UserRole = 'admin' | 'moderator' | 'user';
```

## 3. Firebase Custom Claims

Roles are assigned using Firebase Admin SDK custom claims.

### Admin

```ts
{
role: 'admin',
admin: true
}
```

### Moderator

```ts
{
  role: 'moderator';
}
```

### User

```ts
{
  role: 'user';
}
```

The `admin` boolean is retained for compatibility with existing code.

When assigning a non-admin role, the CLI removes the `admin` claim.

When removing a role, the CLI removes both `role` and `admin`, while preserving unrelated custom claims.

## 4. Role Management CLI

The role-management script is located at:

\`scripts/manageRoles.ts\`

### Available commands

| Command                                             | Purpose                         |
| --------------------------------------------------- | ------------------------------- |
| \`npm run roles\`                                   | Open interactive role manager   |
| \`npm run roles list\`                              | List registered users and roles |
| \`npm run roles assign admin user@example.com\`     | Assign admin                    |
| \`npm run roles assign moderator user@example.com\` | Assign moderator                |
| \`npm run roles assign user user@example.com\`      | Assign standard user            |
| \`npm run roles remove user@example.com\`           | Remove role claims              |
| \`npm run roles -- --help\`                         | Display usage information       |

Use the equivalent `pnpm run` commands if the project uses pnpm.

### Assignment workflow

1. Enter the user's email address.
2. Retrieve the Firebase user using `getUserByEmail()`.
3. Verify that the user's email is verified.
4. Select the required role.
5. Review the user's current role.
6. Confirm the operation.
7. Update custom claims using `setCustomUserClaims()`.

### Role assignment implementation

```ts
async function assignRole(uid: string, role: UserRole): Promise<void> {
  const auth = firebaseAdmin.auth();
  const user = await auth.getUser(uid);

  const claims = { ...user.customClaims };

  claims.role = role;

  if (role === 'admin') {
    claims.admin = true;
  } else {
    delete claims.admin;
  }

  await auth.setCustomUserClaims(uid, claims);
}
```

### Role removal implementation

```ts
async function removeRole(uid: string): Promise<void> {
  const auth = firebaseAdmin.auth();
  const user = await auth.getUser(uid);

  const claims = { ...user.customClaims };

  delete claims.role;
  delete claims.admin;

  await auth.setCustomUserClaims(uid, claims);
}
```

## 5. Environment Configuration

Firebase Client SDK and Firebase Admin SDK require separate environment configurations.

### Client environment variables

```env
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

### Admin environment variables

```env
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
```

Both project ID variables should contain the same Firebase project ID.

**Important:** Do not rename the public project ID variable to the server-only variable. The client SDK still requires `NEXT_PUBLIC_FIREBASE_PROJECT_ID`.

The Admin SDK must only be initialized in server-side code.

## 6. Client Authentication and User Types

The application maintains role information in its authenticated user state.

### User type

```ts
export type UserRole = 'admin' | 'moderator' | 'user';

export type User = {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  token: string;
  role: UserRole;
  admin: boolean;
  subscription: Subscription[] | null;
};
```

The `role` property represents the user's authorization level.

The `admin` property is retained for compatibility with existing boolean checks.

### Authentication state flow

1. Firebase authentication listener receives the current Firebase user.
2. Retrieve the ID token.
3. Retrieve the decoded token result and custom claims.
4. Store the token in the application authentication cookie.
5. Fetch subscription information.
6. Populate application user state, including role information.

Example:

```ts
const token = await firebaseUser.getIdToken();
const tokenResult = await firebaseUser.getIdTokenResult();

await setAuthCookie(token);

const role = tokenResult.claims.role;

const userRole: UserRole =
  role === 'admin' || role === 'moderator' || role === 'user' ? role : 'user';

setUser({
  uid: firebaseUser.uid,
  email: firebaseUser.email || '',
  displayName: firebaseUser.displayName || '',
  photoURL: firebaseUser.photoURL || '',
  token,
  role: userRole,
  admin: tokenResult.claims.admin === true,
  subscription: subscription?.result || null,
});
```

## 7. Reading Custom Claims

Firebase provides two related methods:

| Method               | Purpose                                          | Return value    |
| -------------------- | ------------------------------------------------ | --------------- |
| `getIdToken()`       | Retrieve the ID token for backend authentication | JWT string      |
| `getIdTokenResult()` | Inspect decoded claims and token metadata        | `IdTokenResult` |

Both methods accept an optional `forceRefresh` argument.

Use `getIdToken()` when you need the JWT string.

Use `getIdTokenResult()` when you need to inspect custom claims such as `role` and `admin`.

Example:

```ts
const token = await firebaseUser.getIdToken();
const tokenResult = await firebaseUser.getIdTokenResult();

const role = tokenResult.claims.role;
const admin = tokenResult.claims.admin === true;
```

## 8. Refreshing Updated Roles

### Why a role change may not appear immediately

Calling `setCustomUserClaims()` updates the claims stored for that Firebase user.

However, it does not modify an ID token that was already issued.

The currently logged-in client may therefore continue using an older token with outdated claims.

### Force-refresh the token

When the application knows that a role has changed, refresh the token explicitly:

```ts
const tokenResult = await firebaseUser.getIdTokenResult(true);

const token = tokenResult.token;

await setAuthCookie(token);

const role = tokenResult.claims.role;
const admin = tokenResult.claims.admin === true;
```

Update the application user state using the refreshed claims.

### Important distinctions

- Normal authentication listener: use `getIdToken()` and `getIdTokenResult()` without forcing a refresh.
- Known role update: use `getIdTokenResult(true)` to retrieve refreshed claims and the refreshed token.
- Update the authentication cookie after refreshing because middleware reads the token cookie.
- Do not force-refresh on every `onIdTokenChanged` callback. A forced refresh can trigger another token-change event.

The Firebase Admin CLI cannot remotely refresh an already-issued token on the user's device.

## 9. Role-Based Navigation

Navigation links can define an optional `access` property.

### Route configuration

```ts
type RouteConfig = {
  access?: UserRole[];
};
```

### Examples

```ts
const links = [
  {
    label: 'Dashboard',
    href: '/dashboard',
  },
  {
    label: 'Admin',
    href: '/admin',
    access: ['admin'],
  },
  {
    label: 'Moderation',
    href: '/moderation',
    access: ['admin', 'moderator'],
  },
  {
    label: 'Profile',
    href: '/profile',
    access: ['admin', 'moderator', 'user'],
  },
];
```

### Visibility rule

The agreed behavior:

- Missing `access`: visible to everyone.
- Empty `access` array: visible to everyone.
- Non-empty `access` array: visible only to matching roles.
- Missing authenticated user with restricted access: hidden.

Implementation:

```ts
const isVisible =
  !link.access?.length ||
  (user?.role !== undefined && link.access.includes(user.role));
```

Navigation visibility is a UI convenience, not an authorization boundary.

## 10. Server-Side Authorization

Hiding a navigation link does not protect the corresponding route or API.

Authorization must also be enforced on the server.

### Token verification

```ts
import 'server-only';

import { firebaseAdmin } from '@/lib/firebase/admin';

export async function verify(token: string) {
  const decoded = await firebaseAdmin.auth().verifyIdToken(token);

  return decoded;
}
```

If revoked-token checking is required:

```ts
const decoded = await firebaseAdmin.auth().verifyIdToken(token, true);
```

The second argument enables revocation checking; it does not force-refresh the client token.

### Role-based authorization helper

```ts
type UserRole = 'admin' | 'moderator' | 'user';

type RouteConfig = {
  access?: UserRole[];
};

function hasRouteAccess(userRole: UserRole, access?: UserRole[]): boolean {
  if (!access?.length) {
    return true;
  }

  return access.includes(userRole);
}
```

Apply authorization checks to:

- Protected API routes.
- Server actions.
- Administrative operations.
- Sensitive database mutations.

Never rely exclusively on client-side role state or middleware navigation checks.

## 11. Troubleshooting

### Role does not appear on the client

**Cause:** The client is still using an ID token issued before the role update.

**Solution:** Force-refresh the token with `getIdTokenResult(true)`, then update the authentication cookie and user state.

### Client Firebase configuration is undefined

**Cause:** The public Firebase environment variable was renamed or removed.

**Solution:** Restore `NEXT_PUBLIC_FIREBASE_PROJECT_ID` and ensure it matches `FIREBASE_PROJECT_ID`.

### Admin SDK initialization fails

Check:

- `FIREBASE_PROJECT_ID` is configured.
- `FIREBASE_CLIENT_EMAIL` is configured.
- `FIREBASE_PRIVATE_KEY` is configured.
- Private-key newline characters are handled correctly.
- The Admin SDK is initialized only in server-side code.

### Restricted navigation is visible incorrectly

Check:

- The user state contains a valid role.
- The route's `access` array contains the intended roles.
- The visibility logic treats missing and empty arrays as unrestricted.
- The client has received refreshed claims after role changes.

### CLI does not show success output

Check whether the CLI logger filters informational messages. Use `console.log()` for essential CLI output and `console.error()` for errors if necessary.

## 12. Security Considerations

- Never expose Firebase Admin credentials to the browser.
- Never trust a role supplied by the client.
- Verify Firebase ID tokens on the server.
- Enforce role authorization on sensitive backend operations.
- Preserve unrelated custom claims when updating roles.
- Require verified email addresses before assigning roles through the CLI.
- Refresh the client token after known role changes.
- Keep the authentication cookie synchronized with the refreshed token.
- Treat navigation visibility as presentation logic, not access control.

## 13. System Flow Diagram

### Complete role management lifecycle

```mermaid
flowchart TD
A["Administrator"] --> B["Role Management CLI"]
B --> C["Retrieve Firebase User"]
C --> D{"Email verified?"}
D -->|No| E["Reject operation"]
D -->|Yes| F["Select and confirm role"]
F --> G["Firebase Admin SDK"]
G --> H["setCustomUserClaims()"]
H --> I["Claims updated in Firebase"]
I --> J["Client refreshes ID token"]
J --> K["getIdTokenResult()"]
K --> L["Update application User state"]
L --> M["Role-aware navigation and UI"]
L --> N["Send token to protected backend"]
N --> O["Verify ID token and authorize request"]
```

### Role-based navigation decision

```mermaid
flowchart TD
A["Navigation link"] --> B{"Does access exist and contain roles?"}
B -->|No| C["Visible to everyone"]
B -->|Yes| D{"Authenticated user has a role?"}
D -->|No| E["Hidden"]
D -->|Yes| F{"Does access include user role?"}
F -->|Yes| G["Visible"]
F -->|No| E
```

### Authentication and token refresh

```mermaid
sequenceDiagram
participant Admin as Administrator
participant CLI as Role CLI
participant Firebase as Firebase Admin
participant Client as User Client
participant Backend as QuoteMatey Backend

    Admin->>CLI: Assign or update role
    CLI->>Firebase: setCustomUserClaims()
    Firebase-->>CLI: Claims updated
    Note over Client,Firebase: Existing ID token may still contain old claims
    Client->>Firebase: getIdTokenResult(true)
    Firebase-->>Client: Refreshed token and claims
    Client->>Client: Update auth cookie and user state
    Client->>Backend: Send refreshed ID token
    Backend->>Firebase: verifyIdToken()
    Firebase-->>Backend: Decoded claims
    Backend->>Backend: Check required role

```

**Core principle:** Firebase custom claims are the source of truth for roles. The client reads those claims for UI behavior, while the server independently verifies the token and enforces authorization.
