import { handleUpload } from '@vercel/blob/client';
import { getUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/** Lets a signed-in admin send a video straight from the browser to Blob storage, because Vercel limits normal requests to about 4.5 MB. */
export async function POST(request) {
  try {
    const result = await handleUpload({
      request, body: await request.json(),
      onBeforeGenerateToken: async (pathname) => {
        if (!(await getUser())) throw new Error('Sign in first.');
        if (!pathname.startsWith('videos/')) throw new Error('Invalid path.');
        return { allowedContentTypes: ['video/mp4', 'video/webm', 'video/quicktime'], maximumSizeInBytes: 200 * 1024 * 1024, addRandomSuffix: true };
      },
      onUploadCompleted: async () => {}, // the browser saves the link through the addVideo action
    });
    return Response.json(result);
  } catch (e) { return Response.json({ error: e.message }, { status: 400 }); }
}
