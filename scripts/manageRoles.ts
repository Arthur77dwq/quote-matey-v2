/* eslint-disable no-console */
import { confirm, input, select } from '@inquirer/prompts';
import Table from 'cli-table3';
import type { UserRecord } from 'firebase-admin/auth';

import { setupVercelEnvironment } from './utils/vercelSetup';

// -----------------------------------------------------------------------------
// Configuration
// -----------------------------------------------------------------------------

const ROLES = ['admin', 'moderator', 'user'] as const;

type UserRole = (typeof ROLES)[number];
type Operation = 'list' | 'assign' | 'remove';

type UserTableRow = {
  email: string;
  uid: string;
  role: string;
  emailVerified: boolean;
  disabled: boolean;
};

// Firebase is initialized lazily after environment setup.
type FirebaseAdminInstance =
  typeof import('@/lib/firebase/admin').firebaseAdmin;

let firebaseAdmin: FirebaseAdminInstance;

// -----------------------------------------------------------------------------
// CLI Help
// -----------------------------------------------------------------------------

function printUsage(): void {
  console.log(`
================================
          ROLE MANAGER
================================

Usage:
  <pnpm/npm run> roles
  <pnpm/npm run> roles list
  <pnpm/npm run> roles assign <role> <email>
  <pnpm/npm run> roles remove <email>
  <pnpm/npm run> roles --help

Commands:
  list                         List users and their roles
  assign <role> <email>        Assign a role to a user
  remove <email>               Remove elevated privileges
  --help                       Display this help message

Available roles:
  admin
  moderator
  user

Examples:
  <pnpm/npm run> roles assign admin user@gmail.com
  <pnpm/npm run> roles assign moderator user@gmail.com
  <pnpm/npm run> roles assign user user@gmail.com
  <pnpm/npm run> roles remove user@gmail.com
`);
}

// -----------------------------------------------------------------------------
// Terminal Helpers
// -----------------------------------------------------------------------------

async function confirmAction(message: string): Promise<boolean> {
  return confirm({
    message,
    default: false,
  });
}

function printDivider(): void {
  console.log('\n----------------------------------------');
}

// -----------------------------------------------------------------------------
// Firebase Initialization
// -----------------------------------------------------------------------------

async function initializeFirebase(): Promise<void> {
  const firebaseModule = await import('@/lib/firebase/admin');

  firebaseAdmin = firebaseModule.firebaseAdmin;

  console.log('Firebase Admin initialized successfully.');
}

// -----------------------------------------------------------------------------
// Role Helpers
// -----------------------------------------------------------------------------

function getUserRole(user: { customClaims?: Record<string, unknown> }): string {
  return typeof user.customClaims?.role === 'string'
    ? user.customClaims.role
    : user.customClaims?.admin === true
      ? 'admin'
      : 'user';
}

async function getUserByEmail(email: string): Promise<UserRecord> {
  return await firebaseAdmin.auth().getUserByEmail(email);
}

function displayUser(user: UserRecord): void {
  printDivider();

  console.log('User details:');
  console.log(`Email        : ${user.email}`);
  console.log(`UID          : ${user.uid}`);
  console.log(`Current role : ${getUserRole(user)}`);

  printDivider();
}

// -----------------------------------------------------------------------------
// Table Display
// -----------------------------------------------------------------------------

function displayUsers(users: UserTableRow[]): void {
  if (users.length === 0) {
    console.log('No users found.');
    return;
  }

  const table = new Table({
    head: ['#', 'Email', 'UID', 'Role', 'Verified', 'Status'],
    colWidths: [5, 30, 28, 14, 12, 12],
    wordWrap: true,
    style: {
      head: ['cyan', 'bold'],
    },
  });

  users.forEach((user, index) => {
    table.push([
      index + 1,
      user.email,
      user.uid,
      user.role,
      user.emailVerified ? 'Yes' : 'No',
      user.disabled ? 'Disabled' : 'Active',
    ]);
  });

  console.log('\nFirebase Users\n');
  console.log(table.toString());

  console.log(`Total users: ${users.length}`);
}

// -----------------------------------------------------------------------------
// Firebase Operations
// -----------------------------------------------------------------------------

async function listUsers(): Promise<void> {
  const auth = firebaseAdmin.auth();
  const users: UserRecord[] = [];

  let pageToken: string | undefined;

  do {
    const result = await auth.listUsers(1000, pageToken);

    users.push(...result.users);
    pageToken = result.pageToken;
  } while (pageToken);

  const rows: UserTableRow[] = users.map((user) => ({
    email: user.email ?? 'N/A',
    uid: user.uid,
    role: getUserRole(user),
    emailVerified: user.emailVerified,
    disabled: user.disabled,
  }));

  displayUsers(rows);
}

async function assignRole(uid: string, role: UserRole): Promise<void> {
  const auth = firebaseAdmin.auth();
  const user = await auth.getUser(uid);

  // Preserve unrelated custom claims.
  const claims = { ...user.customClaims };

  claims.role = role;

  if (role === 'admin') {
    claims.admin = true;
  } else {
    delete claims.admin;
  }

  await auth.setCustomUserClaims(uid, claims);
}

async function removeRole(uid: string): Promise<void> {
  const auth = firebaseAdmin.auth();
  const user = await auth.getUser(uid);

  // Preserve unrelated custom claims.
  const claims = { ...user.customClaims };

  delete claims.role;
  delete claims.admin;

  await auth.setCustomUserClaims(uid, claims);
}

// -----------------------------------------------------------------------------
// Inquirer Prompts
// -----------------------------------------------------------------------------

async function selectOperation(): Promise<Operation> {
  return select({
    message: 'What would you like to do?',
    choices: [
      {
        name: 'List users and their roles',
        value: 'list',
        description: 'View registered users and assigned roles',
      },
      {
        name: 'Assign / update role',
        value: 'assign',
        description: 'Grant or change a user role',
      },
      {
        name: 'Remove elevated role',
        value: 'remove',
        description: 'Revoke admin or moderator privileges',
      },
    ],
  });
}

async function askEmail(): Promise<string> {
  return input({
    message: 'Enter user email:',
    validate: (value) =>
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ||
      'Please enter a valid email address.',
    transformer: (value) => value.trim(),
  }).then((email) => email.trim().toLowerCase());
}

async function selectRole(): Promise<UserRole> {
  return select({
    message: 'Select a role:',
    choices: ROLES.map((role) => ({
      name: role,
      value: role,
    })),
  });
}

// -----------------------------------------------------------------------------
// Interactive Action Handlers
// -----------------------------------------------------------------------------

async function handleAssign(): Promise<void> {
  const email = await askEmail();
  const user = await getUserByEmail(email);

  if (!user.emailVerified) {
    console.log('\nYour email address is not verified.');
    console.log('Please verify your email before assigning a role.');
    return;
  }

  const role = await selectRole();

  displayUser(user);

  console.log(`New role: ${role}`);

  const confirmed = await confirmAction(`Assign "${role}" role to ${email}?`);

  if (!confirmed) {
    console.log('Operation cancelled.');
    return;
  }

  await assignRole(user.uid, role);

  console.log(`Role "${role}" assigned successfully!`);
}

async function handleRemove(): Promise<void> {
  const email = await askEmail();
  const user = await getUserByEmail(email);

  displayUser(user);

  const currentRole = getUserRole(user);

  if (currentRole === 'user' && user.customClaims?.admin !== true) {
    console.log('User already has no elevated role.');
    return;
  }

  const confirmed = await confirmAction(
    `Remove elevated privileges from ${email}?`,
  );

  if (!confirmed) {
    console.log('Operation cancelled.');
    return;
  }

  await removeRole(user.uid);

  console.log('Elevated role removed successfully!');
}

// -----------------------------------------------------------------------------
// Direct CLI Command Handler
// -----------------------------------------------------------------------------

async function executeCliCommand(args: string[]): Promise<void> {
  const [command, ...params] = args;

  switch (command) {
    case 'list': {
      if (params.length > 0) {
        throw new Error('Usage: <pnpm/npm run> roles list');
      }

      await listUsers();
      break;
    }

    case 'assign': {
      const [role, email, ...extra] = params;

      if (
        !role ||
        !ROLES.includes(role as UserRole) ||
        !email ||
        extra.length > 0
      ) {
        printUsage();

        throw new Error(
          'Usage: <pnpm/npm run> roles assign <admin|moderator|user> <email>',
        );
      }

      const normalizedEmail = email.trim().toLowerCase();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        throw new Error('Please provide a valid email address.');
      }

      const user = await getUserByEmail(normalizedEmail);

      if (!user.emailVerified) {
        throw new Error('User email is not verified.');
      }

      displayUser(user);

      console.log(`New role: ${role}`);

      const confirmed = await confirmAction(
        `Assign "${role}" role to ${normalizedEmail}?`,
      );

      if (!confirmed) {
        console.log('Operation cancelled.');
        return;
      }

      await assignRole(user.uid, role as UserRole);

      console.log(`Role "${role}" assigned successfully!`);
      break;
    }

    case 'remove': {
      const [email, ...extra] = params;

      if (!email || extra.length > 0) {
        throw new Error('Usage: <pnpm/npm run> roles remove <email>');
      }

      const normalizedEmail = email.trim().toLowerCase();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        throw new Error('Please provide a valid email address.');
      }

      const user = await getUserByEmail(normalizedEmail);

      displayUser(user);

      if (getUserRole(user) === 'user' && user.customClaims?.admin !== true) {
        console.log('User already has no elevated role.');
        return;
      }

      const confirmed = await confirmAction(
        `Remove elevated privileges from ${normalizedEmail}?`,
      );

      if (!confirmed) {
        console.log('Operation cancelled.');
        return;
      }

      await removeRole(user.uid);

      console.log('Elevated role removed successfully!');
      break;
    }

    case '--help':
    case '-h': {
      printUsage();
      break;
    }

    default: {
      printUsage();

      throw new Error(`Unknown command: ${command}`);
    }
  }
}

// -----------------------------------------------------------------------------
// Main
// -----------------------------------------------------------------------------

async function main(): Promise<void> {
  const args = process.argv.slice(2);

  // Help should work without requiring Firebase credentials.
  if (args[0] === '--help' || args[0] === '-h') {
    printUsage();
    return;
  }

  console.log('\n================================');
  console.log('          ROLE MANAGER');
  console.log('================================\n');

  // 1. Configure Firebase environment.
  const ready = await setupVercelEnvironment();

  if (!ready) {
    throw new Error('Firebase environment setup incomplete.');
  }

  // 2. Initialize Firebase Admin.
  await initializeFirebase();

  // 3. Execute CLI command or interactive TUI.
  if (args.length > 0) {
    await executeCliCommand(args);
    return;
  }

  // 4. Interactive TUI.
  const operation = await selectOperation();

  switch (operation) {
    case 'list':
      await listUsers();
      break;

    case 'assign':
      await handleAssign();
      break;

    case 'remove':
      await handleRemove();
      break;
  }
}

// -----------------------------------------------------------------------------
// Entry Point
// -----------------------------------------------------------------------------

main().catch((error: unknown) => {
  console.error(
    `Operation failed: ${error instanceof Error ? error.message : error}`,
  );

  process.exitCode = 1;
});
