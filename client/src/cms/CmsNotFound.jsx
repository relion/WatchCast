import { Link } from "react-router-dom";

export default function CmsNotFound({ slug }) {
  return (
    <div className="cms-page cms-page--not-found">
      <h1>404 — CMS page not found</h1>
      <p>
        {slug ? (
          <>
            No CMStudio data for <code>/cms/{slug}</code>.
          </>
        ) : (
          <>Invalid CMS URL.</>
        )}
      </p>
      <p>
        <Link to="/">Back to WatchCast home</Link>
      </p>
    </div>
  );
}