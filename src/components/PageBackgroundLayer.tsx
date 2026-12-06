import React, { useEffect, useState } from 'react';
import type { SiteConfig } from '../types';
import {
  getDisplayImageStyle,
  normalizePageBgSettings,
  sanitizeDisplayImageUrl,
} from '../utils/archiveLogic';

interface PageBackgroundLayerProps {
  siteConfig: SiteConfig;
}

export const PageBackgroundLayer: React.FC<PageBackgroundLayerProps> = ({ siteConfig }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedUrl = sanitizeDisplayImageUrl(siteConfig.pageBgImageUrl);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedUrl]);

  if (!resolvedUrl || imgFailed) {
    return null;
  }

  const norm = normalizePageBgSettings({
    posX: siteConfig.pageBgPosX,
    posY: siteConfig.pageBgPosY,
    scale: siteConfig.pageBgScale,
    opacity: siteConfig.pageBgOpacity,
    blur: siteConfig.pageBgBlur,
  });

  // Slightly expand scale when blurred so edges never show pale halos
  const effectiveScale = norm.blur > 0 ? Math.max(norm.scale, 106) : norm.scale;
  const style = getDisplayImageStyle({
    posX: norm.posX,
    posY: norm.posY,
    scale: effectiveScale,
    fit: 'cover',
  });

  return (
    <div
      aria-hidden="true"
      data-testid="custom-page-background"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div
        className="w-full h-full"
        style={{
          transform: style.transform,
          transformOrigin: style.transformOrigin,
          opacity: norm.opacity / 100,
          filter: norm.blur > 0 ? `blur(${norm.blur}px)` : undefined,
        }}
      >
        <img
          src={resolvedUrl}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          style={{
            objectFit: style.objectFit,
            objectPosition: style.objectPosition,
          }}
          className="w-full h-full"
        />
      </div>
    </div>
  );
};
