import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  User 
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.file',
];

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SCOPES.forEach(scope => provider.addScope(scope));

// Flag to indicate if we are in the middle of a sign-in flow.
let isSigningIn = false;
// Cache the access token in memory ONLY (do not store in localStorage/sessionStorage).
let cachedAccessToken: string | null = null;

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string;
  iconLink?: string;
  modifiedTime?: string;
  size?: string;
  owners?: { displayName: string; emailAddress?: string }[];
}

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Gagal mendapatkan access token Google Drive dari Firebase Auth.');
    }

    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Google Sign-In error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const getCurrentGoogleUser = (): User | null => {
  return auth.currentUser;
};

export const logoutGoogle = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

/**
 * Search or list files from user's Google Drive using the OAuth Bearer token.
 */
export const listGoogleDriveFiles = async (searchQuery?: string): Promise<DriveFileItem[]> => {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('NEEDS_AUTH');
  }

  let q = "trashed = false and mimeType != 'application/vnd.google-apps.folder'";
  if (searchQuery && searchQuery.trim()) {
    const safeQuery = searchQuery.trim().replace(/'/g, "\\'");
    q += ` and name contains '${safeQuery}'`;
  }

  const params = new URLSearchParams({
    q,
    pageSize: '30',
    orderBy: 'modifiedTime desc',
    fields: 'files(id,name,mimeType,webViewLink,iconLink,modifiedTime,size,owners(displayName,emailAddress))',
  });

  const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (res.status === 401 || res.status === 403) {
    cachedAccessToken = null;
    throw new Error('NEEDS_AUTH');
  }

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.error?.message || 'Gagal memuat daftar berkas dari Google Drive.');
  }

  const data = await res.json();
  return (data.files || []) as DriveFileItem[];
};

/**
 * Upload a new Bahan Ajar (Hanjar) file directly to the user's Google Drive
 * using multipart upload (`drive.file` scope).
 */
export const uploadFileToGoogleDrive = async (
  file: File,
  customTitle?: string
): Promise<DriveFileItem> => {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('NEEDS_AUTH');
  }

  const metadata = {
    name: customTitle?.trim() || file.name,
    mimeType: file.type || 'application/octet-stream',
    description: 'Bahan Ajar (Hanjar) SIM-DIKLAT Puspimjemenhan BPSDM Han Kemhan RI TA 2027',
  };

  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', file);

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,webViewLink,iconLink,modifiedTime,size',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: form,
    }
  );

  if (res.status === 401 || res.status === 403) {
    cachedAccessToken = null;
    throw new Error('NEEDS_AUTH');
  }

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.error?.message || 'Gagal mengunggah berkas Hanjar ke Google Drive.');
  }

  return (await res.json()) as DriveFileItem;
};

/**
 * Helper to extract Google Drive File ID and detect document type from any Google Drive / Docs / Slides / Sheets URL or raw file ID.
 */
export const parseGoogleDriveUrlOrId = (
  input: string
): {
  fileId: string;
  embedUrl: string;
  webViewUrl: string;
  docType: 'pdf' | 'slides' | 'docs' | 'sheets' | 'drive-file';
} | null => {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Detect Google Slides URL
  const slidesMatch = trimmed.match(/presentation\/d\/([a-zA-Z0-9_-]{15,})/);
  if (slidesMatch) {
    const fileId = slidesMatch[1];
    return {
      fileId,
      embedUrl: `https://docs.google.com/presentation/d/${fileId}/preview`,
      webViewUrl: `https://docs.google.com/presentation/d/${fileId}/edit`,
      docType: 'slides',
    };
  }

  // Detect Google Docs URL
  const docsMatch = trimmed.match(/document\/d\/([a-zA-Z0-9_-]{15,})/);
  if (docsMatch) {
    const fileId = docsMatch[1];
    return {
      fileId,
      embedUrl: `https://docs.google.com/document/d/${fileId}/preview`,
      webViewUrl: `https://docs.google.com/document/d/${fileId}/edit`,
      docType: 'docs',
    };
  }

  // Detect Google Sheets URL
  const sheetsMatch = trimmed.match(/spreadsheets\/d\/([a-zA-Z0-9_-]{15,})/);
  if (sheetsMatch) {
    const fileId = sheetsMatch[1];
    return {
      fileId,
      embedUrl: `https://docs.google.com/spreadsheets/d/${fileId}/preview`,
      webViewUrl: `https://docs.google.com/spreadsheets/d/${fileId}/edit`,
      docType: 'sheets',
    };
  }

  // Detect standard Google Drive file URL (/file/d/<ID>/view or ?id=<ID>)
  const fileDMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]{15,})/);
  if (fileDMatch) {
    const fileId = fileDMatch[1];
    return {
      fileId,
      embedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
      webViewUrl: `https://drive.google.com/file/d/${fileId}/view`,
      docType: 'drive-file',
    };
  }

  const queryIdMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
  if (queryIdMatch) {
    const fileId = queryIdMatch[1];
    return {
      fileId,
      embedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
      webViewUrl: `https://drive.google.com/file/d/${fileId}/view`,
      docType: 'drive-file',
    };
  }

  // Or if user pasted a raw Google Drive file ID (alphanumeric/-/_ >= 15 chars)
  if (/^[a-zA-Z0-9_-]{15,}$/.test(trimmed)) {
    return {
      fileId: trimmed,
      embedUrl: `https://drive.google.com/file/d/${trimmed}/preview`,
      webViewUrl: `https://drive.google.com/file/d/${trimmed}/view`,
      docType: 'drive-file',
    };
  }

  return null;
};

export const buildEmbedUrlFromDriveItem = (item: DriveFileItem): {
  embedUrl: string;
  webViewUrl: string;
  docType: 'pdf' | 'slides' | 'docs' | 'sheets' | 'drive-file';
} => {
  const mime = (item.mimeType || '').toLowerCase();
  if (mime.includes('presentation')) {
    return {
      embedUrl: `https://docs.google.com/presentation/d/${item.id}/preview`,
      webViewUrl: item.webViewLink || `https://docs.google.com/presentation/d/${item.id}/view`,
      docType: 'slides',
    };
  }
  if (mime.includes('document')) {
    return {
      embedUrl: `https://docs.google.com/document/d/${item.id}/preview`,
      webViewUrl: item.webViewLink || `https://docs.google.com/document/d/${item.id}/view`,
      docType: 'docs',
    };
  }
  if (mime.includes('spreadsheet')) {
    return {
      embedUrl: `https://docs.google.com/spreadsheets/d/${item.id}/preview`,
      webViewUrl: item.webViewLink || `https://docs.google.com/spreadsheets/d/${item.id}/view`,
      docType: 'sheets',
    };
  }
  if (mime.includes('pdf')) {
    return {
      embedUrl: `https://drive.google.com/file/d/${item.id}/preview`,
      webViewUrl: item.webViewLink || `https://drive.google.com/file/d/${item.id}/view`,
      docType: 'pdf',
    };
  }
  return {
    embedUrl: `https://drive.google.com/file/d/${item.id}/preview`,
    webViewUrl: item.webViewLink || `https://drive.google.com/file/d/${item.id}/view`,
    docType: 'drive-file',
  };
};
