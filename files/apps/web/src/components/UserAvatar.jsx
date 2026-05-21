import React, { useEffect, useState } from 'react';
import { User } from 'lucide-react';
import { fetchProfilePhoto, getCachedProfilePhoto, getDisplayInitial } from '@/lib/profilePhotos.js';

const UserAvatar = ({
  userId,
  photoURL: photoURLProp,
  name,
  className = 'w-10 h-10',
  iconClassName = 'w-5 h-5',
}) => {
  const [photoURL, setPhotoURL] = useState(photoURLProp || null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (photoURLProp) {
      setPhotoURL(photoURLProp);
      return;
    }

    if (!userId) {
      setPhotoURL(null);
      return;
    }

    const cached = getCachedProfilePhoto(userId);
    if (cached !== undefined) {
      setPhotoURL(cached);
      return;
    }

    let cancelled = false;
    setLoading(true);
    fetchProfilePhoto(userId).then((url) => {
      if (!cancelled) setPhotoURL(url);
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => { cancelled = true; };
  }, [userId, photoURLProp]);

  const initial = getDisplayInitial(name);

  if (photoURL) {
    return (
      <img
        src={photoURL}
        alt={name || 'مستخدم'}
        className={`${className} rounded-full object-cover border border-border shrink-0`}
        referrerPolicy="no-referrer"
      />
    );
  }

  return (
    <div
      className={`${className} rounded-full bg-gradient-to-br from-[var(--green-mid)] to-[var(--green-light)] flex items-center justify-center text-white shrink-0 border border-border ${loading ? 'opacity-70' : ''}`}
      aria-hidden
    >
      {name ? (
        <span className="font-cairo font-bold text-sm">{initial}</span>
      ) : (
        <User className={iconClassName} />
      )}
    </div>
  );
};

export default UserAvatar;
