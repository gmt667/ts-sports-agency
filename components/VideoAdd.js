'use client';
import { useState } from 'react';
import { upload } from '@vercel/blob/client';
import { SaveBtn } from '@/components/AdminBits';

const MAX_MB = 200;

/** Adds a video to a client: a link, or a file sent straight to Blob storage. */
export default function VideoAdd({ action, clientId, canUpload }) {
  const [err, setErr] = useState('');
  const [pct, setPct] = useState(null);
  async function submit(fd) {
    setErr('');
    const file = fd.get('file');
    fd.delete('file');
    if (file && file.size) {
      if (file.size > MAX_MB * 1024 * 1024) { setErr(`That video is larger than ${MAX_MB} MB. Put it on YouTube and paste the link instead.`); return; }
      try {
        const ext = (file.name.match(/\.(mp4|webm|mov)$/i) || ['.mp4'])[0].toLowerCase();
        const r = await upload(`videos/${Date.now()}${ext}`, file, {
          access: 'public', handleUploadUrl: '/admin/videos/upload', multipart: file.size > 5 * 1024 * 1024,
          onUploadProgress: (p) => setPct(Math.round(p.percentage)),
        });
        fd.set('url', r.url);
      } catch (e) { setPct(null); setErr('The video could not be uploaded. Use an MP4, WebM or MOV file, or paste a YouTube link. ' + (e.message || '')); return; }
      setPct(null);
    } else if (!String(fd.get('url') || '').trim()) { setErr(canUpload ? 'Paste a link or choose a video file.' : 'Paste a video link.'); return; }
    await action(fd);
  }
  return (
    <form action={submit} className="fields pad">
      <input type="hidden" name="client_id" value={clientId} />
      <label>Title<input name="title" maxLength={150} placeholder="e.g. Goal against Silver Strikers" /></label>
      <label>Video link<input name="url" type="url" placeholder="YouTube, Facebook or TikTok link" /></label>
      {canUpload
        ? <label className="full">Or upload a video from your phone or computer<input name="file" type="file" accept="video/mp4,video/webm,video/quicktime" /><span className="hint">MP4 works best. Up to {MAX_MB} MB.</span></label>
        : <p className="hint full">Uploading video files becomes available once Vercel Blob storage is connected. Links work now.</p>}
      {err ? <div className="note err full" role="alert">{err}</div> : null}
      <div className="full actions"><SaveBtn>Add video</SaveBtn>{pct !== null ? <span className="muted">Uploading… {pct}%</span> : null}</div>
    </form>
  );
}
