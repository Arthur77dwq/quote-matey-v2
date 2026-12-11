import { firebaseAdmin } from '@/lib/firebase/admin';

export async function getTestAuthToken(uid: string) {
  const customToken = await firebaseAdmin.auth().createCustomToken(uid);

  // Exchange Firebase custom token for an ID token.
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${process.env.NEXT_PUBLIC_FIREBASE_API_KEY}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        token: customToken,
        returnSecureToken: true,
      }),
    },
  );

  if (!response.ok) {
    throw new Error('Failed to generate Firebase test ID token');
  }

  const data = await response.json();

  return data.idToken as string;
}
