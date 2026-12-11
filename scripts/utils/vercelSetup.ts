/* eslint-disable no-console */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

import { confirm } from '@inquirer/prompts';
import { config } from 'dotenv';

import { logger } from '@/lib/logger';

// -----------------------------------------------------------------------------
// Configuration
// -----------------------------------------------------------------------------

const ENV_FILE = '.env.production.local';
const VERCEL_PROJECT_FILE = '.vercel/project.json';

const REQUIRED_ENV = [
  'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
  'FIREBASE_CLIENT_EMAIL',
  'FIREBASE_PRIVATE_KEY',
] as const;

type PackageManager = 'npm' | 'pnpm' | 'yarn' | 'bun';

// -----------------------------------------------------------------------------
// Package Manager Detection
// -----------------------------------------------------------------------------

function getPackageManager(): PackageManager {
  const packageJson = JSON.parse(readFileSync('package.json', 'utf8')) as {
    packageManager?: string;
  };

  const declaredManager = packageJson.packageManager?.split('@')[0];

  if (
    declaredManager === 'npm' ||
    declaredManager === 'pnpm' ||
    declaredManager === 'yarn' ||
    declaredManager === 'bun'
  ) {
    return declaredManager;
  }

  if (existsSync('pnpm-lock.yaml')) return 'pnpm';
  if (existsSync('yarn.lock')) return 'yarn';
  if (existsSync('bun.lock') || existsSync('bun.lockb')) return 'bun';
  if (existsSync('package-lock.json')) return 'npm';

  return 'npm';
}

// -----------------------------------------------------------------------------
// Environment Helpers
// -----------------------------------------------------------------------------

function hasFirebaseCredentials(): boolean {
  return REQUIRED_ENV.every((key) => Boolean(process.env[key]?.trim()));
}

function loadProductionEnvironment(): void {
  if (!existsSync(ENV_FILE)) return;

  config({
    path: ENV_FILE,
    override: false,
  });
}

// -----------------------------------------------------------------------------
// Command Execution
// -----------------------------------------------------------------------------

function runCommand(command: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });

    child.on('error', reject);

    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} exited with code ${code ?? 'unknown'}`));
      }
    });
  });
}

async function runVercelCommand(args: string[]): Promise<void> {
  const packageManager = getPackageManager();

  const commands: Record<PackageManager, [string, ...string[]]> = {
    npm: ['npx', '--yes', 'vercel'],
    pnpm: ['pnpm', 'dlx', 'vercel'],
    yarn: ['yarn', 'dlx', 'vercel'],
    bun: ['bunx', 'vercel'],
  };

  const [command, ...prefixArgs] = commands[packageManager];

  await runCommand(command, [...prefixArgs, ...args]);
}

// -----------------------------------------------------------------------------
// Vercel Authentication
// -----------------------------------------------------------------------------

async function ensureVercelLogin(): Promise<void> {
  logger.info('\nChecking Vercel authentication...');

  try {
    await runVercelCommand(['whoami']);

    logger.info('Vercel authentication verified.');
  } catch {
    logger.info('\nVercel login required.');

    await runVercelCommand(['login']);
  }
}

// -----------------------------------------------------------------------------
// Vercel Project Linking
// -----------------------------------------------------------------------------

async function linkVercelProject(): Promise<void> {
  if (existsSync(VERCEL_PROJECT_FILE)) {
    const existingProject = JSON.parse(
      readFileSync(VERCEL_PROJECT_FILE, 'utf8'),
    ) as {
      projectId: string;
      orgId: string;
      projectName?: string;
    };

    logger.info('\nExisting Vercel project:');
    logger.info(`Project: ${existingProject.projectName ?? 'Unknown'}`);
    logger.info(`Project ID: ${existingProject.projectId}`);

    const useExisting = await confirm({
      message: 'Use this linked Vercel project?',
      default: true,
    });

    if (useExisting) return;
  }

  logger.info('\nSelect your Vercel project.');

  await runVercelCommand(['link']);

  if (!existsSync(VERCEL_PROJECT_FILE)) {
    throw new Error('Vercel project linking failed.');
  }

  const project = JSON.parse(readFileSync(VERCEL_PROJECT_FILE, 'utf8')) as {
    projectId: string;
    orgId: string;
    projectName?: string;
  };

  logger.info('\nSelected Vercel project:');
  logger.info(`Project: ${project.projectName ?? 'Unknown'}`);
  logger.info(`Project ID: ${project.projectId}`);
  logger.info(`Organization ID: ${project.orgId}`);

  const approved = await confirm({
    message: 'Pull production credentials from this project?',
    default: false,
  });

  if (!approved) {
    throw new Error('Project selection was not confirmed.');
  }
}

// -----------------------------------------------------------------------------
// Pull Production Environment
// -----------------------------------------------------------------------------

async function pullProductionEnvironment(): Promise<void> {
  if (existsSync(ENV_FILE)) {
    const overwrite = await confirm({
      message: `${ENV_FILE} already exists. Allow Vercel to overwrite it?`,
      default: false,
    });

    if (!overwrite) {
      throw new Error('Environment pull cancelled.');
    }
  }

  logger.info('\nPulling production environment variables...');

  await runVercelCommand([
    'env',
    'pull',
    ENV_FILE,
    '--environment',
    'production',
    '--yes',
  ]);

  // Load the newly pulled environment.
  loadProductionEnvironment();

  if (!hasFirebaseCredentials()) {
    throw new Error(
      'Required Firebase credentials are missing from the pulled environment.',
    );
  }

  logger.info('Firebase credentials verified.');
}

// -----------------------------------------------------------------------------
// Main Setup Function
// -----------------------------------------------------------------------------

export async function setupVercelEnvironment(): Promise<boolean> {
  // 1. Load existing environment variables.
  loadProductionEnvironment();

  if (hasFirebaseCredentials()) {
    console.log('\nFirebase Admin credentials found.');
    return true;
  }

  // 2. Identify missing credentials.
  const missingEnv = REQUIRED_ENV.filter((key) => !process.env[key]?.trim());

  console.log('\n========================================');
  console.log('       FIREBASE CONFIGURATION');
  console.log('========================================');

  console.log('\nFirebase Admin credentials are missing.');

  console.log('\nMissing environment variables:');

  missingEnv.forEach((key) => {
    console.log(`  - ${key}`);
  });

  // 3. Explain why these credentials are needed.
  console.log('\nWHY VERCEL?');
  console.log('Firebase Admin credentials are required to manage user roles.');
  console.log(
    'They are stored in your Vercel project, so we can securely pull them instead of configuring them manually.',
  );

  console.log('\nWHAT WILL HAPPEN?');
  console.log('  1. Authenticate with Vercel.');
  console.log('  2. Select your Vercel project.');
  console.log('  3. Pull production environment variables.');
  console.log('  4. Validate Firebase credentials.');

  // 4. Ask permission.
  const connect = await confirm({
    message: 'Continue with Vercel setup?',
    default: true,
  });

  if (!connect) {
    console.log('\nSetup cancelled.');
    console.log(
      'Configure the required Firebase credentials manually before running this CLI.',
    );

    return false;
  }

  // 5. Execute setup.
  try {
    await ensureVercelLogin();
    await linkVercelProject();
    await pullProductionEnvironment();

    console.log('\n========================================');
    console.log(' Firebase configuration successful!');
    console.log('========================================');

    return true;
  } catch (error) {
    console.error('\nVercel setup failed:');

    console.error(error instanceof Error ? error.message : error);

    return false;
  }
}
