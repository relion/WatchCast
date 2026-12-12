import { useEffect, useMemo, useRef } from "react";

const FB_APP_ID = "221910847987215";
const FB_SDK_SRC = `https://connect.facebook.net/en_US/sdk.js#xfbml=1&version=v24.0&appId=${FB_APP_ID}`;

function cmsShareUrl(slug) {
  const path = `/cms/${slug}`;
  if (typeof window !== "undefined") {
    return `${window.location.origin}${path}`;
  }
  return `https://faithbit.live${path}`;
}

export default function CmsFacebookShare({ slug }) {
  const shareRef = useRef(null);
  const shareUrl = useMemo(() => cmsShareUrl(slug), [slug]);
  const sharerHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    shareUrl,
  )}&src=sdkpreparse`;

  useEffect(() => {
    const parseShare = () => {
      if (window.FB && shareRef.current) {
        window.FB.XFBML.parse(shareRef.current);
      }
    };

    if (window.FB) {
      parseShare();
      return;
    }

    if (!document.getElementById("facebook-jssdk")) {
      const prevInit = window.fbAsyncInit;
      window.fbAsyncInit = function () {
        if (typeof prevInit === "function") prevInit();
        parseShare();
      };
      const script = document.createElement("script");
      script.id = "facebook-jssdk";
      script.async = true;
      script.defer = true;
      script.crossOrigin = "anonymous";
      script.src = FB_SDK_SRC;
      document.body.appendChild(script);
      return;
    }

    const interval = window.setInterval(() => {
      if (window.FB) {
        window.clearInterval(interval);
        parseShare();
      }
    }, 150);
    return () => window.clearInterval(interval);
  }, [shareUrl]);

  return (
    <>
      <div id="fb-root" />
      <div
        ref={shareRef}
        className="cms-page__share fb-share-button"
        data-href={shareUrl}
        data-layout=""
        data-size=""
      >
        <a
          target="_blank"
          rel="noopener noreferrer"
          href={sharerHref}
          className="fb-xfbml-parse-ignore"
        >
          Share
        </a>
      </div>
    </>
  );
}