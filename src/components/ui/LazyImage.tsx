import React, { useEffect, useRef, useState } from 'react';
import { getAssetPlaceholder } from '../../data/assetPlaceholders';

export interface LazyImageProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'> {
  src: string;
  alt: string;
  placeholderSrc?: string;
  wrapperClassName?: string;
  wrapperStyle?: React.CSSProperties;
  fallbackNode?: React.ReactNode;
}

export const LazyImage: React.FC<LazyImageProps> = ({
  src,
  alt,
  placeholderSrc,
  wrapperClassName = '',
  wrapperStyle,
  fallbackNode,
  className = '',
  style,
  loading = 'lazy',
  decoding = 'async',
  referrerPolicy = 'no-referrer',
  onLoad,
  onError,
  ...rest
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  const resolvedPlaceholder = placeholderSrc || getAssetPlaceholder(src);

  useEffect(() => {
    setHasError(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setIsLoaded(true);
    } else {
      setIsLoaded(false);
    }
  }, [src]);

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    setIsLoaded(true);
    onLoad?.(e);
  };

  const handleError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    setHasError(true);
    onError?.(e);
  };

  if (hasError && fallbackNode) {
    return <>{fallbackNode}</>;
  }

  return (
    <span
      className={`relative block overflow-hidden ${wrapperClassName}`}
      style={wrapperStyle}
    >
      {/* Low-resolution blurred placeholder rendered immediately while network image loads */}
      <img
        src={resolvedPlaceholder}
        alt=""
        aria-hidden="true"
        decoding="sync"
        draggable={false}
        className={`pointer-events-none select-none absolute inset-0 w-full h-full object-cover scale-110 blur-[6px] transition-opacity duration-200 ${
          isLoaded && !hasError ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {!hasError ? (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={loading}
          decoding={decoding}
          referrerPolicy={referrerPolicy}
          onLoad={handleLoad}
          onError={handleError}
          className={`relative z-[1] transition-opacity duration-200 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          } ${className}`}
          style={style}
          {...rest}
        />
      ) : (
        <span
          role="img"
          aria-label={alt}
          className="relative z-[1] flex items-center justify-center w-full h-full bg-slate-900/80 text-slate-300 text-[10px] font-semibold text-center p-1"
        >
          <span className="truncate">{alt}</span>
        </span>
      )}
    </span>
  );
};
