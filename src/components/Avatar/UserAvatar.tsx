import React, { useEffect, useState } from 'react';
import { getAvatarPreset } from '../../utils/chessHelpers';

interface UserAvatarProps {
  src?: string;
  alt?: string;
  className?: string;
  textClassName?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  alt = 'Player avatar',
  className = 'w-10 h-10 rounded-xl',
  textClassName = 'text-lg',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const isUrl = Boolean(src && /^https?:\/\//i.test(src));

  if (isUrl && !imgFailed) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${className} object-cover shrink-0 border border-white/15`}
      />
    );
  }

  const preset = getAvatarPreset(src);
  return (
    <div
      className={`${className} bg-gradient-to-br ${preset.gradient} flex items-center justify-center ${textClassName} text-white shrink-0`}
    >
      {preset.symbol}
    </div>
  );
};
