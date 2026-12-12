import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, Navigate } from "react-router-dom";
import CmsAuthBar from "./CmsAuthBar";
import CmsFacebookShare from "./CmsFacebookShare";
import CmsVideoCard from "./CmsVideoCard";
import { getCmsPageConfig } from "./config";
import { loadCmStudioVideos, saveCmStudioVideos } from "./cmStudioApi";
import { cmsOperatorLog } from "./operatorLog";
import { cmsLocalhostEditQuery } from "./authUtils";
export default function CmsPage() {
  const { slug } = useParams();
  const config = getCmsPageConfig(slug);

  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [editCheckbox, setEditCheckbox] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [profile, setProfile] = useState(null);
  const [available, setAvailable] = useState(0);
  const total = videos.length;

  useEffect(() => {
    if (!config) return;
    document.documentElement.lang = config.lang;
    document.documentElement.dir = config.dir;
    document.title = config.title;
    const root = document.getElementById("root");
    if (root) {
      root.setAttribute(
        "style",
        "position:relative;height:auto;min-height:100%;display:block;width:100%;padding:0;box-sizing:border-box",
      );
    }
    return () => {
      if (root) {
        root.setAttribute(
          "style",
          "position:fixed;height:100%;display:flex;flex-direction:column;width:100%;padding-right:8px;box-sizing:border-box",
        );
      }
    };
  }, [config]);

  const reload = useCallback(async () => {
    if (!config) return;
    setLoading(true);
    setLoadError(null);
    try {
      const data = await loadCmStudioVideos(config.pageId);
      setVideos(data);
      setAvailable(data.length);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, [config]);

  useEffect(() => {
    void reload();
  }, [reload, editMode, profile]);

  const onAuthChange = useCallback((p, mode) => {
    setProfile(p);
    setEditMode(mode);
    if (!p && !cmsLocalhostEditQuery()) {
      setEditCheckbox(false);
    } else {
      setEditCheckbox(mode);
    }
  }, []);

  const onSave = useCallback(async () => {
    if (!config) return;
    await saveCmStudioVideos(config.pageId, videos, profile?.email ?? null);
    await reload();
  }, [config, videos, profile, reload]);

  const countLabel = useMemo(() => {
    return `${available}${available === total ? "" : ` / ${total}`} videos available.`;
  }, [available, total]);

  if (!config) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="cms-page">
      <header className="cms-page__header">
        <CmsFacebookShare slug={slug} />
        <CmsAuthBar
          editModeEnabled={editCheckbox}
          onEditModeChange={setEditCheckbox}
          onAuthChange={onAuthChange}
          onEditToggleAudit={(enabled) => {
            cmsOperatorLog(
              config.pageId,
              "cms_edit_mode_toggled",
              { enabled },
              profile?.email ?? null,
            );
          }}
        />
      </header>
      <main className="cms-page__main">
        <p className="cms-page__video-count" role="status" aria-live="polite">
          {loading ? "Loading…" : loadError || countLabel}
        </p>
        <div className="cms-page__video-list">
          {!loading &&
            !loadError &&
            videos.map((item, i) => (
              <CmsVideoCard
                key={`${item.GId}-${i}`}
                item={item}
                videoIndex={i}
                editMode={editMode}
                pageId={config.pageId}
                editorEmail={profile?.email ?? null}
                videos={videos}
                setVideos={setVideos}
                onSave={onSave}
                onFatalError={() => setAvailable((n) => Math.max(0, n - 1))}
                pageLang={config.lang}
              />
            ))}
        </div>
      </main>
    </div>
  );
}