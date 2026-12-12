import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import CmsAuthBar from "./CmsAuthBar";
import CmsFacebookShare from "./CmsFacebookShare";
import CmsNotFound from "./CmsNotFound";
import CmsVideoCard from "./CmsVideoCard";
import { getCmsPageConfig, isValidCmsSlug } from "./config";
import {
  CmStudioNotFoundError,
  loadCmStudioPage,
  saveCmStudioPage,
} from "./cmStudioApi";
import { cmsOperatorLog } from "./operatorLog";
import { cmsLocalhostEditQuery } from "./authUtils";

export default function CmsPage() {
  const { slug } = useParams();
  const routeConfig = useMemo(
    () => (slug ? getCmsPageConfig(slug) : null),
    [slug],
  );
  const pageId = routeConfig?.pageId ?? null;
  const slugValid = Boolean(slug && isValidCmsSlug(slug) && routeConfig);

  const [pageMeta, setPageMeta] = useState(null);
  const [videos, setVideos] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [notFound, setNotFound] = useState(!slugValid);
  const [editCheckbox, setEditCheckbox] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [profile, setProfile] = useState(null);
  const [available, setAvailable] = useState(0);
  const total = videos.length;

  useEffect(() => {
    if (!pageMeta) return;
    document.documentElement.lang = pageMeta.lang;
    document.documentElement.dir = pageMeta.dir;
    document.title = pageMeta.title;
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
  }, [slug, pageMeta?.lang, pageMeta?.dir, pageMeta?.title]);

  const fetchPage = useCallback(async () => {
    if (!pageId) {
      setNotFound(true);
      return null;
    }
    setLoadError(null);
    setNotFound(false);
    try {
      return await loadCmStudioPage(pageId);
    } catch (e) {
      if (e instanceof CmStudioNotFoundError) {
        setNotFound(true);
      } else {
        setLoadError(e instanceof Error ? e.message : "Load failed");
      }
      return null;
    }
  }, [pageId]);

  useEffect(() => {
    if (!pageId) return;
    let cancelled = false;
    setInitialLoading(true);
    void (async () => {
      const data = await fetchPage();
      if (cancelled) return;
      if (data) {
        setPageMeta(data.meta);
        setVideos(data.videos);
        setAvailable(data.videos.length);
      }
      setInitialLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [pageId, fetchPage]);

  const refreshPage = useCallback(async () => {
    const data = await fetchPage();
    if (data) {
      setPageMeta(data.meta);
      setVideos(data.videos);
      setAvailable(data.videos.length);
    }
  }, [fetchPage]);

  const onAuthChange = useCallback((p, mode) => {
    setProfile((prev) => {
      const prevEmail = prev?.email ?? null;
      const nextEmail = p?.email ?? null;
      if (prevEmail === nextEmail && prev?.name === p?.name) return prev;
      return p;
    });
    setEditMode((prev) => (prev === mode ? prev : mode));
    if (!p && !cmsLocalhostEditQuery()) {
      setEditCheckbox((prev) => (prev ? false : prev));
    } else {
      setEditCheckbox((prev) => (prev === mode ? prev : mode));
    }
  }, []);

  const onSave = useCallback(async () => {
    if (!pageId || !pageMeta) return;
    await saveCmStudioPage(pageId, pageMeta, videos, profile?.email ?? null);
    await refreshPage();
  }, [pageId, pageMeta, videos, profile, refreshPage]);

  const countLabel = useMemo(() => {
    return `${available}${available === total ? "" : ` / ${total}`} videos available.`;
  }, [available, total]);

  if (notFound) {
    return <CmsNotFound slug={slug} />;
  }

  if (!routeConfig) {
    return <CmsNotFound slug={slug} />;
  }

  const pageLang = pageMeta?.lang ?? "en";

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
              pageId,
              "cms_edit_mode_toggled",
              { enabled },
              profile?.email ?? null,
              slug,
            );
          }}
        />
      </header>
      <main className="cms-page__main">
        <p className="cms-page__video-count" role="status" aria-live="polite">
          {initialLoading && videos.length === 0
            ? "Loading…"
            : loadError || countLabel}
        </p>
        <div className="cms-page__video-list">
          {!loadError &&
            (videos.length > 0 || !initialLoading) &&
            videos.map((item, i) => (
              <CmsVideoCard
                key={item.GId || `video-${i}`}
                item={item}
                videoIndex={i}
                editMode={editMode}
                pageId={pageId}
                editorEmail={profile?.email ?? null}
                videos={videos}
                setVideos={setVideos}
                onSave={onSave}
                onFatalError={() => setAvailable((n) => Math.max(0, n - 1))}
                pageLang={pageLang}
                cmsUrlSlug={slug}
              />
            ))}
        </div>
      </main>
    </div>
  );
}