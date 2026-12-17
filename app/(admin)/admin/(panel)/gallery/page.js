import { q } from '@/lib/db';
import { src } from '@/lib/site';
import { uploadGallery, saveGallery, deleteGallery } from '../../actions';
import { PhotoPick, ConfirmButton } from '@/components/AdminBits';
import Note from '@/components/Note';

export const metadata = { title: 'Gallery' };

export default async function Gallery({ searchParams }) {
  const rows = await q('SELECT * FROM gallery ORDER BY sort, id DESC');
  return (
    <>
      <h2 className="page-title">Gallery</h2>
      <Note sp={searchParams} />
      <form className="box upload" action={uploadGallery}>
        <h2>Upload photos</h2>
        <p className="muted">Save photos from the agency’s Facebook page to your phone or computer, then upload them here. You can select several at once (up to 4 MB in total per upload).</p>
        <div className="upload-row">
          <PhotoPick name="photos" multiple required label="Choose photos" />
          <input name="caption" placeholder="Caption for these photos (optional)" />
          <button className="btn">Upload</button>
        </div>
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
