import React from "react";
import PropTypes from "prop-types";

/**
 * FacebookLike - A React component that renders a Facebook Like button using an iframe.
 * This implementation works with strict CSP policies as it doesn't require external scripts.
 * 
 * @param {string} url - The URL of the page to like/share (required)
 * @param {number} width - Optional width of the iframe (default: 450)
 * @param {number} height - Optional height of the iframe (default: 35)
 */
const FacebookLike = ({ url, width = 450, height = 35 }) => {
  if (!url) {
    console.warn("FacebookLike: url prop is required");
    return null;
  }

  // Encode the URL for the iframe src
  const encodedUrl = encodeURIComponent(url);
  
  // Build the Facebook Like button iframe URL
  const iframeSrc = `https://www.facebook.com/plugins/like.php?href=${encodedUrl}&width=${width}&layout=standard&action=like&size=small&share=true&height=${height}`;

  return (
    <iframe
      src={iframeSrc}
      width={width}
      height={height}
      style={{
        border: "none",
        overflow: "hidden",
        scrolling: "no"
      }}
      frameBorder="0"
      allowTransparency="true"
      allow="encrypted-media"
      title="Facebook Like Button"
    />
  );
};

FacebookLike.propTypes = {
  url: PropTypes.string.isRequired,
  width: PropTypes.number,
  height: PropTypes.number
};

export default FacebookLike;
