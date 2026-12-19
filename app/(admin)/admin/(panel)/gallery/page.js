import { requireUser } from '@/lib/auth';
import { q } from '@/lib/db';
import { src } from '@/lib/site';
import { uploadGallery, saveGallery, deleteGallery } from '../../actions';
import { PhotoPick, ConfirmButton, SaveBtn } from '@/components/AdminBits';
import Note from '@/components/Note';

export const metadata = { title: 'Gallery' };
export const maxDuration = 60; // leaves time for social posts

export default async function Gallery({ searchParams }) {
  await requireUser();
  const rows = await q('SELECT * FROM gallery ORDER BY sort, id DESC');
  return (
    <>
      <h2 className="page-title">Gallery</h2>
      <Note sp={searchParams} />
      {/* the key clears the form after an upload, so the social box is never left ticked */}
      <form className="box upload" action={uploadGallery} key={Math.max(0, ...rows.map((r) => r.id))}>
        <h2>Upload photos</h2>
        <p className="muted">Save photos from the agency’s Facebook page to your phone or computer, then upload them here. You can select several at once; large photos are made smaller for you.</p>
        <div className="upload-row">
          <PhotoPick name="photos" multiple required label="Choose photos" />
          <input name="caption" placeholder="Caption for these photos (optional)" />
          <SaveBtn>Upload</SaveBtn>
        </div>
        <label className="check"><input type="checkbox" name="social" /> Also post to social media</label>
        <p className="hint">If you choose several photos, one post is made with the first photo and the caption.</p>
      </form>
      {!rows.length ? <div className="box"><p className="muted pad">No photos yet. Uploaded photos appear on the website’s Gallery page.</p></div> : (
        <div className="thumbs">
          {rows.map((g) => (
            <form className="thumb" action={saveGallery} key={g.id}>
              <input type="hidden" name="id" value={g.id} />
              <img src={src(g.image)} alt="" loading="lazy" />
              <input name="caption" defaultValue={g.caption || ''} placeholder="Caption" />
              <div className="row2"><input type="number" name="sort" defaultValue={g.sort || 0} title="Order" aria-label="Order" /><button className="btn sm">Save</button>
                <ConfirmButton className="ghost danger-text" formAction={deleteGallery} message="Delete this photo?">Delete</ConfirmButton></div>
            </form>
          ))}
        </div>
      )}
    </>
  );
}
