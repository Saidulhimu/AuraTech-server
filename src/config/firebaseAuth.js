const admin = require('firebase-admin');
const jwt = require('jsonwebtoken');

let adminInitialized = false;
let cachedCerts = { certs: null, expiresAt: 0 };

function initFirebaseAdminIfConfigured() {
  if (adminInitialized || admin.apps.length > 0) {
    adminInitialized = true;
    return true;
  }

  try {
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      const raw = process.env.FIREBASE_SERVICE_ACCOUNT.trim();
      const parsed = raw.startsWith('{')
        ? JSON.parse(raw)
        : JSON.parse(Buffer.from(raw, 'base64').toString('utf8'));
      admin.initializeApp({ credential: admin.credential.cert(parsed) });
      adminInitialized = true;
      return true;
    }

    if (
      process.env.FIREBASE_PROJECT_ID &&
      process.env.FIREBASE_CLIENT_EMAIL &&
      process.env.FIREBASE_PRIVATE_KEY
    ) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        }),
      });
      adminInitialized = true;
      return true;
    }
  } catch (err) {
    console.error('Failed to initialize Firebase Admin SDK:', err.message);
  }

  return false;
}

async function getGooglePublicCerts() {
  if (cachedCerts.certs && Date.now() < cachedCerts.expiresAt) {
    return cachedCerts.certs;
  }

  const response = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!response.ok) {
    throw new Error('Failed to fetch Firebase public keys');
  }

  const cacheControl = response.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;

  const certs = await response.json();
  cachedCerts = { certs, expiresAt: Date.now() + maxAgeMs };
  return certs;
}

/**
 * Cryptographically verifies a Firebase ID token using either Firebase Admin SDK
 * or Google's public securetoken x509 certificates for FIREBASE_PROJECT_ID.
 */
async function verifyFirebaseIdToken(idToken) {
  if (!idToken || typeof idToken !== 'string') {
    const err = new Error('Firebase ID token is required');
    err.statusCode = 400;
    throw err;
  }

  if (initFirebaseAdminIfConfigured()) {
    return admin.auth().verifyIdToken(idToken);
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) {
    const err = new Error(
      'Server authentication verifier is not configured (set FIREBASE_SERVICE_ACCOUNT or FIREBASE_PROJECT_ID)'
    );
    err.statusCode = 503;
    throw err;
  }

  const decodedHeader = jwt.decode(idToken, { complete: true });
  const kid = decodedHeader?.header?.kid;
  if (!kid || decodedHeader?.header?.alg !== 'RS256') {
    const err = new Error('Invalid Firebase ID token header');
    err.statusCode = 401;
    throw err;
  }

  const certs = await getGooglePublicCerts();
  const cert = certs[kid];
  if (!cert) {
    const err = new Error('Unknown Firebase signing key');
    err.statusCode = 401;
    throw err;
  }

  const verified = jwt.verify(idToken, cert, {
    algorithms: ['RS256'],
    audience: projectId,
    issuer: `https://securetoken.google.com/${projectId}`,
  });

  if (!verified.sub) {
    const err = new Error('Invalid Firebase token subject');
    err.statusCode = 401;
    throw err;
  }

  return verified;
}

module.exports = { verifyFirebaseIdToken };
