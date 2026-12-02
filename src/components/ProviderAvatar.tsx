import { useEffect, useState } from 'react';
import { User } from 'lucide-react';
import { fetchProviderAvatarDataUrl } from '../lib/imageStorage';

interface ProviderAvatarProps {
  profilePictureUrl?: string;
  fullName: string;
  className?: string;
  iconClassName?: string;
}

export function ProviderAvatar({
  profilePictureUrl,
  fullName,
  className = 'w-16 h-16 rounded-md object-cover border border-slate-200 shrink-0',
  iconClassName = 'w-7 h-7',
}: ProviderAvatarProps) {
  const [resolvedSrc, setResolvedSrc] = useState<string>('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);

    if (!profilePictureUrl) {
      setResolvedSrc('');
      return;
    }

    if (
      profilePictureUrl.startsWith('https://') ||
      profilePictureUrl.startsWith('http://')
    ) {
      setResolvedSrc(profilePictureUrl);
      return;
    }

    void fetchProviderAvatarDataUrl(profilePictureUrl).then((url) => {
      if (!cancelled) {
        setResolvedSrc(url);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [profilePictureUrl]);

  if (!resolvedSrc || failed) {
    return (
      <div
        className={`${className.replace('object-cover', '')} bg-slate-100 flex items-center justify-center text-slate-400`}
        aria-label={`${fullName} avatar placeholder`}
      >
        <User className={iconClassName} />
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={fullName}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
